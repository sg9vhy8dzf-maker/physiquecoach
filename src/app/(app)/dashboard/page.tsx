import { buildCoachingDashboardSummary } from "@/lib/analytics/dashboard";
import { buildDashboardNutritionSummary, buildProgressAnalyticsSummary } from "@/lib/analytics/progress";
import { evaluateCoachingRules } from "@/lib/rules/engine";
import { getAppRepository } from "@/lib/services/repository";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { toDateInputValue } from "@/lib/utils";

export default async function DashboardPage() {
  const repository = getAppRepository();
  const profile = await repository.getProfile();
  const today = toDateInputValue();
  const entries = await repository.getFoodEntries(today);
  const bodyLogs = await repository.getBodyLogs();
  const allEntries = await repository.getAllFoodEntries();
  const dailyCheckins = await repository.getDailyCheckins();
  const todayCheckin = dailyCheckins.find((checkin) => checkin.date === today);

  const nutritionSummary = buildDashboardNutritionSummary(entries, {
    calories: profile.target_calories,
    protein_g: profile.target_protein_g,
    fat_g: profile.target_fat_g,
    carbs_g: profile.target_carbs_g
  });

  const analytics = buildProgressAnalyticsSummary({
    bodyLogs,
    entries: allEntries,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g,
    currentWeightKg: profile.current_weight_kg,
    startingWeightKg: profile.starting_weight_kg,
    goalWeightKg: profile.goal_weight_kg
  });

  const insights = evaluateCoachingRules({
    now: new Date(),
    profile,
    foodEntries: entries,
    weeklyWeightTrendPercent: analytics.weeklyWeightTrendPercent
  });

  const coachingSummary = buildCoachingDashboardSummary({
    profile,
    bodyLogs,
    foodEntries: allEntries,
    dailyCheckins
  });

  return (
    <DashboardOverview
      profile={profile}
      nutritionSummary={nutritionSummary}
      analytics={analytics}
      insights={insights}
      coachingSummary={coachingSummary}
      todayCheckin={todayCheckin}
    />
  );
}
