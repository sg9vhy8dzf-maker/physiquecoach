import { buildProgressAnalyticsSummary } from "@/lib/analytics/progress";
import { getGoalConfig } from "@/lib/constants/goals";
import { BodyLog, FoodEntry, UserProfile, WeeklyAnalysisResult } from "@/lib/types/domain";

export async function generateWeeklyAnalysis({
  profile,
  foodEntries,
  bodyLogs
}: {
  profile: UserProfile;
  foodEntries: FoodEntry[];
  bodyLogs: BodyLog[];
}): Promise<WeeklyAnalysisResult> {
  const analytics = buildProgressAnalyticsSummary({
    bodyLogs,
    entries: foodEntries,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g,
    currentWeightKg: profile.current_weight_kg,
    startingWeightKg: profile.starting_weight_kg,
    goalWeightKg: profile.goal_weight_kg
  });

  const goalConfig = getGoalConfig(profile.goal);
  const [safeMin, safeMax] = goalConfig.safeWeeklyRatePercent;
  const isTooFast = analytics.weeklyWeightTrendPercent < safeMin || analytics.weeklyWeightTrendPercent > safeMax;
  const isFatLossStalled = profile.goal === "cut" && analytics.weeklyWeightTrendPercent > -0.25;
  const calorieAdjustment = isTooFast
    ? analytics.weeklyWeightTrendPercent < safeMin
      ? "+125 kcal/day"
      : "-125 kcal/day"
    : isFatLossStalled
      ? "-125 kcal/day"
      : "No calorie change";

  return {
    estimatedBodyFatRange:
      profile.estimated_body_fat_percent !== null
        ? `${Math.max(4, profile.estimated_body_fat_percent - 1)}-${profile.estimated_body_fat_percent + 1}%`
        : "12-15%",
    cutOrBulkRecommendation: `Stay aligned with the ${goalConfig.label.toLowerCase()} plan and keep trend data quality high.`,
    calorieAdjustment,
    proteinRecommendation: `Keep protein at ${profile.target_protein_g}-${profile.target_protein_g + 15} g/day.`,
    trainingNotes: isTooFast
      ? "Protect compound lift quality and avoid adding fatigue while the rate of change normalizes."
      : "Performance is stable enough to keep progressive overload on key compounds this week.",
    cardioNotes: isFatLossStalled
      ? "Add 1 low-intensity cardio block of 20-30 minutes."
      : "Keep cardio steady and avoid changing volume unless trend data calls for it.",
    riskWarnings: [
      ...(isTooFast ? ["Rate of change is outside the selected goal range."] : []),
      ...(analytics.averageProtein < profile.target_protein_g * 0.9
        ? ["Average protein intake is below target."] : [])
    ],
    next7DayPlan: [
      "Hit calories within 5% of target on at least 6 of 7 days.",
      "Anchor 30-45 g protein in the first and last meal.",
      "Record scale weight on waking for all 7 days.",
      "Keep training intensity high while managing total fatigue."
    ]
  };
}
