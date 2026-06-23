"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus, Pencil, Trash2 } from "lucide-react";

import {
  deleteFoodEntryAction,
  duplicateMealEntriesAction,
  saveFoodEntryAction,
  updateFoodEntryAction
} from "@/app/(app)/actions";
import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { FoodEntryForm } from "@/features/food/components/food-entry-form";
import { isSupabaseEnabled } from "@/lib/env";
import { FoodEntry, MealType } from "@/lib/types/domain";
import { formatNumber } from "@/lib/utils";

const mealOrder: MealType[] = ["breakfast", "lunch", "dinner", "snacks"];

const mealLabels: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks"
};

export function FoodLogManager({
  entries,
  recentFoods,
  currentDate
}: {
  entries: FoodEntry[];
  recentFoods: FoodEntry[];
  currentDate: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [editingEntry, setEditingEntry] = useState<FoodEntry | null>(null);
  const [pendingMealType, startTransition] = useTransition();
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeEntries = isDemoMode
    ? demoData.foodEntries.filter((entry) => entry.date === currentDate)
    : entries;
  const activeRecentFoods = isDemoMode ? demoData.recentFoods : recentFoods;

  const groupedEntries = useMemo(
    () =>
      mealOrder.map((mealType) => ({
        mealType,
        entries: activeEntries.filter((entry) => entry.meal_type === mealType)
      })),
    [activeEntries]
  );

  async function quickAddRecent(entry: FoodEntry) {
    let successMessage = "Food entry saved.";

    if (isDemoMode) {
      await demoData.saveFoodEntry({
        food_name: entry.food_name,
        serving_size: entry.serving_size,
        calories: entry.calories,
        protein_g: entry.protein_g,
        carbs_g: entry.carbs_g,
        fat_g: entry.fat_g,
        meal_type: entry.meal_type,
        date: currentDate
      });
    } else {
      const result = await saveFoodEntryAction({
        food_name: entry.food_name,
        serving_size: entry.serving_size,
        calories: entry.calories,
        protein_g: entry.protein_g,
        carbs_g: entry.carbs_g,
        fat_g: entry.fat_g,
        meal_type: entry.meal_type,
        date: currentDate
      });

      if (!result.success) {
        toast({ title: "Quick add failed", description: result.message, variant: "error" });
        return;
      }

      successMessage = result.message;
    }

    toast({ title: "Recent food added", description: successMessage, variant: "success" });
    if (!isDemoMode) {
      router.refresh();
    }
  }

  async function deleteEntry(id: string) {
    if (!window.confirm("Delete this food entry?")) {
      return;
    }

    if (isDemoMode) {
      await demoData.deleteFoodEntry(id);
    } else {
      const result = await deleteFoodEntryAction(id);
      if (!result.success) {
        toast({ title: "Delete failed", description: result.message, variant: "error" });
        return;
      }
    }

    toast({ title: "Food entry deleted", description: "Food entry deleted.", variant: "success" });
    if (!isDemoMode) {
      router.refresh();
    }
  }

  async function duplicateMeal(mealType: MealType) {
    startTransition(() => {
      void (async () => {
        if (isDemoMode) {
          const duplicated = await demoData.duplicateMealEntries({
            date: currentDate,
            mealType,
            destinationDate: currentDate
          });

          toast({
            title: "Meal duplicated",
            description: duplicated.length
              ? `Duplicated ${duplicated.length} item${duplicated.length === 1 ? "" : "s"}.`
              : "No meal entries were available to duplicate.",
            variant: "success"
          });
          return;
        }

        const result = await duplicateMealEntriesAction({
          date: currentDate,
          mealType,
          destinationDate: currentDate
        });

        if (!result.success) {
          toast({ title: "Meal duplication failed", description: result.message, variant: "error" });
          return;
        }

        toast({ title: "Meal duplicated", description: result.message, variant: "success" });
        router.refresh();
      })();
    });
  }

  return (
    <div className="space-y-5">
      {editingEntry ? (
        <FoodEntryForm
          title={`Edit ${editingEntry.food_name}`}
          submitLabel="Update food entry"
          defaultValues={{
            food_name: editingEntry.food_name,
            serving_size: editingEntry.serving_size,
            calories: editingEntry.calories,
            protein_g: editingEntry.protein_g,
            carbs_g: editingEntry.carbs_g,
            fat_g: editingEntry.fat_g,
            meal_type: editingEntry.meal_type,
            date: editingEntry.date
          }}
          onCancel={() => setEditingEntry(null)}
          onSubmitAction={async (values) => {
            if (isDemoMode) {
              await demoData.updateFoodEntry({ id: editingEntry.id, ...values });
              setEditingEntry(null);
              return { success: true, message: "Food entry updated." };
            }

            const result = await updateFoodEntryAction({ id: editingEntry.id, ...values });
            if (result.success) {
              setEditingEntry(null);
            }
            return result;
          }}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Recent foods</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {activeRecentFoods.length ? (
            activeRecentFoods.map((entry) => (
              <Button
                key={entry.id}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => quickAddRecent(entry)}
              >
                {entry.food_name}
              </Button>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No recent foods yet. Saved items will appear here for one-tap quick add.
            </p>
          )}
        </CardContent>
      </Card>

      {groupedEntries.map(({ mealType, entries: mealEntries }) => (
        <Card key={mealType}>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>{mealLabels[mealType]}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {formatNumber(mealEntries.reduce((sum, entry) => sum + entry.calories, 0))} kcal
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={pendingMealType}
              onClick={() => duplicateMeal(mealType)}
            >
              <CopyPlus className="mr-2 h-4 w-4" />
              Duplicate meal
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {mealEntries.length ? (
              mealEntries.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-white/60 bg-white/70 p-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">{entry.food_name}</p>
                      <p className="text-sm text-muted-foreground">{entry.serving_size}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        P {entry.protein_g} / C {entry.carbs_g} / F {entry.fat_g}
                      </p>
                    </div>
                    <div className="space-y-2 text-right">
                      <p className="text-sm font-semibold">{entry.calories} kcal</p>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${entry.food_name}`}
                          onClick={() => setEditingEntry(entry)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${entry.food_name}`}
                          onClick={() => deleteEntry(entry.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No entries yet.</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
