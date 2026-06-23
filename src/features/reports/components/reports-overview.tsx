"use client";

import { useMemo } from "react";

import { WeightCalorieChart } from "@/components/charts/weight-calorie-chart";
import { MetricCard } from "@/components/layout/metric-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { buildProgressAnalyticsSummary, sumMacros } from "@/lib/analytics/progress";
import { ProgressAnalyticsSummary, ReportChartPoint } from "@/lib/types/domain";

export function ReportsOverview({
  analytics,
  chartData
}: {
  analytics: ProgressAnalyticsSummary;
  chartData: ReportChartPoint[];
}) {
  const demoData = useDemoData();
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;

  const activeContent = useMemo(() => {
    if (!isDemoMode) {
      return { analytics, chartData };
    }

    const computedAnalytics = buildProgressAnalyticsSummary({
      bodyLogs: demoData.bodyLogs,
      entries: demoData.foodEntries,
      targetCalories: demoData.profile.target_calories,
      targetProtein: demoData.profile.target_protein_g,
      currentWeightKg: demoData.profile.current_weight_kg,
      startingWeightKg: demoData.profile.starting_weight_kg,
      goalWeightKg: demoData.profile.goal_weight_kg
    });

    const groupedByDate = new Map<string, typeof demoData.foodEntries>();
    demoData.foodEntries.forEach((entry) => {
      groupedByDate.set(entry.date, [...(groupedByDate.get(entry.date) ?? []), entry]);
    });

    const computedChartData: ReportChartPoint[] = demoData.bodyLogs.slice(-14).map((log) => {
      const totals = sumMacros(groupedByDate.get(log.date) ?? []);
      return {
        date: log.date,
        calories: totals.calories,
        protein_g: totals.protein_g,
        body_weight_kg: log.body_weight_kg
      };
    });

    return {
      analytics: computedAnalytics,
      chartData: computedChartData
    };
  }, [analytics, chartData, demoData.bodyLogs, demoData.foodEntries, demoData.hydrated, demoData.profile, isDemoMode]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          label="Average calories"
          value={activeContent.analytics.averageCalories}
          helper="Average daily intake over logged days"
        />
        <MetricCard
          label="Average protein"
          value={activeContent.analytics.averageProtein}
          helper="Average grams per day"
        />
        <MetricCard
          label="Energy balance"
          value={activeContent.analytics.estimatedDailySurplusDeficit}
          helper="Positive means surplus, negative means deficit"
        />
        <MetricCard
          label="Predicted scale change"
          value={`${activeContent.analytics.predictedWeeklyWeightChangeKg} kg`}
          helper="Predicted weekly scale movement"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weight vs calories</CardTitle>
        </CardHeader>
        <CardContent>
          <WeightCalorieChart data={activeContent.chartData} />
        </CardContent>
      </Card>
    </div>
  );
}
