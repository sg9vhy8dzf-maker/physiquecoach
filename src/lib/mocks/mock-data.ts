import {
  SharedFood,
  BodyLog,
  CardioLog,
  DailyCheckin,
  FoodEntry,
  MoodState,
  ProgressPhoto,
  TrainingLog,
  UserProfile,
  WeeklyAiReport
} from "@/lib/types/domain";

const now = "2026-06-10T08:00:00.000Z";

export const mockProfile: UserProfile = {
  id: "profile_1",
  user_id: "demo-user",
  role: "admin",
  first_name: "Marcus",
  age: 31,
  sex: "male",
  height_cm: 180,
  current_weight_kg: 84.2,
  starting_weight_kg: 90,
  goal_weight_kg: 79,
  estimated_body_fat_percent: 14,
  goal: "cut",
  activity_level: "moderate",
  target_calories: 2350,
  target_protein_g: 190,
  target_fat_g: 65,
  target_carbs_g: 230,
  preferred_units: "metric",
  created_at: now,
  updated_at: now
};

export const mockFoodEntries: FoodEntry[] = [
  {
    id: "food_1",
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Egg white oats bowl",
    serving_size: "1 bowl",
    calories: 540,
    protein_g: 38,
    carbs_g: 62,
    fat_g: 14,
    meal_type: "breakfast",
    date: "2026-06-10",
    logged_at: "2026-06-10T07:20:00.000Z",
    created_at: now,
    updated_at: now
  },
  {
    id: "food_2",
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Chicken rice box",
    serving_size: "420 g",
    calories: 690,
    protein_g: 55,
    carbs_g: 79,
    fat_g: 14,
    meal_type: "lunch",
    date: "2026-06-10",
    logged_at: "2026-06-10T11:45:00.000Z",
    created_at: now,
    updated_at: now
  },
  {
    id: "food_3",
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Skyr and berries",
    serving_size: "1 cup",
    calories: 250,
    protein_g: 24,
    carbs_g: 23,
    fat_g: 4,
    meal_type: "snacks",
    date: "2026-06-10",
    logged_at: "2026-06-10T15:10:00.000Z",
    created_at: now,
    updated_at: now
  },
  {
    id: "food_4",
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Lean beef potato skillet",
    serving_size: "1 plate",
    calories: 710,
    protein_g: 56,
    carbs_g: 67,
    fat_g: 21,
    meal_type: "dinner",
    date: "2026-06-09",
    logged_at: "2026-06-09T18:25:00.000Z",
    created_at: now,
    updated_at: now
  }
];

export const mockHistoricalFoodEntries: FoodEntry[] = [
  "2026-06-09",
  "2026-06-08",
  "2026-06-07",
  "2026-06-06",
  "2026-06-05",
  "2026-06-04",
  "2026-06-03",
  "2026-06-02",
  "2026-06-01",
  "2026-05-31",
  "2026-05-30",
  "2026-05-29",
  "2026-05-28",
  "2026-05-27"
].flatMap((date, index) => [
  {
    id: `hist_breakfast_${index}`,
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Greek yogurt granola",
    serving_size: "1 bowl",
    calories: 420 + (index % 3) * 20,
    protein_g: 30,
    carbs_g: 46 + (index % 2) * 5,
    fat_g: 11,
    meal_type: "breakfast" as const,
    date,
    logged_at: `${date}T07:30:00.000Z`,
    created_at: now,
    updated_at: now
  },
  {
    id: `hist_lunch_${index}`,
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Turkey jasmine rice",
    serving_size: "1 box",
    calories: 640 + (index % 4) * 15,
    protein_g: 52,
    carbs_g: 74,
    fat_g: 12,
    meal_type: "lunch" as const,
    date,
    logged_at: `${date}T12:10:00.000Z`,
    created_at: now,
    updated_at: now
  },
  {
    id: `hist_dinner_${index}`,
    user_id: "demo-user",
    source_food_id: null,
    food_name: "Salmon potatoes",
    serving_size: "1 plate",
    calories: 760 + (index % 2) * 35,
    protein_g: 48,
    carbs_g: 63,
    fat_g: 29,
    meal_type: "dinner" as const,
    date,
    logged_at: `${date}T19:00:00.000Z`,
    created_at: now,
    updated_at: now
  }
]);

export const mockBodyLogs: BodyLog[] = [
  ["2026-05-27", 86.2, 87.5],
  ["2026-05-28", 86.0, 87.2],
  ["2026-05-29", 85.8, 87.1],
  ["2026-05-30", 85.7, 86.9],
  ["2026-05-31", 85.5, 86.8],
  ["2026-06-01", 85.3, 86.7],
  ["2026-06-02", 85.2, 86.6],
  ["2026-06-03", 85.0, 86.4],
  ["2026-06-04", 84.9, 86.3],
  ["2026-06-05", 84.7, 86.1],
  ["2026-06-06", 84.6, 86.0],
  ["2026-06-07", 84.5, 85.9],
  ["2026-06-08", 84.4, 85.7],
  ["2026-06-09", 84.3, 85.5],
  ["2026-06-10", 84.2, 85.4]
].map(([date, body_weight_kg, waist_cm], index) => ({
  id: `body_${index}`,
  user_id: "demo-user",
  date: String(date),
  body_weight_kg: Number(body_weight_kg),
  waist_cm: Number(waist_cm),
  notes: index % 5 === 0 ? "Good digestion and steady energy." : null,
  created_at: now,
  updated_at: now
}));

export const mockProgressPhotos: ProgressPhoto[] = [
  {
    id: "photo_front_0",
    user_id: "demo-user",
    body_log_id: "body_7",
    pose: "front",
    image_path: "demo/front-week-1.jpg",
    image_url:
      "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?auto=format&fit=crop&w=800&q=80",
    created_at: "2026-06-03T08:00:00.000Z",
    updated_at: now
  },
  {
    id: "photo_front_1",
    user_id: "demo-user",
    body_log_id: "body_14",
    pose: "front",
    image_path: "demo/front-week-3.jpg",
    image_url:
      "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80",
    created_at: "2026-06-10T08:00:00.000Z",
    updated_at: now
  },
  {
    id: "photo_side_1",
    user_id: "demo-user",
    body_log_id: "body_14",
    pose: "side",
    image_path: "demo/side-week-3.jpg",
    image_url:
      "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80",
    created_at: now,
    updated_at: now
  },
  {
    id: "photo_back_1",
    user_id: "demo-user",
    body_log_id: "body_14",
    pose: "back",
    image_path: "demo/back-week-3.jpg",
    image_url:
      "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80",
    created_at: now,
    updated_at: now
  }
];

export const mockTrainingLogs: TrainingLog[] = [
  {
    id: "train_1",
    user_id: "demo-user",
    date: "2026-06-10",
    training_session: "Upper Power",
    exercises: [
      { id: "set_1", exercise: "Incline Bench Press", sets: 4, reps: 6, weight_kg: 82.5 },
      { id: "set_2", exercise: "Weighted Pull-Up", sets: 4, reps: 6, weight_kg: 20 },
      { id: "set_3", exercise: "Seated Shoulder Press", sets: 3, reps: 8, weight_kg: 32.5 }
    ],
    notes: "Strength held despite lower carbs.",
    created_at: now,
    updated_at: now
  },
  {
    id: "train_2",
    user_id: "demo-user",
    date: "2026-06-08",
    training_session: "Lower Hypertrophy",
    exercises: [
      { id: "set_4", exercise: "Hack Squat", sets: 4, reps: 10, weight_kg: 140 },
      { id: "set_5", exercise: "Romanian Deadlift", sets: 3, reps: 8, weight_kg: 120 },
      { id: "set_6", exercise: "Walking Lunge", sets: 3, reps: 14, weight_kg: 22.5 }
    ],
    notes: null,
    created_at: now,
    updated_at: now
  }
];

export const mockCardioLogs: CardioLog[] = [
  {
    id: "cardio_1",
    user_id: "demo-user",
    date: "2026-06-10",
    activity: "Incline treadmill walk",
    duration_min: 28,
    distance_km: 2.9,
    calories_burned: 255,
    notes: "Post-lift cooldown.",
    created_at: now,
    updated_at: now
  },
  {
    id: "cardio_2",
    user_id: "demo-user",
    date: "2026-06-09",
    activity: "Outdoor walk",
    duration_min: 42,
    distance_km: 4.1,
    calories_burned: 300,
    notes: null,
    created_at: now,
    updated_at: now
  }
];

const moodPattern: MoodState[] = ["steady", "high", "steady", "steady", "low", "steady", "high"];

export const mockDailyCheckins: DailyCheckin[] = [
  ["2026-06-04", 84.9, 7, 5],
  ["2026-06-05", 84.7, 8, 5],
  ["2026-06-06", 84.6, 7, 6],
  ["2026-06-07", 84.5, 8, 6],
  ["2026-06-08", 84.4, 7, 5],
  ["2026-06-09", 84.3, 8, 6],
  ["2026-06-10", 84.2, 8, 6]
].map(([date, morning_weight_kg, energy_score, hunger_score], index) => ({
  id: `checkin_${index + 1}`,
  user_id: "demo-user",
  date: String(date),
  morning_weight_kg: Number(morning_weight_kg),
  mood: moodPattern[index] ?? "steady",
  steps: 9600 + index * 420,
  sleep_hours: 7 + (index % 3) * 0.3,
  energy_score: Number(energy_score),
  hunger_score: Number(hunger_score),
  adherence_score: 8 + (index % 2),
  notes: index === 6 ? "High output day." : null,
  created_at: now,
  updated_at: now
}));

export const mockWeeklyReports: WeeklyAiReport[] = [
  {
    id: "report_1",
    user_id: "demo-user",
    week_start: "2026-06-08",
    estimatedBodyFatRange: "13-15%",
    cutOrBulkRecommendation: "Continue the cut with a controlled deficit.",
    calorieAdjustment: "No calorie change",
    proteinRecommendation: "Stay between 190-205 g protein daily.",
    trainingNotes: "Keep pressing intensity high and trim failure work on accessories.",
    cardioNotes: "Hold 3 low-intensity sessions this week.",
    riskWarnings: ["Keep an eye on sleep because training quality depends on it."],
    next7DayPlan: [
      "Keep breakfast under 30% of calories.",
      "Hit 10k steps daily.",
      "Average at least 190 g protein."
    ],
    created_at: now,
    updated_at: now
  }
];

export const allMockFoodEntries = [...mockHistoricalFoodEntries, ...mockFoodEntries];

export const mockSharedFoods: SharedFood[] = [
  {
    id: "shared_food_1",
    name: "Cream of rice",
    brand: "Generic",
    serving_size_g: 50,
    calories: 180,
    protein_g: 4,
    carbs_g: 40,
    fat_g: 0,
    submitted_by: "demo-user",
    status: "approved",
    verified_by: "demo-user",
    verified_at: now,
    created_at: now,
    updated_at: now
  },
  {
    id: "shared_food_2",
    name: "0% Greek yogurt",
    brand: "Store Brand",
    serving_size_g: 170,
    calories: 100,
    protein_g: 18,
    carbs_g: 6,
    fat_g: 0,
    submitted_by: "demo-user",
    status: "approved",
    verified_by: "demo-user",
    verified_at: now,
    created_at: now,
    updated_at: now
  },
  {
    id: "shared_food_3",
    name: "Air-chilled chicken breast",
    brand: "Prep Kitchen",
    serving_size_g: 100,
    calories: 165,
    protein_g: 31,
    carbs_g: 0,
    fat_g: 3.6,
    submitted_by: "demo-user",
    status: "approved",
    verified_by: "demo-user",
    verified_at: now,
    created_at: now,
    updated_at: now
  },
  {
    id: "shared_food_4",
    name: "Blueberry overnight oats",
    brand: "Marcus Meal Prep",
    serving_size_g: 220,
    calories: 320,
    protein_g: 20,
    carbs_g: 48,
    fat_g: 6,
    submitted_by: "demo-user",
    status: "pending",
    verified_by: null,
    verified_at: null,
    created_at: now,
    updated_at: now
  }
];
