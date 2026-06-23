import { z } from "zod";

const nullableNumberFromInput = z.preprocess((value) => {
  if (value === "" || value === undefined || value === null) {
    return null;
  }

  return Number(value);
}, z.number().nullable());

export const profileSchema = z.object({
  first_name: z.string().min(2).max(60),
  age: z.coerce.number().min(16).max(80),
  sex: z.enum(["male", "female"]),
  height_cm: z.coerce.number().min(120).max(240),
  current_weight_kg: z.coerce.number().min(35).max(250),
  starting_weight_kg: z.coerce.number().min(35).max(250),
  goal_weight_kg: z.coerce.number().min(35).max(250),
  estimated_body_fat_percent: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 4 && value <= 50),
    "Body fat must be between 4 and 50%"
  ),
  goal: z.enum(["cut", "maintain", "lean_bulk", "muscle_gain", "body_recomposition"]),
  activity_level: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  preferred_units: z.enum(["metric", "imperial"])
});

export const foodEntrySchema = z.object({
  food_name: z.string().min(2).max(120),
  serving_size: z.string().min(1).max(80),
  calories: z.coerce.number().min(0).max(5000),
  protein_g: z.coerce.number().min(0).max(300),
  carbs_g: z.coerce.number().min(0).max(500),
  fat_g: z.coerce.number().min(0).max(200),
  meal_type: z.enum(["breakfast", "lunch", "dinner", "snacks"]),
  date: z.string().min(10).max(10)
});

export const customFoodSchema = z.object({
  name: z.string().min(2).max(120),
  brand: z.string().max(120),
  serving_size_g: z.coerce.number().min(1).max(5000),
  calories: z.coerce.number().min(0).max(5000),
  protein_g: z.coerce.number().min(0).max(300),
  carbs_g: z.coerce.number().min(0).max(500),
  fat_g: z.coerce.number().min(0).max(200)
});

export const bodyLogSchema = z.object({
  date: z.string().min(10).max(10),
  body_weight_kg: z.coerce.number().min(35).max(250),
  waist_cm: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 40 && value <= 200),
    "Waist must be between 40 and 200 cm"
  ),
  notes: z.string().max(500).nullable()
});

export const exerciseSetSchema = z.object({
  id: z.string(),
  exercise: z.string().min(2).max(80),
  sets: z.coerce.number().min(1).max(12),
  reps: z.coerce.number().min(1).max(50),
  weight_kg: z.coerce.number().min(0).max(500)
});

export const trainingLogSchema = z.object({
  date: z.string().min(10).max(10),
  training_session: z.string().min(2).max(120),
  exercises: z.array(exerciseSetSchema).min(1),
  notes: z.string().max(500).nullable()
});

export const cardioLogSchema = z.object({
  date: z.string().min(10).max(10),
  activity: z.string().min(2).max(80),
  duration_min: z.coerce.number().min(1).max(360),
  distance_km: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 0 && value <= 100),
    "Distance must be between 0 and 100 km"
  ),
  calories_burned: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 0 && value <= 5000),
    "Calories burned must be between 0 and 5000"
  ),
  notes: z.string().max(500).nullable()
});

export const dailyCheckinSchema = z.object({
  date: z.string().min(10).max(10),
  morning_weight_kg: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 35 && value <= 250),
    "Morning weight must be between 35 and 250 kg"
  ),
  mood: z.enum(["low", "steady", "high"]).nullable(),
  energy_score: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 1 && value <= 10),
    "Energy must be between 1 and 10"
  ),
  hunger_score: nullableNumberFromInput.refine(
    (value) => value === null || (value >= 1 && value <= 10),
    "Hunger must be between 1 and 10"
  ),
  notes: z.string().max(500).nullable()
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
export type FoodEntryFormValues = z.infer<typeof foodEntrySchema>;
export type CustomFoodFormValues = z.infer<typeof customFoodSchema>;
export type BodyLogFormValues = z.infer<typeof bodyLogSchema>;
export type TrainingLogFormValues = z.infer<typeof trainingLogSchema>;
export type CardioLogFormValues = z.infer<typeof cardioLogSchema>;
export type DailyCheckinFormValues = z.infer<typeof dailyCheckinSchema>;
