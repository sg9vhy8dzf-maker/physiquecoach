import { revalidatePath } from "next/cache";

import { PageHeading } from "@/components/layout/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getAppRepository } from "@/lib/services/repository";

function numberFromFormData(formData: FormData, key: string) {
  const value = Number(formData.get(key));
  if (!Number.isFinite(value)) {
    throw new Error(`${key} must be a valid number.`);
  }
  return value;
}

async function submitSharedFoodAction(formData: FormData) {
  "use server";

  await getAppRepository().submitFood({
    name: String(formData.get("name") ?? "").trim(),
    brand: String(formData.get("brand") ?? "").trim() || null,
    serving_size_g: numberFromFormData(formData, "serving_size_g"),
    calories: numberFromFormData(formData, "calories"),
    protein_g: numberFromFormData(formData, "protein_g"),
    carbs_g: numberFromFormData(formData, "carbs_g"),
    fat_g: numberFromFormData(formData, "fat_g")
  });

  revalidatePath("/food-library");
}

async function reviewSharedFoodAction(formData: FormData) {
  "use server";

  const status = String(formData.get("status"));

  if (status !== "approved" && status !== "rejected") {
    throw new Error("Invalid review status.");
  }

  await getAppRepository().reviewFood({
    id: String(formData.get("id") ?? ""),
    name: String(formData.get("name") ?? "").trim(),
    brand: String(formData.get("brand") ?? "").trim() || null,
    serving_size_g: numberFromFormData(formData, "serving_size_g"),
    calories: numberFromFormData(formData, "calories"),
    protein_g: numberFromFormData(formData, "protein_g"),
    carbs_g: numberFromFormData(formData, "carbs_g"),
    fat_g: numberFromFormData(formData, "fat_g"),
    status
  });

  revalidatePath("/food-library");
}

export default async function FoodLibraryPage() {
  const repository = getAppRepository();
  const profile = await repository.getProfile();
  const approvedFoods = await repository.getVisibleFoods();
  const pendingFoods = profile.role === "admin" ? await repository.getPendingFoodsForAdmin() : [];

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Food Library"
        title="Shared food database"
        description="Submit foods to the shared database. New submissions stay pending until an admin approves them."
      />

      <Card>
        <CardHeader>
          <CardTitle>Submit food for review</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={submitSharedFoodAction} className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">
              Name
              <Input name="name" placeholder="Ei" required />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Brand
              <Input name="brand" placeholder="Optional" />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Serving size in grams
              <Input name="serving_size_g" type="number" min="1" step="0.1" placeholder="50" required />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Calories
              <Input name="calories" type="number" min="0" step="0.1" placeholder="70" required />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Protein
              <Input name="protein_g" type="number" min="0" step="0.1" placeholder="6" required />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Carbs
              <Input name="carbs_g" type="number" min="0" step="0.1" placeholder="0" required />
            </label>

            <label className="space-y-1 text-sm font-medium">
              Fat
              <Input name="fat_g" type="number" min="0" step="0.1" placeholder="5" required />
            </label>

            <div className="flex items-end">
              <Button type="submit" className="w-full">
                Submit for approval
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {profile.role === "admin" ? (
        <Card>
          <CardHeader>
            <CardTitle>Pending admin review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingFoods.length ? (
              pendingFoods.map((food) => (
                <div key={food.id} className="rounded-2xl border border-border p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-semibold">{food.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {food.brand ? `${food.brand} · ` : ""}
                        {food.serving_size_g}g · {food.calories} kcal · P {food.protein_g}g · C {food.carbs_g}g · F{" "}
                        {food.fat_g}g
                      </p>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                        {food.status}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <form action={reviewSharedFoodAction}>
                        <input type="hidden" name="id" value={food.id} />
                        <input type="hidden" name="name" value={food.name} />
                        <input type="hidden" name="brand" value={food.brand ?? ""} />
                        <input type="hidden" name="serving_size_g" value={food.serving_size_g} />
                        <input type="hidden" name="calories" value={food.calories} />
                        <input type="hidden" name="protein_g" value={food.protein_g} />
                        <input type="hidden" name="carbs_g" value={food.carbs_g} />
                        <input type="hidden" name="fat_g" value={food.fat_g} />
                        <input type="hidden" name="status" value="approved" />
                        <Button type="submit">Approve</Button>
                      </form>

                      <form action={reviewSharedFoodAction}>
                        <input type="hidden" name="id" value={food.id} />
                        <input type="hidden" name="name" value={food.name} />
                        <input type="hidden" name="brand" value={food.brand ?? ""} />
                        <input type="hidden" name="serving_size_g" value={food.serving_size_g} />
                        <input type="hidden" name="calories" value={food.calories} />
                        <input type="hidden" name="protein_g" value={food.protein_g} />
                        <input type="hidden" name="carbs_g" value={food.carbs_g} />
                        <input type="hidden" name="fat_g" value={food.fat_g} />
                        <input type="hidden" name="status" value="rejected" />
                        <Button type="submit" variant="outline">
                          Reject
                        </Button>
                      </form>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No pending foods to review.</p>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Visible foods</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {approvedFoods.length ? (
            approvedFoods.map((food) => (
              <div key={food.id} className="rounded-2xl border border-border p-4">
                <p className="font-semibold">{food.name}</p>
                <p className="text-sm text-muted-foreground">
                  {food.brand ? `${food.brand} · ` : ""}
                  {food.serving_size_g}g · {food.calories} kcal · P {food.protein_g}g · C {food.carbs_g}g · F{" "}
                  {food.fat_g}g
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">{food.status}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No approved foods yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
