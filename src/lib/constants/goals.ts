import { GoalType } from "@/lib/types/domain";

export interface GoalConfig {
  value: GoalType;
  label: string;
  shortLabel: string;
  description: string;
  energyOffsetKcal: number;
  proteinRangeGPerKg: [number, number];
  fatGPerKg: {
    min: number;
    optimal: number;
    upper: number;
  };
  safeWeeklyRatePercent: [number, number];
}

export const GOAL_CONFIG: Record<GoalType, GoalConfig> = {
  cut: {
    value: "cut",
    label: "Fat loss",
    shortLabel: "Cut",
    description: "Controlled deficit with high protein to preserve lean mass.",
    energyOffsetKcal: -450,
    proteinRangeGPerKg: [1.8, 2.4],
    fatGPerKg: { min: 0.6, optimal: 0.75, upper: 1 },
    safeWeeklyRatePercent: [-1, -0.5]
  },
  maintain: {
    value: "maintain",
    label: "Maintenance",
    shortLabel: "Maintain",
    description: "Stable calories while improving consistency, training output, and recovery.",
    energyOffsetKcal: 0,
    proteinRangeGPerKg: [1.6, 2.2],
    fatGPerKg: { min: 0.6, optimal: 0.85, upper: 1.1 },
    safeWeeklyRatePercent: [-0.25, 0.25]
  },
  lean_bulk: {
    value: "lean_bulk",
    label: "Lean bulk",
    shortLabel: "Lean bulk",
    description: "Small surplus designed to gain muscle with limited fat gain.",
    energyOffsetKcal: 250,
    proteinRangeGPerKg: [1.6, 2.2],
    fatGPerKg: { min: 0.6, optimal: 0.85, upper: 1.1 },
    safeWeeklyRatePercent: [0.25, 0.5]
  },
  muscle_gain: {
    value: "muscle_gain",
    label: "Muscle gain",
    shortLabel: "Muscle gain",
    description: "Moderate surplus for users prioritizing faster muscle and strength gain.",
    energyOffsetKcal: 350,
    proteinRangeGPerKg: [1.6, 2.2],
    fatGPerKg: { min: 0.6, optimal: 0.9, upper: 1.2 },
    safeWeeklyRatePercent: [0.25, 0.75]
  },
  body_recomposition: {
    value: "body_recomposition",
    label: "Body recomposition",
    shortLabel: "Recomp",
    description: "Near-maintenance calories with high protein for fat loss and muscle gain signals.",
    energyOffsetKcal: -150,
    proteinRangeGPerKg: [2, 2.4],
    fatGPerKg: { min: 0.6, optimal: 0.8, upper: 1 },
    safeWeeklyRatePercent: [-0.25, 0.25]
  }
};

export const GOAL_OPTIONS = Object.values(GOAL_CONFIG);

export function getGoalConfig(goal: GoalType) {
  return GOAL_CONFIG[goal];
}

export function getEnergyBalanceLabel(value: number) {
  if (value > 50) {
    return "surplus";
  }

  if (value < -50) {
    return "deficit";
  }

  return "near maintenance";
}
