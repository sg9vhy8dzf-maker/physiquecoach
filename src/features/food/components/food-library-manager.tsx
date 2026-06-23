"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CustomFoodForm } from "@/features/food/components/custom-food-form";
import { CustomFood } from "@/lib/types/domain";
import { formatNumber } from "@/lib/utils";

export function FoodLibraryManager() {
  const { customFoods, deleteCustomFood, saveCustomFood, updateCustomFood } = useDemoData();
  const [editingFood, setEditingFood] = useState<CustomFood | null>(null);

  return (
    <div className="space-y-5">
      <CustomFoodForm
        title={editingFood ? `Edit ${editingFood.name}` : "Add custom food"}
        submitLabel={editingFood ? "Update custom food" : "Save custom food"}
        defaultValues={
          editingFood
            ? {
                name: editingFood.name,
                brand: editingFood.brand ?? "",
                serving_size_g: editingFood.serving_size_g,
                calories: editingFood.calories,
                protein_g: editingFood.protein_g,
                carbs_g: editingFood.carbs_g,
                fat_g: editingFood.fat_g
              }
            : undefined
        }
        onCancel={editingFood ? () => setEditingFood(null) : undefined}
        onSubmitAction={async (values) => {
          if (editingFood) {
            await updateCustomFood(editingFood.id, values);
            setEditingFood(null);
            return;
          }

          await saveCustomFood(values);
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle>Saved custom foods</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {customFoods.length ? (
            customFoods.map((food) => (
              <div key={food.id} className="rounded-2xl border border-white/60 bg-white/70 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">{food.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {food.brand ? `${food.brand} • ` : ""}
                      {formatNumber(food.serving_size_g, 1)} g serving
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {formatNumber(food.calories)} kcal • P {formatNumber(food.protein_g, 1)} • C{" "}
                      {formatNumber(food.carbs_g, 1)} • F {formatNumber(food.fat_g, 1)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${food.name}`}
                      onClick={() => setEditingFood(food)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${food.name}`}
                      onClick={() => void deleteCustomFood(food.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No custom foods saved yet. Add your repeat meals here so Add Food can reuse them later.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
