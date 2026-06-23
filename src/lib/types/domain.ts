export type GoalType =
  | "cut"
  | "maintain"
  | "lean_bulk"
  | "muscle_gain"
  | "body_recomposition";
export type AppRole = "user" | "admin";
export type BiologicalSex = "male" | "female";
export type PreferredUnits = "metric" | "imperial";
export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type CoachingSeverity = "info" | "warning" | "danger";
export type PhotoPose = "front" | "side" | "back";
export type MoodState = "low" | "steady" | "high";
export type FoodStatus = "pending" | "approved" | "rejected";

export interface Timestamped {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfile extends Timestamped {
  user_id: string;
  role: AppRole;
  first_name: string;
  age: number;
  sex: BiologicalSex;
  height_cm: number;
  current_weight_kg: number;
  starting_weight_kg: number;
  goal_weight_kg: number;
  estimated_body_fat_percent: number | null;
  goal: GoalType;
  activity_level: ActivityLevel;
  target_calories: number;
  target_protein_g: number;
  target_fat_g: number;
  target_carbs_g: number;
  preferred_units: PreferredUnits;
}

export interface FoodEntry extends Timestamped {
  user_id: string;
  source_food_id: string | null;
  food_name: string;
  serving_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  meal_type: MealType;
  date: string;
  logged_at: string;
}

export interface DailyCheckin extends Timestamped {
  user_id: string;
  date: string;
  morning_weight_kg: number | null;
  mood: MoodState | null;
  steps: number;
  sleep_hours: number | null;
  energy_score: number | null;
  hunger_score: number | null;
  adherence_score: number | null;
  notes: string | null;
}

export interface BodyLog extends Timestamped {
  user_id: string;
  date: string;
  body_weight_kg: number;
  waist_cm: number | null;
  notes: string | null;
}

export interface ProgressPhoto extends Timestamped {
  user_id: string;
  body_log_id: string | null;
  pose: PhotoPose;
  image_path: string;
  image_url: string;
}

export interface ExerciseSet {
  id: string;
  exercise: string;
  sets: number;
  reps: number;
  weight_kg: number;
}

export interface TrainingLog extends Timestamped {
  user_id: string;
  date: string;
  training_session: string;
  exercises: ExerciseSet[];
  notes: string | null;
}

export interface CardioLog extends Timestamped {
  user_id: string;
  date: string;
  activity: string;
  duration_min: number;
  distance_km: number | null;
  calories_burned: number | null;
  notes: string | null;
}

export interface WeeklyAiReport extends Timestamped {
  user_id: string;
  week_start: string;
  estimatedBodyFatRange: string;
  cutOrBulkRecommendation: string;
  calorieAdjustment: string;
  proteinRecommendation: string;
  trainingNotes: string;
  cardioNotes: string;
  riskWarnings: string[];
  next7DayPlan: string[];
}

export interface SharedFood extends Timestamped {
  name: string;
  brand: string | null;
  serving_size_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  submitted_by: string;
  status: FoodStatus;
  verified_by: string | null;
  verified_at: string | null;
}

export interface ViewerContext {
  isDemoMode: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  role: AppRole;
  isAdmin: boolean;
}

export interface MacroTargets {
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
}

export interface DashboardNutritionSummary {
  totals: MacroTargets;
  remaining: MacroTargets;
  caloriePercentageUsed: number;
}

export interface ProgressAnalyticsSummary {
  average7DayWeight: number | null;
  average14DayWeight: number | null;
  averageCalories: number;
  averageProtein: number;
  estimatedDailySurplusDeficit: number;
  predictedWeeklyWeightChangeKg: number;
  weeklyWeightTrendPercent: number;
  goalProgressPercent: number;
  estimatedGoalDate: string | null;
}

export interface StreakSummary {
  loggingDays: number;
  weighInDays: number;
  proteinTargetDays: number;
}

export interface TrendPoint {
  date: string;
  value: number;
  target?: number;
}

export interface CoachingDashboardSummary {
  energyBalanceTrend: TrendPoint[];
  currentEnergyBalanceCalories: number;
  estimatedWeeklyWeightChangeKg: number;
  estimatedGoalDate: string | null;
  currentDeficitCalories?: number;
  weeklyAverageCalories: number;
  weeklyAverageProtein: number;
  coachingQualityScore: number;
  streaks: StreakSummary;
  dailyCoachingMessage: string;
  weightTrend: TrendPoint[];
  proteinTrend: TrendPoint[];
  calorieTrend: TrendPoint[];
  deficitTrend?: TrendPoint[];
}

export interface CoachingInsight {
  id: string;
  severity: CoachingSeverity;
  message: string;
  recommendation: string;
}

export interface WeeklyAnalysisResult {
  estimatedBodyFatRange: string;
  cutOrBulkRecommendation: string;
  calorieAdjustment: string;
  proteinRecommendation: string;
  trainingNotes: string;
  cardioNotes: string;
  riskWarnings: string[];
  next7DayPlan: string[];
}

export interface ReportChartPoint {
  date: string;
  calories: number;
  body_weight_kg: number | null;
  protein_g: number;
}

export type CustomFood = {
  id: string;
  name: string;
  brand?: string | null;
  serving_size_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at: string;
  updated_at: string;
};
