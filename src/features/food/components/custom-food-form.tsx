"use client";

import { useEffect, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { customFoodSchema, CustomFoodFormValues } from "@/lib/schemas/forms";

export function CustomFoodForm({
  onSubmitAction,
  defaultValues,
  submitLabel = "Save custom food",
  title = "Add custom food",
  onCancel
}: {
  onSubmitAction: (values: CustomFoodFormValues) => Promise<void>;
  defaultValues?: Partial<CustomFoodFormValues>;
  submitLabel?: string;
  title?: string;
  onCancel?: () => void;
}) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const form = useForm<CustomFoodFormValues>({
    resolver: zodResolver(customFoodSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      brand: defaultValues?.brand ?? "",
      serving_size_g: defaultValues?.serving_size_g ?? 100,
      calories: defaultValues?.calories ?? 0,
      protein_g: defaultValues?.protein_g ?? 0,
      carbs_g: defaultValues?.carbs_g ?? 0,
      fat_g: defaultValues?.fat_g ?? 0
    }
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = form;

  useEffect(() => {
    reset({
      name: defaultValues?.name ?? "",
      brand: defaultValues?.brand ?? "",
      serving_size_g: defaultValues?.serving_size_g ?? 100,
      calories: defaultValues?.calories ?? 0,
      protein_g: defaultValues?.protein_g ?? 0,
      carbs_g: defaultValues?.carbs_g ?? 0,
      fat_g: defaultValues?.fat_g ?? 0
    });
  }, [defaultValues, reset]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          aria-busy={pending}
          onSubmit={handleSubmit((values) => {
            setMessage(null);
            setErrorMessage(null);
            startTransition(() => {
              void (async () => {
                try {
                  await onSubmitAction(values);
                  const successMessage = defaultValues ? "Custom food updated." : "Custom food saved.";
                  setMessage(successMessage);
                  toast({ title: "Food library updated", description: successMessage, variant: "success" });
                  if (!defaultValues) {
                    reset({
                      name: "",
                      brand: "",
                      serving_size_g: 100,
                      calories: 0,
                      protein_g: 0,
                      carbs_g: 0,
                      fat_g: 0
                    });
                  }
                } catch (error) {
                  const messageValue = error instanceof Error ? error.message : "Could not save custom food.";
                  setErrorMessage(messageValue);
                  toast({ title: "Food library update failed", description: messageValue, variant: "error" });
                }
              })();
            });
          })}
        >
          <FormField id="custom-food-name" label="Food name" error={errors.name?.message}>
            <Input placeholder="Cream of rice" {...register("name")} />
          </FormField>
          <FormField id="custom-food-brand" label="Brand" error={errors.brand?.message}>
            <Input placeholder="Optional" {...register("brand")} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="custom-food-serving-size" label="Serving size (g)" error={errors.serving_size_g?.message}>
              <Input type="number" step="1" {...register("serving_size_g")} />
            </FormField>
            <FormField id="custom-food-calories" label="Calories" error={errors.calories?.message}>
              <Input type="number" step="1" {...register("calories")} />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField id="custom-food-protein" label="Protein" error={errors.protein_g?.message}>
              <Input type="number" step="0.1" {...register("protein_g")} />
            </FormField>
            <FormField id="custom-food-carbs" label="Carbs" error={errors.carbs_g?.message}>
              <Input type="number" step="0.1" {...register("carbs_g")} />
            </FormField>
            <FormField id="custom-food-fat" label="Fat" error={errors.fat_g?.message}>
              <Input type="number" step="0.1" {...register("fat_g")} />
            </FormField>
          </div>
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
