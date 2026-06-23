import { PageHeading } from "@/components/layout/page-heading";
import { FoodEntryForm } from "@/features/food/components/food-entry-form";
import { saveFoodEntryAction, searchFoodsAction } from "@/app/(app)/actions";
import { getAppRepository } from "@/lib/services/repository";

export default async function AddFoodPage() {
  const recentFoods = await getAppRepository().getRecentFoods();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Quick Add"
        title="Add food entry"
        description="Manual entry keeps v1 fast and cost-efficient while still supporting accurate macro tracking."
      />
      <FoodEntryForm
        onSubmitAction={saveFoodEntryAction}
        recentFoods={recentFoods}
        searchFoodsAction={searchFoodsAction}
      />
    </div>
  );
}
