import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/layout/page-heading";
import { FoodLogManager } from "@/features/food/components/food-log-manager";
import { getAppRepository } from "@/lib/services/repository";
import { toDateInputValue } from "@/lib/utils";

export default async function FoodPage() {
  const repository = getAppRepository();
  const currentDate = toDateInputValue();
  const entries = await repository.getFoodEntries(currentDate);
  const recentFoods = await repository.getRecentFoods();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Food Log"
        title="Today’s meals"
        description="Manual quick add for v1. Each meal is tracked with calories and macros so pacing stays visible."
        action={
          <Button asChild size="sm">
            <Link href="/food/add">Add food</Link>
          </Button>
        }
      />
      <FoodLogManager entries={entries} recentFoods={recentFoods} currentDate={currentDate} />
    </div>
  );
}
