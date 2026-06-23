import { buildDashboardNutritionSummary } from "@/lib/analytics/progress";
import { getGoalConfig } from "@/lib/constants/goals";
import { CoachingInsight, FoodEntry, UserProfile } from "@/lib/types/domain";

export interface RulesContext {
  now: Date;
  profile: UserProfile;
  foodEntries: FoodEntry[];
  weeklyWeightTrendPercent: number;
}

export interface CoachingRule {
  id: string;
  evaluate: (context: RulesContext) => CoachingInsight | null;
}

function percentOfTarget(value: number, target: number) {
  return (value / Math.max(target, 1)) * 100;
}

function caloriesByMeal(entries: FoodEntry[], mealType: FoodEntry["meal_type"]) {
  return entries
    .filter((entry) => entry.meal_type === mealType)
    .reduce((sum, entry) => sum + entry.calories, 0);
}

function caloriesBeforeHour(entries: FoodEntry[], hour: number) {
  return entries
    .filter((entry) => new Date(entry.logged_at).getHours() < hour)
    .reduce((sum, entry) => sum + entry.calories, 0);
}

function proteinByMealTiming(entries: FoodEntry[]) {
  return entries
    .filter((entry) => new Date(entry.logged_at).getHours() <= 19)
    .reduce((sum, entry) => sum + entry.protein_g, 0);
}

export const coachingRules: CoachingRule[] = [
  {
    id: "breakfast-calorie-heavy",
    evaluate: ({ foodEntries, profile }) => {
      const breakfastCalories = caloriesByMeal(foodEntries, "breakfast");
      const breakfastShare = percentOfTarget(breakfastCalories, profile.target_calories);
      if (breakfastShare <= 45) {
        return null;
      }

      return {
        id: "breakfast-calorie-heavy",
        severity: "warning",
        message: `High-calorie breakfast warning: you have used ${Math.round(
          breakfastShare
        )}% of today’s calorie target already.`,
        recommendation: "Keep lunch lighter and center the next meal around lean protein plus fruit or vegetables."
      };
    }
  },
  {
    id: "calories-early",
    evaluate: ({ foodEntries, profile, now }) => {
      const before14Calories = caloriesBeforeHour(foodEntries, 14);
      const share = percentOfTarget(before14Calories, profile.target_calories);
      if (now.getHours() < 14 || share <= 70) {
        return null;
      }

      return {
        id: "calories-early",
        severity: "warning",
        message: "Careful: you have used most of your calories early in the day.",
        recommendation: "Prioritize high-volume foods, hydration, and plan the evening meal before hunger spikes."
      };
    }
  },
  {
    id: "protein-low-by-dinner",
    evaluate: ({ foodEntries, profile, now }) => {
      if (now.getHours() < 17) {
        return null;
      }

      const proteinShare = percentOfTarget(proteinByMealTiming(foodEntries), profile.target_protein_g);
      if (proteinShare >= 40) {
        return null;
      }

      return {
        id: "protein-low-by-dinner",
        severity: "warning",
        message: "Protein is low today. Prioritize lean protein in your next meal.",
        recommendation: "A practical fix is 30-45 g of protein from chicken, yogurt, whey, egg whites, tofu, or fish."
      };
    }
  },
  {
    id: "calories-over-target",
    evaluate: ({ foodEntries, profile }) => {
      const summary = buildDashboardNutritionSummary(foodEntries, {
        calories: profile.target_calories,
        protein_g: profile.target_protein_g,
        fat_g: profile.target_fat_g,
        carbs_g: profile.target_carbs_g
      });

      if (summary.totals.calories <= profile.target_calories * 1.1) {
        return null;
      }

      return {
        id: "calories-over-target",
        severity: "danger",
        message: "You are above your calorie target today.",
        recommendation: "Tighten the next 1-2 meals and avoid turning one high day into a full weekend spillover."
      };
    }
  },
  {
    id: "rate-too-fast",
    evaluate: ({ weeklyWeightTrendPercent, profile }) => {
      const [safeMin, safeMax] = getGoalConfig(profile.goal).safeWeeklyRatePercent;
      const isTooFastLoss = weeklyWeightTrendPercent < safeMin;
      const isTooFastGain = weeklyWeightTrendPercent > safeMax;

      if (!isTooFastLoss && !isTooFastGain) {
        return null;
      }

      return {
        id: "rate-too-fast",
        severity: "danger",
        message: isTooFastLoss
          ? "Weight is dropping faster than the planned goal range."
          : "Weight is rising faster than the planned goal range.",
        recommendation: isTooFastLoss
          ? "Increase intake by 100-150 kcal or reduce cardio slightly, then reassess after 7 days."
          : "Reduce intake by 100-150 kcal or keep the surplus tighter for better gain quality."
      };
    }
  },
  {
    id: "fat-loss-stalling",
    evaluate: ({ weeklyWeightTrendPercent, profile }) => {
      if (profile.goal !== "cut" || weeklyWeightTrendPercent <= -0.25) {
        return null;
      }

      return {
        id: "fat-loss-stalling",
        severity: "warning",
        message: "Fat-loss progress may be stalling.",
        recommendation: "A small 100-150 kcal reduction or one additional cardio block is usually enough for the next check-in."
      };
    }
  },
  {
    id: "protein-target-too-low",
    evaluate: ({ profile }) => {
      const [minProtein] = getGoalConfig(profile.goal).proteinRangeGPerKg;
      const proteinPerKg = profile.target_protein_g / Math.max(profile.current_weight_kg, 1);
      if (proteinPerKg >= minProtein) {
        return null;
      }

      return {
        id: "protein-target-too-low",
        severity: "info",
        message: "Protein target may be too low for your physique goal.",
        recommendation: `Move protein closer to at least ${minProtein} g/kg before changing calories more aggressively.`
      };
    }
  }
];

export function evaluateCoachingRules(context: RulesContext) {
  return coachingRules
    .map((rule) => rule.evaluate(context))
    .filter((rule): rule is CoachingInsight => Boolean(rule));
}
