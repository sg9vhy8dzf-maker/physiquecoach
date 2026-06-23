import {
  BodyLog,
  DashboardNutritionSummary,
  FoodEntry,
  MacroTargets,
  ProgressAnalyticsSummary
} from "@/lib/types/domain";

function round(value: number, precision = 1) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function sumMacros(entries: FoodEntry[]): MacroTargets {
  return entries.reduce<MacroTargets>(
    (accumulator, entry) => ({
      calories: accumulator.calories + entry.calories,
      protein_g: accumulator.protein_g + entry.protein_g,
      fat_g: accumulator.fat_g + entry.fat_g,
      carbs_g: accumulator.carbs_g + entry.carbs_g
    }),
    { calories: 0, protein_g: 0, fat_g: 0, carbs_g: 0 }
  );
}

export function buildDashboardNutritionSummary(
  entries: FoodEntry[],
  targets: MacroTargets
): DashboardNutritionSummary {
  const totals = sumMacros(entries);

  return {
    totals,
    remaining: {
      calories: targets.calories - totals.calories,
      protein_g: targets.protein_g - totals.protein_g,
      fat_g: targets.fat_g - totals.fat_g,
      carbs_g: targets.carbs_g - totals.carbs_g
    },
    caloriePercentageUsed: Math.min(200, (totals.calories / Math.max(targets.calories, 1)) * 100)
  };
}

export function average(values: number[]) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function movingAverage(values: number[], window: number) {
  if (values.length < window) {
    return null;
  }

  return round(average(values.slice(-window)));
}

export function calculateWeeklyTrendPercent(logs: BodyLog[]) {
  if (logs.length < 8) {
    return 0;
  }

  const current = logs.slice(-7).map((log) => log.body_weight_kg);
  const previous = logs.slice(-14, -7).map((log) => log.body_weight_kg);
  const currentAverage = average(current);
  const previousAverage = average(previous);

  if (!previousAverage) {
    return 0;
  }

  return round(((currentAverage - previousAverage) / previousAverage) * 100, 2);
}

export function calculateGoalProgress({
  currentWeightKg,
  startingWeightKg,
  goalWeightKg
}: {
  currentWeightKg: number;
  startingWeightKg: number;
  goalWeightKg: number;
}) {
  const totalDistance = Math.abs(startingWeightKg - goalWeightKg);
  if (totalDistance === 0) {
    return 100;
  }

  const completedDistance = Math.abs(startingWeightKg - currentWeightKg);
  return Math.max(0, Math.min(100, round((completedDistance / totalDistance) * 100)));
}

export function estimateDailySurplusDeficit(averageCalories: number, targetCalories: number) {
  return round(averageCalories - targetCalories);
}

export function predictWeeklyWeightChangeKg(estimatedDailySurplusDeficit: number) {
  return round((estimatedDailySurplusDeficit * 7) / 7700, 2);
}

export function estimateGoalDate({
  currentWeightKg,
  goalWeightKg,
  predictedWeeklyWeightChangeKg
}: {
  currentWeightKg: number;
  goalWeightKg: number;
  predictedWeeklyWeightChangeKg: number;
}) {
  const remainingKg = goalWeightKg - currentWeightKg;

  if (predictedWeeklyWeightChangeKg === 0) {
    return null;
  }

  const directionMatches =
    (remainingKg < 0 && predictedWeeklyWeightChangeKg < 0) ||
    (remainingKg > 0 && predictedWeeklyWeightChangeKg > 0);

  if (!directionMatches) {
    return null;
  }

  const weeks = Math.abs(remainingKg / predictedWeeklyWeightChangeKg);
  if (!Number.isFinite(weeks) || weeks > 104) {
    return null;
  }

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + Math.ceil(weeks * 7));
  return targetDate.toISOString().split("T")[0];
}

export function buildProgressAnalyticsSummary({
  bodyLogs,
  entries,
  targetCalories,
  targetProtein,
  currentWeightKg,
  startingWeightKg,
  goalWeightKg
}: {
  bodyLogs: BodyLog[];
  entries: FoodEntry[];
  targetCalories: number;
  targetProtein: number;
  currentWeightKg: number;
  startingWeightKg: number;
  goalWeightKg: number;
}): ProgressAnalyticsSummary {
  const weights = bodyLogs.map((log) => log.body_weight_kg);
  const groupedByDate = new Map<string, FoodEntry[]>();

  entries.forEach((entry) => {
    const existing = groupedByDate.get(entry.date) ?? [];
    existing.push(entry);
    groupedByDate.set(entry.date, existing);
  });

  const dailyMacros = Array.from(groupedByDate.values()).map((group) => sumMacros(group));
  const averageCalories = round(average(dailyMacros.map((macro) => macro.calories)));
  const averageProtein = round(average(dailyMacros.map((macro) => macro.protein_g)));
  const estimatedDailySurplusDeficit = estimateDailySurplusDeficit(averageCalories, targetCalories);

  return {
    average7DayWeight: movingAverage(weights, 7),
    average14DayWeight: movingAverage(weights, 14),
    averageCalories,
    averageProtein,
    estimatedDailySurplusDeficit,
    predictedWeeklyWeightChangeKg: predictWeeklyWeightChangeKg(estimatedDailySurplusDeficit),
    weeklyWeightTrendPercent: calculateWeeklyTrendPercent(bodyLogs),
    goalProgressPercent: calculateGoalProgress({
      currentWeightKg,
      startingWeightKg,
      goalWeightKg
    }),
    estimatedGoalDate: estimateGoalDate({
      currentWeightKg,
      goalWeightKg,
      predictedWeeklyWeightChangeKg: predictWeeklyWeightChangeKg(estimatedDailySurplusDeficit)
    })
  };
}
