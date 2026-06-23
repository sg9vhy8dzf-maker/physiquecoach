import { getGoalConfig } from "@/lib/constants/goals";
import {
  BodyLog,
  CoachingDashboardSummary,
  DailyCheckin,
  FoodEntry,
  GoalType,
  TrendPoint,
  UserProfile
} from "@/lib/types/domain";
import {
  average,
  buildProgressAnalyticsSummary,
  estimateDailySurplusDeficit
} from "@/lib/analytics/progress";

function round(value: number, precision = 1) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function isPreviousDate(previous: string, current: string) {
  const previousDate = new Date(previous);
  const currentDate = new Date(current);
  previousDate.setDate(previousDate.getDate() + 1);
  return previousDate.toISOString().split("T")[0] === currentDate.toISOString().split("T")[0];
}

function calculateConsecutiveDates(dates: string[]) {
  if (!dates.length) {
    return 0;
  }

  const uniqueSorted = [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  let streak = 1;

  for (let index = 0; index < uniqueSorted.length - 1; index += 1) {
    if (!isPreviousDate(uniqueSorted[index + 1], uniqueSorted[index])) {
      break;
    }

    streak += 1;
  }

  return streak;
}

function groupFoodEntriesByDate(entries: FoodEntry[]) {
  return entries.reduce<Map<string, FoodEntry[]>>((accumulator, entry) => {
    const existing = accumulator.get(entry.date) ?? [];
    existing.push(entry);
    accumulator.set(entry.date, existing);
    return accumulator;
  }, new Map());
}

function buildDailyTrendPoints({
  bodyLogs,
  foodEntries,
  targetCalories,
  targetProtein
}: {
  bodyLogs: BodyLog[];
  foodEntries: FoodEntry[];
  targetCalories: number;
  targetProtein: number;
}) {
  const groupedEntries = groupFoodEntriesByDate(foodEntries);
  const recentBodyLogs = bodyLogs.slice(-7);

  const weightTrend: TrendPoint[] = recentBodyLogs.map((log) => ({
    date: log.date,
    value: log.body_weight_kg
  }));

  const calorieTrend: TrendPoint[] = recentBodyLogs.map((log) => {
    const entriesForDay = groupedEntries.get(log.date) ?? [];
    const calories = entriesForDay.reduce((sum, entry) => sum + entry.calories, 0);
    return { date: log.date, value: calories, target: targetCalories };
  });

  const proteinTrend: TrendPoint[] = recentBodyLogs.map((log) => {
    const entriesForDay = groupedEntries.get(log.date) ?? [];
    const protein = entriesForDay.reduce((sum, entry) => sum + entry.protein_g, 0);
    return { date: log.date, value: protein, target: targetProtein };
  });

  const energyBalanceTrend: TrendPoint[] = calorieTrend.map((point) => ({
    date: point.date,
    value: round(point.value - targetCalories),
    target: 0
  }));

  return { weightTrend, calorieTrend, proteinTrend, energyBalanceTrend };
}

function calculateCoachingQualityScore({
  averageCalories,
  averageProtein,
  targetCalories,
  targetProtein,
  weeklyWeightTrendPercent,
  streakBonus,
  goal
}: {
  averageCalories: number;
  averageProtein: number;
  targetCalories: number;
  targetProtein: number;
  weeklyWeightTrendPercent: number;
  streakBonus: number;
  goal: GoalType;
}) {
  let score = 100;
  const [safeMin, safeMax] = getGoalConfig(goal).safeWeeklyRatePercent;

  const calorieDrift = Math.abs(averageCalories - targetCalories);
  score -= Math.min(30, calorieDrift / 20);

  const proteinDrift = Math.max(0, targetProtein - averageProtein);
  score -= Math.min(25, proteinDrift / 4);

  if (weeklyWeightTrendPercent < safeMin || weeklyWeightTrendPercent > safeMax) {
    score -= 15;
  }

  score += Math.min(10, streakBonus);

  return Math.max(0, Math.min(100, Math.round(score)));
}

function generateDailyCoachingMessage({
  averageProtein,
  targetProtein,
  estimatedGoalDate,
  weeklyWeightTrendPercent,
  predictedWeeklyWeightChangeKg,
  goalWeightKg,
  currentWeightKg,
  coachingQualityScore,
  goal
}: {
  averageProtein: number;
  targetProtein: number;
  estimatedGoalDate: string | null;
  weeklyWeightTrendPercent: number;
  predictedWeeklyWeightChangeKg: number;
  goalWeightKg: number;
  currentWeightKg: number;
  coachingQualityScore: number;
  goal: GoalType;
}) {
  const kgToGoal = Math.abs(currentWeightKg - goalWeightKg);
  const [safeMin, safeMax] = getGoalConfig(goal).safeWeeklyRatePercent;
  const daysToGoal =
    estimatedGoalDate !== null
      ? Math.max(
          0,
          Math.ceil(
            (new Date(estimatedGoalDate).getTime() - new Date().setHours(0, 0, 0, 0)) /
              (1000 * 60 * 60 * 24)
          )
        )
      : null;

  if (averageProtein < targetProtein * 0.9) {
    return "Protein is the highest-leverage target to tighten today.";
  }

  if (daysToGoal !== null && kgToGoal > 0) {
    return `You are on pace to reach ${goalWeightKg}kg in ${daysToGoal} days.`;
  }

  if (weeklyWeightTrendPercent >= safeMin && weeklyWeightTrendPercent <= safeMax) {
    return "Your weight trend is inside the planned range for this goal.";
  }

  if (goal === "cut" && predictedWeeklyWeightChangeKg < -1) {
    return "Fat loss speed is aggressive; protect training performance and recovery.";
  }

  if ((goal === "lean_bulk" || goal === "muscle_gain") && predictedWeeklyWeightChangeKg > 0.75) {
    return "Gain rate is running hot; a smaller surplus may improve gain quality.";
  }

  if (coachingQualityScore >= 85) {
    return "Your current physique plan quality is excellent. Keep the same rhythm.";
  }

  return "Stay consistent with protein, calories, and weigh-ins to sharpen this week’s trend.";
}

export function buildCoachingDashboardSummary({
  profile,
  bodyLogs,
  foodEntries,
  dailyCheckins
}: {
  profile: UserProfile;
  bodyLogs: BodyLog[];
  foodEntries: FoodEntry[];
  dailyCheckins: DailyCheckin[];
}): CoachingDashboardSummary {
  const progressSummary = buildProgressAnalyticsSummary({
    bodyLogs,
    entries: foodEntries,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g,
    currentWeightKg: profile.current_weight_kg,
    startingWeightKg: profile.starting_weight_kg,
    goalWeightKg: profile.goal_weight_kg
  });

  const recentEntries = foodEntries.filter((entry) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    return new Date(entry.date) >= cutoff;
  });

  const groupedEntries = groupFoodEntriesByDate(recentEntries);
  const weeklyCalories = Array.from(groupedEntries.values()).map((entries) =>
    entries.reduce((sum, entry) => sum + entry.calories, 0)
  );
  const weeklyProtein = Array.from(groupedEntries.values()).map((entries) =>
    entries.reduce((sum, entry) => sum + entry.protein_g, 0)
  );

  const weeklyAverageCalories = round(average(weeklyCalories));
  const weeklyAverageProtein = round(average(weeklyProtein));

  const proteinTargetDays = Array.from(groupedEntries.entries())
    .filter(([, entries]) => entries.reduce((sum, entry) => sum + entry.protein_g, 0) >= profile.target_protein_g)
    .map(([date]) => date);

  const loggingDays = Array.from(groupedEntries.keys());
  const weighInDays = dailyCheckins
    .filter((checkin) => typeof checkin.morning_weight_kg === "number")
    .map((checkin) => checkin.date);

  const streaks = {
    loggingDays: calculateConsecutiveDates(loggingDays),
    weighInDays: calculateConsecutiveDates(weighInDays),
    proteinTargetDays: calculateConsecutiveDates(proteinTargetDays)
  };

  const { weightTrend, calorieTrend, proteinTrend, energyBalanceTrend } = buildDailyTrendPoints({
    bodyLogs,
    foodEntries,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g
  });

  const currentEnergyBalanceCalories = round(
    estimateDailySurplusDeficit(weeklyAverageCalories, profile.target_calories)
  );

  const coachingQualityScore = calculateCoachingQualityScore({
    averageCalories: weeklyAverageCalories,
    averageProtein: weeklyAverageProtein,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g,
    weeklyWeightTrendPercent: progressSummary.weeklyWeightTrendPercent,
    streakBonus: streaks.loggingDays + streaks.proteinTargetDays,
    goal: profile.goal
  });

  return {
    estimatedWeeklyWeightChangeKg: progressSummary.predictedWeeklyWeightChangeKg,
    estimatedGoalDate: progressSummary.estimatedGoalDate,
    currentEnergyBalanceCalories,
    weeklyAverageCalories,
    weeklyAverageProtein,
    coachingQualityScore,
    streaks,
    dailyCoachingMessage: generateDailyCoachingMessage({
      averageProtein: weeklyAverageProtein,
      targetProtein: profile.target_protein_g,
      estimatedGoalDate: progressSummary.estimatedGoalDate,
      weeklyWeightTrendPercent: progressSummary.weeklyWeightTrendPercent,
      predictedWeeklyWeightChangeKg: progressSummary.predictedWeeklyWeightChangeKg,
      goalWeightKg: profile.goal_weight_kg,
      currentWeightKg: profile.current_weight_kg,
      coachingQualityScore,
      goal: profile.goal
    }),
    weightTrend,
    proteinTrend,
    calorieTrend,
    energyBalanceTrend
  };
}
