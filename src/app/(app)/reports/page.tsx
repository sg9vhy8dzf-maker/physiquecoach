import { buildProgressAnalyticsSummary, sumMacros } from "@/lib/analytics/progress";
import { PageHeading } from "@/components/layout/page-heading";
import { ReportsOverview } from "@/features/reports/components/reports-overview";
import { getAppRepository } from "@/lib/services/repository";
import { ReportChartPoint } from "@/lib/types/domain";

export default async function ReportsPage() {
  const repository = getAppRepository();
  const profile = await repository.getProfile();
  const bodyLogs = await repository.getBodyLogs();
  const foodEntries = await repository.getAllFoodEntries();

  const analytics = buildProgressAnalyticsSummary({
    bodyLogs,
    entries: foodEntries,
    targetCalories: profile.target_calories,
    targetProtein: profile.target_protein_g,
    currentWeightKg: profile.current_weight_kg,
    startingWeightKg: profile.starting_weight_kg,
    goalWeightKg: profile.goal_weight_kg
  });

  const groupedByDate = new Map<string, typeof foodEntries>();
  foodEntries.forEach((entry) => {
    groupedByDate.set(entry.date, [...(groupedByDate.get(entry.date) ?? []), entry]);
  });

  const chartData: ReportChartPoint[] = bodyLogs.slice(-14).map((log) => {
    const totals = sumMacros(groupedByDate.get(log.date) ?? []);
    return {
      date: log.date,
      calories: totals.calories,
      protein_g: totals.protein_g,
      body_weight_kg: log.body_weight_kg
    };
  });

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Reports"
        title="Trend reports"
        description="Daily noise is compressed into moving averages, calorie adherence, and projected fat-loss speed."
      />
      <ReportsOverview analytics={analytics} chartData={chartData} />
    </div>
  );
}
