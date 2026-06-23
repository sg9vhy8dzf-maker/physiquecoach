"use client";

import type { ReactNode } from "react";
import { useMemo } from "react";

import Link from "next/link";
import { Activity, ChevronRight, NotebookPen, Plus, Scale, Target, UtensilsCrossed } from "lucide-react";

import { MetricCard } from "@/components/layout/metric-card";
import { PageHeading } from "@/components/layout/page-heading";
import { WarningCard } from "@/components/layout/warning-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { DailyCheckInForm } from "@/features/dashboard/components/daily-check-in-form";
import { TrendWidget } from "@/features/dashboard/components/trend-widget";
import { saveDailyCheckinAction } from "@/app/(app)/dashboard/actions";
import { getEnergyBalanceLabel, getGoalConfig } from "@/lib/constants/goals";
import { isSupabaseEnabled } from "@/lib/env";
import { buildCoachingDashboardSummary } from "@/lib/analytics/dashboard";
import { buildDashboardNutritionSummary, buildProgressAnalyticsSummary } from "@/lib/analytics/progress";
import { evaluateCoachingRules } from "@/lib/rules/engine";
import {
  CoachingDashboardSummary,
  CoachingInsight,
  DailyCheckin,
  DashboardNutritionSummary,
  ProgressAnalyticsSummary,
  UserProfile
} from "@/lib/types/domain";
import { formatKg, formatLongDate, formatNumber, formatPercentage, toDateInputValue } from "@/lib/utils";

function formatSignedKcal(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatNumber(value)} kcal`;
}

function formatSignedKg(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatNumber(value, 2)} kg`;
}

export function DashboardOverview({
  profile,
  nutritionSummary,
  analytics,
  insights,
  coachingSummary,
  todayCheckin
}: {
  profile: UserProfile;
  nutritionSummary: DashboardNutritionSummary;
  analytics: ProgressAnalyticsSummary;
  insights: CoachingInsight[];
  coachingSummary: CoachingDashboardSummary;
  todayCheckin?: DailyCheckin;
}) {
  const demoData = useDemoData();
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeContent = useMemo(() => {
    if (!isDemoMode) {
      return { profile, nutritionSummary, analytics, insights, coachingSummary, todayCheckin };
    }

    const today = toDateInputValue();
    const activeProfile = demoData.profile;
    const entries = demoData.foodEntries.filter((entry) => entry.date === today);
    const activeAnalytics = buildProgressAnalyticsSummary({
      bodyLogs: demoData.bodyLogs,
      entries: demoData.foodEntries,
      targetCalories: activeProfile.target_calories,
      targetProtein: activeProfile.target_protein_g,
      currentWeightKg: activeProfile.current_weight_kg,
      startingWeightKg: activeProfile.starting_weight_kg,
      goalWeightKg: activeProfile.goal_weight_kg
    });

    return {
      profile: activeProfile,
      nutritionSummary: buildDashboardNutritionSummary(entries, {
        calories: activeProfile.target_calories,
        protein_g: activeProfile.target_protein_g,
        fat_g: activeProfile.target_fat_g,
        carbs_g: activeProfile.target_carbs_g
      }),
      analytics: activeAnalytics,
      insights: evaluateCoachingRules({
        now: new Date(),
        profile: activeProfile,
        foodEntries: entries,
        weeklyWeightTrendPercent: activeAnalytics.weeklyWeightTrendPercent
      }),
      coachingSummary: buildCoachingDashboardSummary({
        profile: activeProfile,
        bodyLogs: demoData.bodyLogs,
        foodEntries: demoData.foodEntries,
        dailyCheckins: demoData.dailyCheckins
      }),
      todayCheckin: demoData.dailyCheckins.find((checkin) => checkin.date === today)
    };
  }, [
    analytics,
    coachingSummary,
    demoData.bodyLogs,
    demoData.dailyCheckins,
    demoData.foodEntries,
    demoData.hydrated,
    demoData.profile,
    insights,
    isDemoMode,
    nutritionSummary,
    profile,
    todayCheckin
  ]);
  const goalConfig = getGoalConfig(activeContent.profile.goal);
  const energyBalanceLabel = getEnergyBalanceLabel(activeContent.coachingSummary.currentEnergyBalanceCalories);

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Today"
        title={`Welcome back, ${activeContent.profile.first_name}`}
        description={`Your ${goalConfig.label.toLowerCase()} dashboard tracks calories, protein, body-weight trend, and recovery signals.`}
        action={
          <Button asChild size="sm">
            <Link href="/food/add" prefetch>
              <Plus className="mr-2 h-4 w-4" />
              Quick add
            </Link>
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Goal mode"
          value={goalConfig.shortLabel}
          helper={goalConfig.description}
        />
        <MetricCard
          label="Calorie target"
          value={`${formatNumber(activeContent.profile.target_calories)} kcal`}
          helper={`${formatNumber(activeContent.nutritionSummary.totals.calories)} consumed so far`}
        />
        <MetricCard
          label="Protein target"
          value={`${formatNumber(activeContent.profile.target_protein_g)} g`}
          helper={`${formatNumber(activeContent.nutritionSummary.totals.protein_g)} g eaten today`}
        />
        <MetricCard
          label="Projected weekly change"
          value={formatSignedKg(activeContent.analytics.predictedWeeklyWeightChangeKg)}
          helper={`${activeContent.analytics.weeklyWeightTrendPercent}% scale trend`}
          trend={activeContent.analytics.predictedWeeklyWeightChangeKg > 0 ? "up" : activeContent.analytics.predictedWeeklyWeightChangeKg < 0 ? "down" : "flat"}
        />
        <MetricCard
          label="Estimated goal date"
          value={activeContent.analytics.estimatedGoalDate ? formatLongDate(activeContent.analytics.estimatedGoalDate) : "Not enough trend"}
          helper={`${formatPercentage(activeContent.analytics.goalProgressPercent)} of goal already completed`}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Weekly scale change"
          value={formatSignedKg(activeContent.coachingSummary.estimatedWeeklyWeightChangeKg)}
          helper="Estimated from average energy balance"
          trend={activeContent.coachingSummary.estimatedWeeklyWeightChangeKg > 0 ? "up" : activeContent.coachingSummary.estimatedWeeklyWeightChangeKg < 0 ? "down" : "flat"}
        />
        <MetricCard
          label="Current balance"
          value={formatSignedKcal(activeContent.coachingSummary.currentEnergyBalanceCalories)}
          helper={`Weekly average is in ${energyBalanceLabel}`}
        />
        <MetricCard
          label="Weekly avg calories"
          value={`${formatNumber(activeContent.coachingSummary.weeklyAverageCalories)} kcal`}
          helper="Average across recent logging days"
        />
        <MetricCard
          label="Weekly avg protein"
          value={`${formatNumber(activeContent.coachingSummary.weeklyAverageProtein)} g`}
          helper={`Plan quality score ${activeContent.coachingSummary.coachingQualityScore}/100`}
        />
      </section>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Macro pacing</CardTitle>
          <CardDescription>
            Stay close to your evidence-based targets while protecting training output and recovery.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={activeContent.nutritionSummary.caloriePercentageUsed} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Calories", activeContent.nutritionSummary.totals.calories, activeContent.nutritionSummary.remaining.calories, "kcal"],
              ["Protein", activeContent.nutritionSummary.totals.protein_g, activeContent.nutritionSummary.remaining.protein_g, "g"],
              ["Carbs", activeContent.nutritionSummary.totals.carbs_g, activeContent.nutritionSummary.remaining.carbs_g, "g"],
              ["Fat", activeContent.nutritionSummary.totals.fat_g, activeContent.nutritionSummary.remaining.fat_g, "g"]
            ].map(([label, total, remaining, unit]) => (
              <div key={String(label)} className="rounded-2xl bg-white/70 p-3">
                <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
                <p className="mt-2 text-lg font-semibold">
                  {formatNumber(Number(total))}
                  <span className="ml-1 text-xs font-medium text-muted-foreground">{String(unit)}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Remaining {formatNumber(Number(remaining))}
                  {String(unit)}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Physique progress
            </CardTitle>
            <CardDescription>Trend-backed estimates instead of one-day scale noise.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">14-day average</span>
              <span className="font-semibold">{formatKg(activeContent.analytics.average14DayWeight)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Weekly trend</span>
              <Badge variant={activeContent.analytics.weeklyWeightTrendPercent >= goalConfig.safeWeeklyRatePercent[0] && activeContent.analytics.weeklyWeightTrendPercent <= goalConfig.safeWeeklyRatePercent[1] ? "success" : "warning"}>
                {activeContent.analytics.weeklyWeightTrendPercent}%
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Predicted change</span>
              <span className="font-semibold">{formatSignedKg(activeContent.analytics.predictedWeeklyWeightChangeKg)} / week</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Goal progress</span>
              <span className="font-semibold">{formatPercentage(activeContent.analytics.goalProgressPercent)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-accent" />
              Daily coaching
            </CardTitle>
            <CardDescription>Local coaching logic generated from trend quality and adherence.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-white/60 bg-white/70 p-4">
              <p className="text-base font-semibold">{activeContent.coachingSummary.dailyCoachingMessage}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Estimated goal date: {formatLongDate(activeContent.coachingSummary.estimatedGoalDate)}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <StreakBadge label="Logging streak" value={activeContent.coachingSummary.streaks.loggingDays} />
              <StreakBadge label="Weigh-ins" value={activeContent.coachingSummary.streaks.weighInDays} />
              <StreakBadge label="Protein days" value={activeContent.coachingSummary.streaks.proteinTargetDays} />
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <DailyCheckInForm onSubmitAction={saveDailyCheckinAction} currentCheckin={activeContent.todayCheckin} />
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-accent" />
              Next actions
            </CardTitle>
            <CardDescription>Fast entry points for the habits you repeat every day.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <QuickAction href="/food/add" icon={<Plus className="h-4 w-4" />} label="Log a meal" />
            <QuickAction href="/progress" icon={<Scale className="h-4 w-4" />} label="Log scale weight" />
            <QuickAction
              href="/weekly-check-in"
              icon={<NotebookPen className="h-4 w-4" />}
              label="Open weekly check-in"
            />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <TrendWidget title="Weight trend" subtitle="Last 7 weigh-ins" points={activeContent.coachingSummary.weightTrend} unit="kg" />
        <TrendWidget title="Protein trend" subtitle="Daily protein consistency" points={activeContent.coachingSummary.proteinTrend} unit="g" />
        <TrendWidget title="Calorie trend" subtitle="Daily calories versus target" points={activeContent.coachingSummary.calorieTrend} unit="kcal" />
        <TrendWidget title="Energy balance" subtitle="Actual calories minus target" points={activeContent.coachingSummary.energyBalanceTrend} unit="kcal" />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Coaching warnings</h2>
          <Badge variant={activeContent.insights.length ? "warning" : "success"}>
            {activeContent.insights.length ? `${activeContent.insights.length} active` : "All clear"}
          </Badge>
        </div>
        <div className="space-y-3">
          {activeContent.insights.length ? (
            activeContent.insights.map((insight) => <WarningCard key={insight.id} insight={insight} />)
          ) : (
            <Card>
              <CardContent className="pt-5 text-sm text-muted-foreground">
                No active warnings. Nutrition pacing and rate of change both look controlled today.
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}

function StreakBadge({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/70 p-3 text-center">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  label
}: {
  href: string;
  icon: ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      prefetch
      className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 px-4 py-3 text-sm font-medium transition hover:bg-white"
    >
      <span className="flex items-center gap-3">
        <span className="rounded-xl bg-secondary p-2">{icon}</span>
        {label}
      </span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
