"use client";

import { useState, useTransition } from "react";
import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, RotateCcw } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { foodEntrySchema, FoodEntryFormValues } from "@/lib/schemas/forms";
import { CustomFood, FoodEntry, MealType, SharedFood } from "@/lib/types/domain";
import { formatNumber, toDateInputValue } from "@/lib/utils";

export function FoodEntryForm({
  onSubmitAction,
  defaultValues,
  submitLabel = "Save food entry",
  title = "Quick add food",
  onCancel,
  recentFoods = [],
  searchFoodsAction
}: {
  onSubmitAction: (values: FoodEntryFormValues) => Promise<ActionResult>;
  defaultValues?: Partial<FoodEntryFormValues>;
  submitLabel?: string;
  title?: string;
  onCancel?: () => void;
  recentFoods?: FoodEntry[];
  searchFoodsAction?: (query: string) => Promise<SharedFood[]>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedCustomFoodId, setSelectedCustomFoodId] = useState("");
  const [savedFoodGrams, setSavedFoodGrams] = useState(100);
  const [savedFoodMealType, setSavedFoodMealType] = useState<MealType>(defaultValues?.meal_type ?? "breakfast");
  const [savedFoodDate, setSavedFoodDate] = useState(defaultValues?.date ?? toDateInputValue());
  const [searchedFoods, setSearchedFoods] = useState<SharedFood[]>([]);
  const [searchingFoods, setSearchingFoods] = useState(false);
  const [hideFoodSuggestions, setHideFoodSuggestions] = useState(false);
  const form = useForm<FoodEntryFormValues>({
    resolver: zodResolver(foodEntrySchema),
    defaultValues: {
      food_name: defaultValues?.food_name ?? "",
      serving_size: defaultValues?.serving_size ?? "",
      calories: defaultValues?.calories ?? 0,
      protein_g: defaultValues?.protein_g ?? 0,
      carbs_g: defaultValues?.carbs_g ?? 0,
      fat_g: defaultValues?.fat_g ?? 0,
      meal_type: defaultValues?.meal_type ?? "breakfast",
      date: defaultValues?.date ?? toDateInputValue()
    }
  });
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeRecentFoods = isDemoMode ? demoData.recentFoods : recentFoods;
  const activeCustomFoods = isDemoMode ? demoData.customFoods : [];

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    getValues
  } = form;

  useEffect(() => {
    reset({
      food_name: defaultValues?.food_name ?? "",
      serving_size: defaultValues?.serving_size ?? "",
      calories: defaultValues?.calories ?? 0,
      protein_g: defaultValues?.protein_g ?? 0,
      carbs_g: defaultValues?.carbs_g ?? 0,
      fat_g: defaultValues?.fat_g ?? 0,
      meal_type: defaultValues?.meal_type ?? "breakfast",
      date: defaultValues?.date ?? toDateInputValue()
    });
    setSavedFoodMealType(defaultValues?.meal_type ?? "breakfast");
    setSavedFoodDate(defaultValues?.date ?? toDateInputValue());
  }, [defaultValues, reset]);

  const selectedCustomFood = useMemo(
    () => activeCustomFoods.find((food) => food.id === selectedCustomFoodId) ?? null,
    [activeCustomFoods, selectedCustomFoodId]
  );

  const watchedFoodName = watch("food_name") ?? "";

  useEffect(() => {
    const query = watchedFoodName.trim();

    setHideFoodSuggestions(false);

    if (isDemoMode || !searchFoodsAction) {
      return;
    }

    if (query.length < 2) {
      setSearchedFoods([]);
      setSearchingFoods(false);
      return;
    }

    let cancelled = false;
    setSearchingFoods(true);

    const timeoutId = window.setTimeout(() => {
      void searchFoodsAction(query)
        .then((foods) => {
          if (!cancelled) {
            setSearchedFoods(foods);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSearchedFoods([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearchingFoods(false);
          }
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isDemoMode, searchFoodsAction, watchedFoodName]);

  const matchingLibraryFoods = useMemo(() => {
    const query = watchedFoodName.trim().toLowerCase();

    if (query.length < 2 || hideFoodSuggestions) {
      return [];
    }

    if (!isDemoMode) {
      return searchedFoods;
    }

    return activeCustomFoods
      .filter((food) => {
        const label = `${food.name} ${food.brand ?? ""}`.toLowerCase();
        return label.includes(query);
      })
      .slice(0, 8);
  }, [activeCustomFoods, isDemoMode, searchedFoods, watchedFoodName]);

  function fillFoodFromLibrary(food: CustomFood | SharedFood) {
    setHideFoodSuggestions(true);
    setSearchedFoods([]);
    setSearchingFoods(false);

    reset({
      food_name: food.brand ? `${food.name} (${food.brand})` : food.name,
      serving_size: `${formatNumber(food.serving_size_g, 1)} g`,
      calories: food.calories,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      meal_type: getValues("meal_type") ?? "breakfast",
      date: getValues("date") ?? toDateInputValue()
    });
  }

  const savedFoodPreview = useMemo(() => {
    if (!selectedCustomFood) {
      return null;
    }

    return calculateSavedFoodPreview(selectedCustomFood, savedFoodGrams);
  }, [savedFoodGrams, selectedCustomFood]);

  async function persistFoodEntry(values: FoodEntryFormValues) {
    if (isDemoMode) {
      await demoData.saveFoodEntry(values);
      return {
        success: true,
        message: "Food entry saved."
      } satisfies ActionResult;
    }

    return onSubmitAction(values);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {!defaultValues && isDemoMode ? (
          <div className="mb-5 space-y-3 rounded-2xl border border-white/60 bg-white/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Saved foods</p>
                <p className="text-xs text-muted-foreground">
                  Pick a custom food, enter grams, and add it directly to a meal.
                </p>
              </div>
              <Button asChild type="button" size="sm" variant="secondary">
                <Link href="/food-library">Open library</Link>
              </Button>
            </div>
            {activeCustomFoods.length ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField id="saved-food-select" label="Saved food">
                    <Select value={selectedCustomFoodId} onChange={(event) => setSelectedCustomFoodId(event.target.value)}>
                      <option value="">Select a saved food</option>
                      {activeCustomFoods.map((food) => (
                        <option key={food.id} value={food.id}>
                          {food.name}
                          {food.brand ? ` • ${food.brand}` : ""}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField id="saved-food-grams" label="Serving amount (g)">
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={savedFoodGrams}
                      onChange={(event) => setSavedFoodGrams(Number(event.target.value) || 0)}
                    />
                  </FormField>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField id="saved-food-meal-type" label="Meal type">
                    <Select
                      value={savedFoodMealType}
                      onChange={(event) => setSavedFoodMealType(event.target.value as MealType)}
                    >
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="dinner">Dinner</option>
                      <option value="snacks">Snacks</option>
                    </Select>
                  </FormField>
                  <FormField id="saved-food-date" label="Date">
                    <Input type="date" value={savedFoodDate} onChange={(event) => setSavedFoodDate(event.target.value)} />
                  </FormField>
                </div>
                {savedFoodPreview ? (
                  <div className="rounded-2xl bg-background/70 p-3 text-sm text-muted-foreground">
                    {formatNumber(savedFoodPreview.calories)} kcal • P {formatNumber(savedFoodPreview.protein_g, 1)} • C{" "}
                    {formatNumber(savedFoodPreview.carbs_g, 1)} • F {formatNumber(savedFoodPreview.fat_g, 1)}
                  </div>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pending || !selectedCustomFood || savedFoodGrams <= 0}
                  onClick={() => {
                    if (!selectedCustomFood) {
                      return;
                    }

                    const preview = calculateSavedFoodPreview(selectedCustomFood, savedFoodGrams);
                    startTransition(() => {
                      void (async () => {
                        setMessage(null);
                        setErrorMessage(null);
                        const result = await persistFoodEntry({
                          food_name: selectedCustomFood.brand
                            ? `${selectedCustomFood.name} (${selectedCustomFood.brand})`
                            : selectedCustomFood.name,
                          serving_size: `${formatNumber(savedFoodGrams, 1)} g`,
                          calories: preview.calories,
                          protein_g: preview.protein_g,
                          carbs_g: preview.carbs_g,
                          fat_g: preview.fat_g,
                          meal_type: savedFoodMealType,
                          date: savedFoodDate
                        });

                        if (!result.success) {
                          setErrorMessage(result.message);
                          toast({
                            title: "Saved food add failed",
                            description: result.message,
                            variant: "error"
                          });
                          return;
                        }

                        setMessage(result.message);
                        toast({
                          title: "Saved food added",
                          description: result.message,
                          variant: "success"
                        });
                        if (!isDemoMode) {
                          router.refresh();
                        }
                      })();
                    });
                  }}
                >
                  Add saved food
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No custom foods saved yet. Create one in Food Library and it will appear here on your next visit.
              </p>
            )}
          </div>
        ) : null}
        {activeRecentFoods.length ? (
          <div className="mb-5 space-y-2">
            <p className="text-sm font-medium">Recent foods</p>
            <div className="flex flex-wrap gap-2">
              {activeRecentFoods.map((entry) => (
                <Button
                  key={entry.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    reset({
                      food_name: entry.food_name,
                      serving_size: entry.serving_size,
                      calories: entry.calories,
                      protein_g: entry.protein_g,
                      carbs_g: entry.carbs_g,
                      fat_g: entry.fat_g,
                      meal_type: entry.meal_type,
                      date: toDateInputValue()
                    })
                  }
                >
                  <RotateCcw className="mr-2 h-3.5 w-3.5" />
                  {entry.food_name}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        <form
          className="space-y-4"
          aria-busy={pending}
          onSubmit={handleSubmit((values) => {
            setMessage(null);
            setErrorMessage(null);
            startTransition(() => {
              void (async () => {
                const result = await persistFoodEntry(values);
                if (!result.success) {
                  setErrorMessage(result.message);
                  toast({
                    title: "Food entry failed",
                    description: result.message,
                    variant: "error"
                  });
                  return;
                }

                setMessage(result.message);
                toast({
                  title: "Food saved",
                  description: result.message,
                  variant: "success"
                });
                if (!isDemoMode) {
                  router.refresh();
                }
                if (!defaultValues) {
                  reset({
                    ...values,
                    food_name: "",
                    serving_size: "",
                    calories: 0,
                    protein_g: 0,
                    carbs_g: 0,
                    fat_g: 0
                  });
                }
              })();
            });
          })}
        >
          <FormField id="food-name" label="Food name" error={errors.food_name?.message}>
            <Input placeholder="Type bijvoorbeeld ei, kip, rijst..." {...register("food_name")} />
            {searchingFoods ? (
              <p className="mt-2 text-xs text-muted-foreground">Searching food database...</p>
            ) : null}
            {matchingLibraryFoods.length ? (
              <div className="mt-2 space-y-2 rounded-2xl border bg-background/80 p-2">
                <p className="px-2 text-xs font-medium text-muted-foreground">Suggestions from food database</p>
                {matchingLibraryFoods.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    className="w-full rounded-xl px-3 py-2 text-left text-sm transition hover:bg-muted"
                    onClick={() => fillFoodFromLibrary(food)}
                  >
                    <span className="font-medium">{food.name}</span>
                    {food.brand ? <span className="text-muted-foreground"> • {food.brand}</span> : null}
                    <span className="block text-xs text-muted-foreground">
                      {formatNumber(food.serving_size_g)}g • {formatNumber(food.calories)} kcal • P{" "}
                      {formatNumber(food.protein_g, 1)} • C {formatNumber(food.carbs_g, 1)} • F{" "}
                      {formatNumber(food.fat_g, 1)}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </FormField>
          <FormField id="serving-size" label="Serving size" error={errors.serving_size?.message}>
            <Input placeholder="1 bowl" {...register("serving_size")} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="food-calories" label="Calories" error={errors.calories?.message}>
              <Input type="number" {...register("calories")} />
            </FormField>
            <FormField id="meal-type" label="Meal type" error={errors.meal_type?.message}>
              <Select {...register("meal_type")}>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snacks">Snacks</option>
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField id="food-protein" label="Protein" error={errors.protein_g?.message}>
              <Input type="number" step="0.1" {...register("protein_g")} />
            </FormField>
            <FormField id="food-carbs" label="Carbs" error={errors.carbs_g?.message}>
              <Input type="number" step="0.1" {...register("carbs_g")} />
            </FormField>
            <FormField id="food-fat" label="Fat" error={errors.fat_g?.message}>
              <Input type="number" step="0.1" {...register("fat_g")} />
            </FormField>
          </div>
          <FormField id="food-date" label="Date" error={errors.date?.message}>
            <Input type="date" {...register("date")} />
          </FormField>

          {message ? <p className="text-sm text-success">{message}</p> : null}
          {errorMessage ? <p role="alert" className="text-sm text-danger">{errorMessage}</p> : null}
          <div className="flex gap-3">
            <Button className="flex-1" disabled={pending} type="submit">
              {pending ? (
                <>
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                submitLabel
              )}
            </Button>
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function calculateSavedFoodPreview(food: CustomFood, grams: number) {
  const ratio = grams / Math.max(food.serving_size_g, 1);

  return {
    calories: Math.round(food.calories * ratio),
    protein_g: roundToOne(food.protein_g * ratio),
    carbs_g: roundToOne(food.carbs_g * ratio),
    fat_g: roundToOne(food.fat_g * ratio)
  };
}

function roundToOne(value: number) {
  return Math.round(value * 10) / 10;
}
