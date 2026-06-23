"use server";

import { revalidatePath } from "next/cache";

import type { DailyCheckinFormValues } from "@/lib/schemas/forms";
import type { ActionResult } from "@/lib/types/actions";

function handleActionError(error: unknown, fallbackMessage: string) {
  return {
    success: false,
    message: error instanceof Error ? error.message : fallbackMessage
  } satisfies ActionResult;
}

export async function saveDailyCheckinAction(values: DailyCheckinFormValues): Promise<ActionResult> {
  try {
    const { getAppRepository } = await import("@/lib/services/repository");
    await getAppRepository().saveDailyCheckin(values);
    revalidatePath("/dashboard");
    revalidatePath("/progress");
    revalidatePath("/reports");
    return { success: true, message: "Daily check-in saved." };
  } catch (error) {
    return handleActionError(error, "Could not save daily check-in.");
  }
}
