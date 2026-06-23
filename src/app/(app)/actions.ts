"use server";

import { revalidatePath } from "next/cache";

import {
  BodyLogFormValues,
  CardioLogFormValues,
  DailyCheckinFormValues,
  FoodEntryFormValues,
  ProfileFormValues,
  TrainingLogFormValues
} from "@/lib/schemas/forms";
import { getAppRepository } from "@/lib/services/repository";
import { ActionResult } from "@/lib/types/actions";
import { MealType, SharedFood } from "@/lib/types/domain";

function handleActionError(error: unknown, fallbackMessage: string) {
  return {
    success: false,
    message: error instanceof Error ? error.message : fallbackMessage
  } satisfies ActionResult;
}

export async function searchFoodsAction(query: string): Promise<SharedFood[]> {
  const normalizedQuery = query.trim();

  if (normalizedQuery.length < 2) {
    return [];
  }

  return getAppRepository().searchFoods(normalizedQuery, 8);
}

export async function saveFoodEntryAction(values: FoodEntryFormValues): Promise<ActionResult> {
  try {
    await getAppRepository().saveFoodEntry({
      ...values,
      source_food_id: null
    });
    revalidatePath("/dashboard");
    revalidatePath("/food");
    revalidatePath("/food/add");
    return { success: true, message: "Food entry saved." };
  } catch (error) {
    return handleActionError(error, "Could not save food entry.");
  }
}

export async function updateFoodEntryAction(
  values: FoodEntryFormValues & { id: string }
): Promise<ActionResult> {
  try {
    await getAppRepository().updateFoodEntry(values);
    revalidatePath("/dashboard");
    revalidatePath("/food");
    return { success: true, message: "Food entry updated." };
  } catch (error) {
    return handleActionError(error, "Could not update food entry.");
  }
}

export async function deleteFoodEntryAction(id: string): Promise<ActionResult> {
  try {
    await getAppRepository().deleteFoodEntry(id);
    revalidatePath("/dashboard");
    revalidatePath("/food");
    return { success: true, message: "Food entry deleted." };
  } catch (error) {
    return handleActionError(error, "Could not delete food entry.");
  }
}

export async function duplicateMealEntriesAction(input: {
  date: string;
  mealType: MealType;
  destinationDate: string;
}): Promise<ActionResult> {
  try {
    const duplicated = await getAppRepository().duplicateMealEntries(
      input.date,
      input.mealType,
      input.destinationDate
    );
    revalidatePath("/dashboard");
    revalidatePath("/food");
    return {
      success: true,
      message: duplicated.length
        ? `Duplicated ${duplicated.length} item${duplicated.length === 1 ? "" : "s"}.`
        : "No meal entries were available to duplicate."
    };
  } catch (error) {
    return handleActionError(error, "Could not duplicate meal.");
  }
}

export async function saveProfileAction(values: ProfileFormValues & {
  target_calories: number;
  target_protein_g: number;
  target_fat_g: number;
  target_carbs_g: number;
}): Promise<ActionResult> {
  try {
    await getAppRepository().saveProfile(values);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/reports");
    return { success: true, message: "Profile updated." };
  } catch (error) {
    return handleActionError(error, "Could not update profile.");
  }
}

export async function saveBodyLogAction(values: BodyLogFormValues): Promise<ActionResult> {
  try {
    await getAppRepository().saveBodyLog(values);
    revalidatePath("/progress");
    revalidatePath("/reports");
    return { success: true, message: "Body log saved." };
  } catch (error) {
    return handleActionError(error, "Could not save body log.");
  }
}

export async function saveDailyCheckinAction(values: DailyCheckinFormValues): Promise<ActionResult> {
  try {
    await getAppRepository().saveDailyCheckin(values);
    revalidatePath("/dashboard");
    revalidatePath("/progress");
    revalidatePath("/reports");
    return { success: true, message: "Daily check-in saved." };
  } catch (error) {
    return handleActionError(error, "Could not save daily check-in.");
  }
}

export async function saveTrainingLogAction(values: TrainingLogFormValues): Promise<ActionResult> {
  try {
    await getAppRepository().saveTrainingLog(values);
    revalidatePath("/training");
    return { success: true, message: "Training log saved." };
  } catch (error) {
    return handleActionError(error, "Could not save training log.");
  }
}

export async function saveCardioLogAction(values: CardioLogFormValues): Promise<ActionResult> {
  try {
    await getAppRepository().saveCardioLog(values);
    revalidatePath("/cardio");
    revalidatePath("/reports");
    return { success: true, message: "Cardio session saved." };
  } catch (error) {
    return handleActionError(error, "Could not save cardio session.");
  }
}

export async function runWeeklyCheckInAction(): Promise<ActionResult> {
  try {
    await getAppRepository().createWeeklyReport();
    revalidatePath("/weekly-check-in");
    return { success: true, message: "Weekly analysis refreshed." };
  } catch (error) {
    return handleActionError(error, "Could not run weekly check-in.");
  }
}
