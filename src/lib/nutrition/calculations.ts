import { ACTIVITY_MULTIPLIERS } from "@/lib/constants/activity-levels";
import { getGoalConfig } from "@/lib/constants/goals";
import { ActivityLevel, BiologicalSex, GoalType, MacroTargets } from "@/lib/types/domain";

export const KCAL_PER_KG_BODY_WEIGHT = 7700;

export function calculateLeanBodyMassKg(weightKg: number, bodyFatPercent: number) {
  return weightKg * (1 - bodyFatPercent / 100);
}

export function calculateMifflinStJeorBmr({
  sex,
  age,
  heightCm,
  weightKg
}: {
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  weightKg: number;
}) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

export function calculateKatchMcArdleBmr(weightKg: number, bodyFatPercent: number) {
  const leanBodyMassKg = calculateLeanBodyMassKg(weightKg, bodyFatPercent);
  return 370 + 21.6 * leanBodyMassKg;
}

export function calculateBmr(params: {
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  weightKg: number;
  bodyFatPercent?: number | null;
}) {
  if (typeof params.bodyFatPercent === "number" && params.bodyFatPercent > 0 && params.bodyFatPercent < 60) {
    return calculateKatchMcArdleBmr(params.weightKg, params.bodyFatPercent);
  }

  return calculateMifflinStJeorBmr(params);
}

export function calculateTdee(bmr: number, activityLevel: ActivityLevel) {
  return bmr * ACTIVITY_MULTIPLIERS[activityLevel];
}

export function calculateGoalCalories(tdee: number, goal: GoalType) {
  return tdee + getGoalConfig(goal).energyOffsetKcal;
}

function selectProteinPerKg(goal: GoalType) {
  const [min, max] = getGoalConfig(goal).proteinRangeGPerKg;

  if (goal === "cut" || goal === "body_recomposition") {
    return max;
  }

  return Math.max(min, Math.min(max, 1.8));
}

export function calculateMacroTargets({
  calories,
  weightKg,
  goal
}: {
  calories: number;
  weightKg: number;
  goal: GoalType;
}): MacroTargets {
  const goalConfig = getGoalConfig(goal);
  const protein_g = Math.round(weightKg * selectProteinPerKg(goal));
  const minFat = Math.round(weightKg * goalConfig.fatGPerKg.min);
  const optimalFat = Math.round(weightKg * goalConfig.fatGPerKg.optimal);
  const proteinCalories = protein_g * 4;
  const optimalFatCalories = optimalFat * 9;
  const fat_g = calories - proteinCalories - optimalFatCalories > 0 ? optimalFat : minFat;
  const carbs_g = Math.max(0, Math.round((calories - proteinCalories - fat_g * 9) / 4));

  return {
    calories: Math.round(calories),
    protein_g,
    fat_g,
    carbs_g
  };
}

export function predictWeeklyWeightChangeKg(dailyEnergyBalanceCalories: number) {
  return Math.round(((dailyEnergyBalanceCalories * 7) / KCAL_PER_KG_BODY_WEIGHT) * 100) / 100;
}
