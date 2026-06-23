import { FoodEntry, MealType } from "@/lib/types/domain";
import { formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const mealLabels: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks"
};

export function MealGroupCard({ mealType, entries }: { mealType: MealType; entries: FoodEntry[] }) {
  const calories = entries.reduce((sum, entry) => sum + entry.calories, 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{mealLabels[mealType]}</CardTitle>
        <span className="text-sm font-medium text-muted-foreground">{formatNumber(calories)} kcal</span>
      </CardHeader>
      <CardContent className="space-y-3">
        {entries.length ? (
          entries.map((entry) => (
            <div key={entry.id} className="rounded-2xl border border-white/60 bg-white/70 p-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium">{entry.food_name}</p>
                  <p className="text-sm text-muted-foreground">{entry.serving_size}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{entry.calories} kcal</p>
                  <p className="text-muted-foreground">
                    P {entry.protein_g} / C {entry.carbs_g} / F {entry.fat_g}
                  </p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No entries yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
