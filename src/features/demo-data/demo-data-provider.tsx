"use client";

import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import { generateWeeklyAnalysis } from "@/lib/ai/mock-weekly-analysis";
import {
  BodyLogFormValues,
  CardioLogFormValues,
  CustomFoodFormValues,
  DailyCheckinFormValues,
  FoodEntryFormValues,
  ProfileFormValues,
  TrainingLogFormValues
} from "@/lib/schemas/forms";
import { isSupabaseEnabled } from "@/lib/env";
import {
  allMockFoodEntries,
  mockBodyLogs,
  mockCardioLogs,
  mockDailyCheckins,
  mockProfile,
  mockProgressPhotos,
  mockTrainingLogs,
  mockWeeklyReports
} from "@/lib/mocks/mock-data";
import {
  BodyLog,
  CardioLog,
  CustomFood,
  DailyCheckin,
  FoodEntry,
  MealType,
  ProgressPhoto,
  TrainingLog,
  UserProfile,
  WeeklyAiReport
} from "@/lib/types/domain";
import { generateId, startOfWeekIso } from "@/lib/utils";

const STORAGE_KEY = "ai-cut-coach.demo-data";

interface DemoPersistedState {
  profile: UserProfile;
  foodEntries: FoodEntry[];
  bodyLogs: BodyLog[];
  dailyCheckins: DailyCheckin[];
  trainingLogs: TrainingLog[];
  cardioLogs: CardioLog[];
  customFoods: CustomFood[];
}

interface DemoDataContextValue extends DemoPersistedState {
  hydrated: boolean;
  progressPhotos: ProgressPhoto[];
  weeklyReports: WeeklyAiReport[];
  recentFoods: FoodEntry[];
  saveProfile: (
    input: ProfileFormValues & {
      target_calories: number;
      target_protein_g: number;
      target_fat_g: number;
      target_carbs_g: number;
    }
  ) => Promise<UserProfile>;
  saveFoodEntry: (input: FoodEntryFormValues) => Promise<FoodEntry>;
  updateFoodEntry: (input: FoodEntryFormValues & { id: string }) => Promise<FoodEntry>;
  deleteFoodEntry: (id: string) => Promise<void>;
  duplicateMealEntries: (input: {
    date: string;
    mealType: MealType;
    destinationDate: string;
  }) => Promise<FoodEntry[]>;
  saveBodyLog: (input: BodyLogFormValues) => Promise<BodyLog>;
  saveDailyCheckin: (input: DailyCheckinFormValues) => Promise<DailyCheckin>;
  saveTrainingLog: (input: TrainingLogFormValues) => Promise<TrainingLog>;
  saveCardioLog: (input: CardioLogFormValues) => Promise<CardioLog>;
  saveCustomFood: (input: CustomFoodFormValues) => Promise<CustomFood>;
  updateCustomFood: (id: string, input: CustomFoodFormValues) => Promise<CustomFood>;
  deleteCustomFood: (id: string) => Promise<void>;
  resetDemoData: () => void;
  createWeeklyReport: () => Promise<WeeklyAiReport>;
}

const DemoDataContext = createContext<DemoDataContextValue | null>(null);

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function getDefaultDemoState(): DemoPersistedState {
  return {
    profile: clone(mockProfile),
    foodEntries: clone(allMockFoodEntries),
    bodyLogs: clone(mockBodyLogs),
    dailyCheckins: clone(mockDailyCheckins),
    trainingLogs: clone(mockTrainingLogs),
    cardioLogs: clone(mockCardioLogs),
    customFoods: []
  };
}

function getDefaultWeeklyReports() {
  return clone(mockWeeklyReports);
}

function getDefaultProgressPhotos() {
  return clone(mockProgressPhotos);
}

function loadStoredState(): DemoPersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<DemoPersistedState>;
    const defaults = getDefaultDemoState();

    return {
      profile: parsed.profile ?? defaults.profile,
      foodEntries: parsed.foodEntries ?? defaults.foodEntries,
      bodyLogs: parsed.bodyLogs ?? defaults.bodyLogs,
      dailyCheckins: parsed.dailyCheckins ?? defaults.dailyCheckins,
      trainingLogs: parsed.trainingLogs ?? defaults.trainingLogs,
      cardioLogs: parsed.cardioLogs ?? defaults.cardioLogs,
      customFoods: parsed.customFoods ?? defaults.customFoods
    };
  } catch {
    return null;
  }
}

function getRecentFoodsFromEntries(entries: FoodEntry[], limit = 6) {
  return entries.reduce<FoodEntry[]>((accumulator, entry) => {
    if (accumulator.some((item) => item.food_name.toLowerCase() === entry.food_name.toLowerCase())) {
      return accumulator;
    }

    accumulator.push(entry);
    return accumulator;
  }, []).slice(0, limit);
}

export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoPersistedState>(getDefaultDemoState);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyAiReport[]>(getDefaultWeeklyReports);
  const [progressPhotos] = useState<ProgressPhoto[]>(getDefaultProgressPhotos);
  const [hydrated, setHydrated] = useState(false);

  const persistState = useCallback((nextState: DemoPersistedState) => {
    if (isSupabaseEnabled || !hydrated) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  }, [hydrated]);

  const setPersistedState = useCallback((updater: (current: DemoPersistedState) => DemoPersistedState) => {
    setState((current) => {
      const nextState = updater(current);
      persistState(nextState);
      return nextState;
    });
  }, [persistState]);

  useEffect(() => {
    if (isSupabaseEnabled) {
      setHydrated(true);
      return;
    }

    const stored = loadStoredState();
    if (stored) {
      setState(stored);
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || isSupabaseEnabled) {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [hydrated, state]);

  const saveProfile = useCallback(
    async (
      input: ProfileFormValues & {
        target_calories: number;
        target_protein_g: number;
        target_fat_g: number;
        target_carbs_g: number;
      }
    ) => {
      const updatedProfile: UserProfile = {
        ...state.profile,
        ...input,
        updated_at: new Date().toISOString()
      };

      setPersistedState((current) => ({
        ...current,
        profile: updatedProfile
      }));

      return updatedProfile;
    },
    [setPersistedState, state.profile]
  );

  const saveFoodEntry = useCallback(async (input: FoodEntryFormValues) => {
    const entry: FoodEntry = {
      id: generateId("food"),
      user_id: "demo-user",
      logged_at: `${input.date}T18:00:00.000Z`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      source_food_id: null,
      ...input
    };

    setPersistedState((current) => ({
      ...current,
      foodEntries: [entry, ...current.foodEntries]
    }));

    return entry;
  }, []);

  const updateFoodEntry = useCallback(async (input: FoodEntryFormValues & { id: string }) => {
    const existing = state.foodEntries.find((entry) => entry.id === input.id);
    if (!existing) {
      throw new Error("Food entry not found.");
    }

    const updated: FoodEntry = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString()
    };

    setPersistedState((current) => ({
      ...current,
      foodEntries: current.foodEntries.map((entry) => (entry.id === input.id ? updated : entry))
    }));

    return updated;
  }, [state.foodEntries]);

  const deleteFoodEntry = useCallback(async (id: string) => {
    setPersistedState((current) => ({
      ...current,
      foodEntries: current.foodEntries.filter((entry) => entry.id !== id)
    }));
  }, [setPersistedState]);

  const duplicateMealEntries = useCallback(
    async (input: { date: string; mealType: MealType; destinationDate: string }) => {
      const sourceEntries = state.foodEntries.filter(
        (entry) => entry.date === input.date && entry.meal_type === input.mealType
      );

      const duplicates = sourceEntries.map((entry) => ({
        ...entry,
        id: generateId("food"),
        date: input.destinationDate,
        logged_at: `${input.destinationDate}T18:00:00.000Z`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      setPersistedState((current) => ({
        ...current,
        foodEntries: [...duplicates, ...current.foodEntries]
      }));

      return duplicates;
    },
    [setPersistedState, state.foodEntries]
  );

  const saveBodyLog = useCallback(async (input: BodyLogFormValues) => {
    const entry: BodyLog = {
      id: generateId("body"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      date: input.date,
      body_weight_kg: input.body_weight_kg,
      waist_cm: input.waist_cm ?? null,
      notes: input.notes ?? null
    };

    setPersistedState((current) => ({
      ...current,
      bodyLogs: [...current.bodyLogs, entry].sort((a, b) => a.date.localeCompare(b.date)),
      profile: {
        ...current.profile,
        current_weight_kg: input.body_weight_kg,
        updated_at: new Date().toISOString()
      }
    }));

    return entry;
  }, [setPersistedState]);

  const saveDailyCheckin = useCallback(async (input: DailyCheckinFormValues) => {
    const existing = state.dailyCheckins.find((checkin) => checkin.date === input.date);
    const record: DailyCheckin = {
      id: existing?.id ?? generateId("checkin"),
      user_id: "demo-user",
      date: input.date,
      morning_weight_kg: input.morning_weight_kg ?? null,
      mood: input.mood ?? null,
      steps: existing?.steps ?? 0,
      sleep_hours: existing?.sleep_hours ?? null,
      energy_score: input.energy_score ?? null,
      hunger_score: input.hunger_score ?? null,
      adherence_score: existing?.adherence_score ?? null,
      notes: input.notes ?? null,
      created_at: existing?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setPersistedState((current) => {
      let nextBodyLogs = current.bodyLogs;
      let nextProfile = current.profile;

      if (typeof record.morning_weight_kg === "number") {
        nextProfile = {
          ...current.profile,
          current_weight_kg: record.morning_weight_kg,
          updated_at: new Date().toISOString()
        };

        const bodyLog = current.bodyLogs.find((log) => log.date === record.date);
        if (bodyLog) {
          nextBodyLogs = current.bodyLogs.map((log) =>
            log.date === record.date
              ? { ...log, body_weight_kg: record.morning_weight_kg!, updated_at: new Date().toISOString() }
              : log
          );
        } else {
          nextBodyLogs = [
            ...current.bodyLogs,
            {
              id: generateId("body"),
              user_id: "demo-user",
              date: record.date,
              body_weight_kg: record.morning_weight_kg,
              waist_cm: null,
              notes: "Created from daily check-in.",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ].sort((a, b) => a.date.localeCompare(b.date));
        }
      }

      return {
        ...current,
        dailyCheckins: [record, ...current.dailyCheckins.filter((checkin) => checkin.date !== input.date)].sort(
          (a, b) => a.date.localeCompare(b.date)
        ),
        bodyLogs: nextBodyLogs,
        profile: nextProfile
      };
    });

    return record;
  }, [setPersistedState, state.dailyCheckins]);

  const saveTrainingLog = useCallback(async (input: TrainingLogFormValues) => {
    const entry: TrainingLog = {
      id: generateId("training"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      date: input.date,
      training_session: input.training_session,
      exercises: input.exercises,
      notes: input.notes ?? null
    };

    setPersistedState((current) => ({
      ...current,
      trainingLogs: [entry, ...current.trainingLogs]
    }));

    return entry;
  }, [setPersistedState]);

  const saveCardioLog = useCallback(async (input: CardioLogFormValues) => {
    const entry: CardioLog = {
      id: generateId("cardio"),
      user_id: "demo-user",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      date: input.date,
      activity: input.activity,
      duration_min: input.duration_min,
      distance_km: input.distance_km ?? null,
      calories_burned: input.calories_burned ?? null,
      notes: input.notes ?? null
    };

    setPersistedState((current) => ({
      ...current,
      cardioLogs: [entry, ...current.cardioLogs]
    }));

    return entry;
  }, [setPersistedState]);

  const saveCustomFood = useCallback(async (input: CustomFoodFormValues) => {
    const food: CustomFood = {
      id: generateId("custom_food"),
      name: input.name,
      brand: input.brand.trim() ? input.brand.trim() : null,
      serving_size_g: input.serving_size_g,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setPersistedState((current) => ({
      ...current,
      customFoods: [food, ...current.customFoods]
    }));

    return food;
  }, [setPersistedState]);

  const updateCustomFood = useCallback(async (id: string, input: CustomFoodFormValues) => {
    const existing = state.customFoods.find((food) => food.id === id);
    if (!existing) {
      throw new Error("Custom food not found.");
    }

    const updated: CustomFood = {
      ...existing,
      name: input.name,
      brand: input.brand.trim() ? input.brand.trim() : null,
      serving_size_g: input.serving_size_g,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      updated_at: new Date().toISOString()
    };

    setPersistedState((current) => ({
      ...current,
      customFoods: current.customFoods.map((food) => (food.id === id ? updated : food))
    }));

    return updated;
  }, [setPersistedState, state.customFoods]);

  const deleteCustomFood = useCallback(async (id: string) => {
    setPersistedState((current) => ({
      ...current,
      customFoods: current.customFoods.filter((food) => food.id !== id)
    }));
  }, [setPersistedState]);

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(getDefaultDemoState());
    setWeeklyReports(getDefaultWeeklyReports());
  }, []);

  const createWeeklyReport = useCallback(async () => {
    const analysis = await generateWeeklyAnalysis({
      profile: state.profile,
      foodEntries: state.foodEntries,
      bodyLogs: state.bodyLogs
    });
    const weekStart = startOfWeekIso();
    const existing = weeklyReports.find((report) => report.week_start === weekStart);

    const report: WeeklyAiReport = {
      id: existing?.id ?? generateId("weekly"),
      user_id: "demo-user",
      week_start: weekStart,
      created_at: existing?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...analysis
    };

    setWeeklyReports((current) => [report, ...current.filter((item) => item.week_start !== weekStart)]);
    return report;
  }, [state.bodyLogs, state.foodEntries, state.profile, weeklyReports]);

  const value = useMemo<DemoDataContextValue>(
    () => ({
      ...state,
      hydrated,
      progressPhotos,
      weeklyReports,
      recentFoods: getRecentFoodsFromEntries(state.foodEntries),
      saveProfile,
      saveFoodEntry,
      updateFoodEntry,
      deleteFoodEntry,
      duplicateMealEntries,
      saveBodyLog,
      saveDailyCheckin,
      saveTrainingLog,
      saveCardioLog,
      saveCustomFood,
      updateCustomFood,
      deleteCustomFood,
      resetDemoData,
      createWeeklyReport
    }),
    [
      createWeeklyReport,
      deleteCustomFood,
      deleteFoodEntry,
      duplicateMealEntries,
      hydrated,
      progressPhotos,
      resetDemoData,
      saveBodyLog,
      saveCardioLog,
      saveCustomFood,
      saveDailyCheckin,
      saveFoodEntry,
      saveProfile,
      saveTrainingLog,
      state,
      updateCustomFood,
      updateFoodEntry,
      weeklyReports
    ]
  );

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>;
}

export function useDemoData() {
  const context = useContext(DemoDataContext);

  if (!context) {
    throw new Error("useDemoData must be used within DemoDataProvider.");
  }

  return context;
}
