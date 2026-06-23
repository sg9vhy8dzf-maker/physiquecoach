import { generateWeeklyAnalysis } from "@/lib/ai/mock-weekly-analysis";
import { isSupabaseEnabled } from "@/lib/env";
import {
  allMockFoodEntries,
  mockBodyLogs,
  mockCardioLogs,
  mockDailyCheckins,
  mockFoodEntries,
  mockProfile,
  mockProgressPhotos,
  mockSharedFoods,
  mockTrainingLogs,
  mockWeeklyReports
} from "@/lib/mocks/mock-data";
import {
  BodyLog,
  CardioLog,
  DailyCheckin,
  FoodEntry,
  MealType,
  ProgressPhoto,
  SharedFood,
  TrainingLog,
  UserProfile,
  WeeklyAiReport
} from "@/lib/types/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateId, startOfWeekIso } from "@/lib/utils";

const WEEKLY_REPORTS_TABLE = "weekly_checkin_reports";

type ProfileInput = Omit<
  UserProfile,
  "id" | "created_at" | "updated_at" | "user_id" | "role" | "target_calories" | "target_protein_g" | "target_fat_g" | "target_carbs_g"
> & {
  target_calories: number;
  target_protein_g: number;
  target_fat_g: number;
  target_carbs_g: number;
};

type FoodEntryInput = Omit<
  FoodEntry,
  "id" | "created_at" | "updated_at" | "user_id" | "logged_at"
>;
type FoodEntryUpdateInput = Partial<FoodEntryInput> & Pick<FoodEntry, "id">;
type DailyCheckinInput = Omit<
  DailyCheckin,
  "id" | "created_at" | "updated_at" | "user_id" | "steps" | "sleep_hours" | "adherence_score"
> & {
  steps?: number;
  sleep_hours?: number | null;
  adherence_score?: number | null;
};
type BodyLogInput = Omit<BodyLog, "id" | "created_at" | "updated_at" | "user_id">;
type TrainingLogInput = Omit<TrainingLog, "id" | "created_at" | "updated_at" | "user_id">;
type CardioLogInput = Omit<CardioLog, "id" | "created_at" | "updated_at" | "user_id">;
type SharedFoodInput = Omit<
  SharedFood,
  "id" | "created_at" | "updated_at" | "submitted_by" | "status" | "verified_by" | "verified_at"
>;
type SharedFoodReviewInput = Pick<
  SharedFood,
  "id" | "name" | "brand" | "serving_size_g" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "status"
>;

function roundToNumber(value: number, decimals = 1) {
  const multiplier = 10 ** decimals;
  return Math.round(value * multiplier) / multiplier;
}

function roundCalories(value: number) {
  return Math.round(value);
}

function normalizeBrand(brand: string | null | undefined) {
  const trimmed = brand?.trim();
  return trimmed ? trimmed : null;
}

function deriveFirstName(
  metadata: Record<string, unknown> | null | undefined,
  email: string | null | undefined
) {
  const metadataFirstName =
    typeof metadata?.first_name === "string" ? metadata.first_name.trim() : "";
  if (metadataFirstName.length >= 2) {
    return metadataFirstName;
  }

  const fullName =
    typeof metadata?.full_name === "string" ? metadata.full_name.trim() : "";
  const firstTokenFromFullName = fullName.split(/\s+/)[0]?.trim() ?? "";
  if (firstTokenFromFullName.length >= 2) {
    return firstTokenFromFullName;
  }

  const localPart = email?.split("@")[0]?.trim() || "";
  const clean = localPart.replace(/[^a-z0-9]/gi, " ").trim();
  const firstTokenFromEmail = clean.split(/\s+/)[0] || "";
  if (firstTokenFromEmail.length >= 2) {
    return firstTokenFromEmail.charAt(0).toUpperCase() + firstTokenFromEmail.slice(1).toLowerCase();
  }

  return "New User";
}

function createDefaultProfileRecord(
  userId: string,
  email: string | null | undefined,
  metadata: Record<string, unknown> | null | undefined
) {
  const timestamp = new Date().toISOString();

  return {
    id: userId,
    role: "user" as const,
    first_name: deriveFirstName(metadata, email),
    age: 25,
    sex: "male" as const,
    height_cm: 180,
    current_weight_kg: 80,
    starting_weight_kg: 80,
    goal_weight_kg: 75,
    estimated_body_fat_percent: 18,
    goal: "cut" as const,
    activity_level: "moderate" as const,
    target_calories: 2500,
    target_protein_g: 180,
    target_fat_g: 70,
    target_carbs_g: 250,
    preferred_units: "metric" as const,
    created_at: timestamp,
    updated_at: timestamp
  };
}

function buildFoodEntryFromSharedFood(
  food: SharedFood,
  input: { grams: number; mealType: MealType; date: string; userId: string }
): FoodEntry {
  const ratio = input.grams / food.serving_size_g;

  return {
    id: generateId("food"),
    user_id: input.userId,
    source_food_id: food.id,
    food_name: food.name,
    serving_size: `${roundToNumber(input.grams, 1)} g`,
    calories: roundCalories(food.calories * ratio),
    protein_g: roundToNumber(food.protein_g * ratio, 1),
    carbs_g: roundToNumber(food.carbs_g * ratio, 1),
    fat_g: roundToNumber(food.fat_g * ratio, 1),
    meal_type: input.mealType,
    date: input.date,
    logged_at: `${input.date}T18:00:00.000Z`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

function mapProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    ...(row as Omit<UserProfile, "user_id" | "role">),
    user_id: String(row.id),
    role: row.role === "admin" ? "admin" : "user"
  };
}

function mapWeeklyReportRow(row: Record<string, unknown>): WeeklyAiReport {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    week_start: String(row.week_start),
    estimatedBodyFatRange: String(row.estimated_body_fat_range),
    cutOrBulkRecommendation: String(row.cut_or_bulk_recommendation),
    calorieAdjustment: String(row.calorie_adjustment),
    proteinRecommendation: String(row.protein_recommendation),
    trainingNotes: String(row.training_notes),
    cardioNotes: String(row.cardio_notes),
    riskWarnings: (row.risk_warnings as string[]) ?? [],
    next7DayPlan: (row.next_7_day_plan as string[]) ?? [],
    created_at: String(row.created_at),
    updated_at: String(row.updated_at)
  };
}

function mapSharedFoodRow(row: Record<string, unknown>): SharedFood {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: typeof row.brand === "string" ? row.brand : null,
    serving_size_g: Number(row.serving_size_g),
    calories: Number(row.calories),
    protein_g: Number(row.protein_g),
    carbs_g: Number(row.carbs_g),
    fat_g: Number(row.fat_g),
    submitted_by: String(row.submitted_by),
    status: String(row.status) as SharedFood["status"],
    verified_by: row.verified_by ? String(row.verified_by) : null,
    verified_at: row.verified_at ? String(row.verified_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at)
  };
}

async function getAuthenticatedSupabaseContext() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No authenticated user found.");
  }

  return { supabase, user };
}

async function getSupabaseUserId() {
  const { user } = await getAuthenticatedSupabaseContext();
  return user.id;
}

async function ensureSupabaseProfile() {
  const { supabase, user } = await getAuthenticatedSupabaseContext();
  const { data: existing, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (existing) {
    return mapProfileRow(existing as Record<string, unknown>);
  }

  const payload = createDefaultProfileRecord(
    user.id,
    user.email,
    (user.user_metadata as Record<string, unknown> | undefined) ?? null
  );
  const { error: insertError } = await supabase.from("profiles").insert(payload);

  if (insertError && !insertError.message.toLowerCase().includes("duplicate key")) {
    throw new Error(insertError.message);
  }

  const { data: created, error: fetchError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!created) {
    throw new Error("Could not create profile.");
  }

  return mapProfileRow(created as Record<string, unknown>);
}

export interface AppRepository {
  getProfile(): Promise<UserProfile>;
  getFoodEntries(date?: string): Promise<FoodEntry[]>;
  getAllFoodEntries(): Promise<FoodEntry[]>;
  getRecentFoods(limit?: number): Promise<FoodEntry[]>;
  getVisibleFoods(limit?: number): Promise<SharedFood[]>;
  searchFoods(query: string, limit?: number): Promise<SharedFood[]>;
  getPendingFoodsForAdmin(): Promise<SharedFood[]>;
  getBodyLogs(): Promise<BodyLog[]>;
  getCardioLogs(): Promise<CardioLog[]>;
  getTrainingLogs(): Promise<TrainingLog[]>;
  getProgressPhotos(): Promise<ProgressPhoto[]>;
  getDailyCheckins(): Promise<DailyCheckin[]>;
  getWeeklyReports(): Promise<WeeklyAiReport[]>;
  saveFoodEntry(input: FoodEntryInput): Promise<FoodEntry>;
  saveFoodEntryFromFood(input: {
    foodId: string;
    grams: number;
    mealType: MealType;
    date: string;
  }): Promise<FoodEntry>;
  updateFoodEntry(input: FoodEntryUpdateInput): Promise<FoodEntry>;
  deleteFoodEntry(id: string): Promise<void>;
  duplicateMealEntries(date: string, mealType: MealType, destinationDate: string): Promise<FoodEntry[]>;
  submitFood(input: SharedFoodInput): Promise<SharedFood>;
  reviewFood(input: SharedFoodReviewInput): Promise<SharedFood>;
  saveDailyCheckin(input: DailyCheckinInput): Promise<DailyCheckin>;
  saveBodyLog(input: BodyLogInput): Promise<BodyLog>;
  saveTrainingLog(input: TrainingLogInput): Promise<TrainingLog>;
  saveCardioLog(input: CardioLogInput): Promise<CardioLog>;
  saveProfile(input: ProfileInput): Promise<UserProfile>;
  createWeeklyReport(): Promise<WeeklyAiReport>;
}

let demoProfile = { ...mockProfile };
let demoFoodEntries = [...allMockFoodEntries];
let demoBodyLogs = [...mockBodyLogs];
let demoTrainingLogs = [...mockTrainingLogs];
let demoCardioLogs = [...mockCardioLogs];
let demoDailyCheckins = [...mockDailyCheckins];
let demoProgressPhotos = [...mockProgressPhotos];
let demoWeeklyReports = [...mockWeeklyReports];
let demoSharedFoods = [...mockSharedFoods];

const demoRepository: AppRepository = {
  async getProfile() {
    return demoProfile;
  },
  async getFoodEntries(date) {
    if (!date) {
      return demoFoodEntries;
    }

    return demoFoodEntries.filter((entry) => entry.date === date);
  },
  async getAllFoodEntries() {
    return demoFoodEntries;
  },
  async getRecentFoods(limit = 6) {
    const uniqueEntries = demoFoodEntries.reduce<FoodEntry[]>((accumulator, entry) => {
      if (accumulator.some((item) => item.food_name.toLowerCase() === entry.food_name.toLowerCase())) {
        return accumulator;
      }

      accumulator.push(entry);
      return accumulator;
    }, []);

    return uniqueEntries.slice(0, limit);
  },
  async getVisibleFoods(limit = 40) {
    return demoSharedFoods
      .filter((food) => food.status === "approved" || (food.submitted_by === "demo-user" && food.status === "pending"))
      .slice(0, limit);
  },
  async searchFoods(query, limit = 8) {
    const normalizedQuery = query.trim().toLowerCase();

    if (normalizedQuery.length < 2) {
      return [];
    }

    return demoSharedFoods
      .filter((food) => {
        const label = `${food.name} ${food.brand ?? ""}`.toLowerCase();
        return food.status === "approved" && label.includes(normalizedQuery);
      })
      .slice(0, limit);
  },
  async getPendingFoodsForAdmin() {
    return demoSharedFoods.filter((food) => food.status === "pending");
  },
  async getBodyLogs() {
    return demoBodyLogs;
  },
  async getCardioLogs() {
    return demoCardioLogs;
  },
  async getTrainingLogs() {
    return demoTrainingLogs;
  },
  async getProgressPhotos() {
    return demoProgressPhotos;
  },
  async getDailyCheckins() {
    return demoDailyCheckins;
  },
  async getWeeklyReports() {
    return demoWeeklyReports;
  },
  async saveDailyCheckin(input) {
    const existing = demoDailyCheckins.find((checkin) => checkin.date === input.date);
    const record: DailyCheckin = {
      id: existing?.id ?? generateId("checkin"),
      user_id: "demo-user",
      date: input.date,
      morning_weight_kg: input.morning_weight_kg ?? null,
      mood: input.mood ?? null,
      steps: input.steps ?? existing?.steps ?? 0,
      sleep_hours: input.sleep_hours ?? existing?.sleep_hours ?? null,
      energy_score: input.energy_score ?? null,
      hunger_score: input.hunger_score ?? null,
      adherence_score: input.adherence_score ?? existing?.adherence_score ?? null,
      notes: input.notes ?? null,
      created_at: existing?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    demoDailyCheckins = [record, ...demoDailyCheckins.filter((checkin) => checkin.date !== input.date)].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    if (typeof record.morning_weight_kg === "number") {
      const syncedWeight = record.morning_weight_kg;
      demoProfile = { ...demoProfile, current_weight_kg: record.morning_weight_kg };
      const bodyLog = demoBodyLogs.find((log) => log.date === record.date);
      if (bodyLog) {
        demoBodyLogs = demoBodyLogs.map((log) =>
          log.date === record.date
            ? { ...log, body_weight_kg: syncedWeight, updated_at: new Date().toISOString() }
            : log
        );
      } else {
        demoBodyLogs = [
          ...demoBodyLogs,
          {
            id: generateId("body"),
            user_id: "demo-user",
            date: record.date,
            body_weight_kg: syncedWeight,
            waist_cm: null,
            notes: "Created from daily check-in.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ].sort((a, b) => a.date.localeCompare(b.date));
      }
    }

    return record;
  },
  async saveFoodEntry(input) {
    const entry: FoodEntry = {
      id: generateId("food"),
      user_id: "demo-user",
      logged_at: `${input.date}T18:00:00.000Z`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...input,
      source_food_id: input.source_food_id ?? null
    };

    demoFoodEntries = [entry, ...demoFoodEntries];
    return entry;
  },
  async saveFoodEntryFromFood(input) {
    const food = demoSharedFoods.find((entry) => entry.id === input.foodId);

    if (!food) {
      throw new Error("Food not found.");
    }

    const entry = buildFoodEntryFromSharedFood(food, {
      grams: input.grams,
      mealType: input.mealType,
      date: input.date,
      userId: "demo-user"
    });

    demoFoodEntries = [entry, ...demoFoodEntries];
    return entry;
  },
  async updateFoodEntry(input) {
    const existing = demoFoodEntries.find((entry) => entry.id === input.id);
    if (!existing) {
      throw new Error("Food entry not found.");
    }

    const updated: FoodEntry = {
      ...existing,
      ...input,
      source_food_id: input.source_food_id ?? existing.source_food_id ?? null,
      updated_at: new Date().toISOString()
    };

    demoFoodEntries = demoFoodEntries.map((entry) => (entry.id === input.id ? updated : entry));
    return updated;
  },
  async deleteFoodEntry(id) {
    demoFoodEntries = demoFoodEntries.filter((entry) => entry.id !== id);
  },
  async duplicateMealEntries(date, mealType, destinationDate) {
    const sourceEntries = demoFoodEntries.filter(
      (entry) => entry.date === date && entry.meal_type === mealType
    );

    const duplicates = sourceEntries.map((entry) => ({
      ...entry,
      id: generateId("food"),
      date: destinationDate,
      logged_at: `${destinationDate}T18:00:00.000Z`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    demoFoodEntries = [...duplicates, ...demoFoodEntries];
    return duplicates;
  },
  async submitFood(input) {
    const food: SharedFood = {
      id: generateId("shared_food"),
      name: input.name,
      brand: normalizeBrand(input.brand),
      serving_size_g: input.serving_size_g,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      submitted_by: "demo-user",
      status: "pending",
      verified_by: null,
      verified_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    demoSharedFoods = [food, ...demoSharedFoods];
    return food;
  },
  async reviewFood(input) {
    const existing = demoSharedFoods.find((food) => food.id === input.id);
    if (!existing) {
      throw new Error("Food not found.");
    }

    const updated: SharedFood = {
      ...existing,
      name: input.name,
      brand: normalizeBrand(input.brand),
      serving_size_g: input.serving_size_g,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      status: input.status,
      verified_by: "demo-user",
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    demoSharedFoods = demoSharedFoods.map((food) => (food.id === input.id ? updated : food));
    return updated;
  },
  async saveBodyLog(input) {
    const entry: BodyLog = {
      id: generateId("body"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...input
    };

    demoBodyLogs = [...demoBodyLogs, entry].sort((a, b) => a.date.localeCompare(b.date));
    demoProfile = { ...demoProfile, current_weight_kg: input.body_weight_kg };
    return entry;
  },
  async saveTrainingLog(input) {
    const entry: TrainingLog = {
      id: generateId("training"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...input
    };

    demoTrainingLogs = [entry, ...demoTrainingLogs];
    return entry;
  },
  async saveCardioLog(input) {
    const entry: CardioLog = {
      id: generateId("cardio"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...input
    };

    demoCardioLogs = [entry, ...demoCardioLogs];
    return entry;
  },
  async saveProfile(input) {
    demoProfile = {
      ...demoProfile,
      ...input,
      updated_at: new Date().toISOString()
    };

    return demoProfile;
  },
  async createWeeklyReport() {
    const analysis = await generateWeeklyAnalysis({
      profile: demoProfile,
      foodEntries: demoFoodEntries,
      bodyLogs: demoBodyLogs
    });
    const weekStart = startOfWeekIso();
    const existing = demoWeeklyReports.find((report) => report.week_start === weekStart);

    const report: WeeklyAiReport = {
      id: existing?.id ?? generateId("weekly"),
      user_id: "demo-user",
      week_start: weekStart,
      created_at: existing?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...analysis
    };

    demoWeeklyReports = [report, ...demoWeeklyReports.filter((item) => item.week_start !== weekStart)];
    return report;
  }
};

const supabaseRepository: AppRepository = {
  async getProfile() {
    return ensureSupabaseProfile();
  },
  async getFoodEntries(date) {
    const supabase = createSupabaseServerClient();
    let query = supabase.from("food_entries").select("*").order("logged_at", { ascending: true });
    if (date) {
      query = query.eq("date", date);
    }
    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as FoodEntry[];
  },
  async getAllFoodEntries() {
    return this.getFoodEntries();
  },
  async getRecentFoods(limit = 6) {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("food_entries")
      .select("*")
      .order("logged_at", { ascending: false })
      .limit(100);

    if (error) {
      throw new Error(error.message);
    }

    const recentEntries = (data ?? []) as FoodEntry[];

    const uniqueEntries = recentEntries.reduce<FoodEntry[]>((accumulator, entry) => {
      if (accumulator.some((item) => item.food_name.toLowerCase() === entry.food_name.toLowerCase())) {
        return accumulator;
      }

      accumulator.push(entry);
      return accumulator;
    }, []);

    return uniqueEntries.slice(0, limit);
  },
  async getVisibleFoods(limit = 40) {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("foods")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(error.message);
    }

    return ((data ?? []) as Record<string, unknown>[]).map((row) => mapSharedFoodRow(row));
  },
  async searchFoods(query, limit = 8) {
    const normalizedQuery = query.trim().replace(/[,%]/g, "");

    if (normalizedQuery.length < 2) {
      return [];
    }

    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("foods")
      .select("*")
      .eq("status", "approved")
      .ilike("name", `%${normalizedQuery}%`)
      .order("name", { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(error.message);
    }

    return ((data ?? []) as Record<string, unknown>[]).map((row) => mapSharedFoodRow(row));
  },
  async getPendingFoodsForAdmin() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("foods")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return ((data ?? []) as Record<string, unknown>[]).map((row) => mapSharedFoodRow(row));
  },
  async getBodyLogs() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from("body_logs").select("*").order("date", { ascending: true });
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as BodyLog[];
  },
  async getCardioLogs() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from("cardio_logs").select("*").order("date", { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as CardioLog[];
  },
  async getTrainingLogs() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from("training_logs").select("*").order("date", { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as TrainingLog[];
  },
  async getProgressPhotos() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from("progress_photos").select("*").order("created_at", { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as ProgressPhoto[];
  },
  async getDailyCheckins() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from("daily_checkins").select("*").order("date", { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return (data ?? []) as DailyCheckin[];
  },
  async getWeeklyReports() {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.from(WEEKLY_REPORTS_TABLE).select("*").order("week_start", { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return ((data ?? []) as Record<string, unknown>[]).map((row) => mapWeeklyReportRow(row));
  },
  async saveDailyCheckin(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const payload = {
      user_id: userId,
      date: input.date,
      morning_weight_kg: input.morning_weight_kg ?? null,
      mood: input.mood ?? null,
      steps: input.steps ?? 0,
      sleep_hours: input.sleep_hours ?? null,
      energy_score: input.energy_score ?? null,
      hunger_score: input.hunger_score ?? null,
      adherence_score: input.adherence_score ?? null,
      notes: input.notes ?? null
    };

    const { data, error } = await supabase
      .from("daily_checkins")
      .upsert(payload, { onConflict: "user_id,date" })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not save daily check-in");
    }

    if (typeof payload.morning_weight_kg === "number") {
      await supabase.from("body_logs").upsert(
        {
          user_id: userId,
          date: payload.date,
          body_weight_kg: payload.morning_weight_kg,
          notes: "Created from daily check-in."
        },
        { onConflict: "user_id,date" }
      );
    }

    return data as DailyCheckin;
  },
  async saveFoodEntry(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("food_entries")
      .insert({
        user_id: userId,
        source_food_id: input.source_food_id ?? null,
        food_name: input.food_name,
        serving_size: input.serving_size,
        calories: input.calories,
        protein_g: input.protein_g,
        carbs_g: input.carbs_g,
        fat_g: input.fat_g,
        meal_type: input.meal_type,
        date: input.date,
        logged_at: new Date().toISOString()
      })
      .select()
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not save food entry");
    }
    return data as FoodEntry;
  },
  async saveFoodEntryFromFood(input) {
    const { supabase, user } = await getAuthenticatedSupabaseContext();
    const { data: foodRow, error: foodError } = await supabase
      .from("foods")
      .select("*")
      .eq("id", input.foodId)
      .single();

    if (foodError || !foodRow) {
      throw new Error(foodError?.message ?? "Food not found.");
    }

    const food = mapSharedFoodRow(foodRow as Record<string, unknown>);
    const entry = buildFoodEntryFromSharedFood(food, {
      grams: input.grams,
      mealType: input.mealType,
      date: input.date,
      userId: user.id
    });

    const { data, error } = await supabase
      .from("food_entries")
      .insert({
        user_id: user.id,
        source_food_id: entry.source_food_id,
        food_name: entry.food_name,
        serving_size: entry.serving_size,
        calories: entry.calories,
        protein_g: entry.protein_g,
        carbs_g: entry.carbs_g,
        fat_g: entry.fat_g,
        meal_type: entry.meal_type,
        date: entry.date,
        logged_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not add food from database.");
    }

    return data as FoodEntry;
  },
  async updateFoodEntry(input) {
    const supabase = createSupabaseServerClient();
    const { id, ...rest } = input;
    const { data, error } = await supabase.from("food_entries").update(rest).eq("id", id).select().single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not update food entry");
    }
    return data as FoodEntry;
  },
  async deleteFoodEntry(id) {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.from("food_entries").delete().eq("id", id);
    if (error) {
      throw new Error(error.message);
    }
  },
  async duplicateMealEntries(date, mealType, destinationDate) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data: sourceEntries, error: sourceError } = await supabase
      .from("food_entries")
      .select("*")
      .eq("date", date)
      .eq("meal_type", mealType);

    if (sourceError) {
      throw new Error(sourceError.message);
    }

    const duplicates = ((sourceEntries ?? []) as FoodEntry[]).map((entry) => ({
      user_id: userId,
      source_food_id: entry.source_food_id ?? null,
      food_name: entry.food_name,
      serving_size: entry.serving_size,
      calories: entry.calories,
      protein_g: entry.protein_g,
      carbs_g: entry.carbs_g,
      fat_g: entry.fat_g,
      meal_type: entry.meal_type,
      date: destinationDate,
      logged_at: new Date().toISOString()
    }));

    if (!duplicates.length) {
      return [];
    }

    const { data, error } = await supabase.from("food_entries").insert(duplicates).select();
    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as FoodEntry[];
  },
  async submitFood(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("foods")
      .insert({
        name: input.name,
        brand: normalizeBrand(input.brand),
        serving_size_g: input.serving_size_g,
        calories: input.calories,
        protein_g: input.protein_g,
        carbs_g: input.carbs_g,
        fat_g: input.fat_g,
        submitted_by: userId,
        status: "pending"
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not submit food.");
    }

    return mapSharedFoodRow(data as Record<string, unknown>);
  },
  async reviewFood(input) {
    const supabase = createSupabaseServerClient();
    const reviewerId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("foods")
      .update({
        name: input.name,
        brand: normalizeBrand(input.brand),
        serving_size_g: input.serving_size_g,
        calories: input.calories,
        protein_g: input.protein_g,
        carbs_g: input.carbs_g,
        fat_g: input.fat_g,
        status: input.status,
        verified_by: reviewerId,
        verified_at: new Date().toISOString()
      })
      .eq("id", input.id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not review food.");
    }

    return mapSharedFoodRow(data as Record<string, unknown>);
  },
  async saveBodyLog(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("body_logs")
      .insert({ user_id: userId, ...input })
      .select()
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not save body log");
    }
    return data as BodyLog;
  },
  async saveTrainingLog(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("training_logs")
      .insert({ user_id: userId, ...input })
      .select()
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not save training log");
    }
    return data as TrainingLog;
  },
  async saveCardioLog(input) {
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from("cardio_logs")
      .insert({ user_id: userId, ...input })
      .select()
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not save cardio log");
    }
    return data as CardioLog;
  },
  async saveProfile(input) {
    const supabase = createSupabaseServerClient();
    const existingProfile = await ensureSupabaseProfile();
    const { data, error } = await supabase
      .from("profiles")
      .upsert({ id: existingProfile.user_id, role: existingProfile.role, ...input })
      .select()
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "Could not save profile");
    }
    return mapProfileRow(data as Record<string, unknown>);
  },
  async createWeeklyReport() {
    const profile = await this.getProfile();
    const foodEntries = await this.getAllFoodEntries();
    const bodyLogs = await this.getBodyLogs();
    const analysis = await generateWeeklyAnalysis({ profile, foodEntries, bodyLogs });
    const supabase = createSupabaseServerClient();
    const userId = await getSupabaseUserId();
    const { data, error } = await supabase
      .from(WEEKLY_REPORTS_TABLE)
      .upsert(
        {
          user_id: userId,
          week_start: startOfWeekIso(),
          estimated_body_fat_range: analysis.estimatedBodyFatRange,
          cut_or_bulk_recommendation: analysis.cutOrBulkRecommendation,
          calorie_adjustment: analysis.calorieAdjustment,
          protein_recommendation: analysis.proteinRecommendation,
          training_notes: analysis.trainingNotes,
          cardio_notes: analysis.cardioNotes,
          risk_warnings: analysis.riskWarnings,
          next_7_day_plan: analysis.next7DayPlan
        },
        { onConflict: "user_id,week_start" }
      )
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Could not create weekly report");
    }

    return mapWeeklyReportRow(data as Record<string, unknown>);
  }
};

export function getAppRepository(): AppRepository {
  return isSupabaseEnabled ? supabaseRepository : demoRepository;
}
