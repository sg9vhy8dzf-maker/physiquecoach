"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LoaderCircle } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { ACTIVITY_LEVEL_LABELS } from "@/lib/constants/activity-levels";
import { GOAL_OPTIONS } from "@/lib/constants/goals";
import { isSupabaseEnabled } from "@/lib/env";
import { calculateBmr, calculateGoalCalories, calculateMacroTargets, calculateTdee } from "@/lib/nutrition/calculations";
import { profileSchema, ProfileFormValues } from "@/lib/schemas/forms";
import { ActionResult } from "@/lib/types/actions";
import { UserProfile } from "@/lib/types/domain";

export function ProfileForm({
  profile,
  onSubmitAction
}: {
  profile: UserProfile;
  onSubmitAction: (values: ProfileFormValues & {
    target_calories: number;
    target_protein_g: number;
    target_fat_g: number;
    target_carbs_g: number;
  }) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: profile.first_name,
      age: profile.age,
      sex: profile.sex,
      height_cm: profile.height_cm,
      current_weight_kg: profile.current_weight_kg,
      starting_weight_kg: profile.starting_weight_kg,
      goal_weight_kg: profile.goal_weight_kg,
      estimated_body_fat_percent: profile.estimated_body_fat_percent ?? undefined,
      goal: profile.goal,
      activity_level: profile.activity_level,
      preferred_units: profile.preferred_units
    }
  });
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeProfile = isDemoMode ? demoData.profile : profile;

  useEffect(() => {
    form.reset({
      first_name: activeProfile.first_name,
      age: activeProfile.age,
      sex: activeProfile.sex,
      height_cm: activeProfile.height_cm,
      current_weight_kg: activeProfile.current_weight_kg,
      starting_weight_kg: activeProfile.starting_weight_kg,
      goal_weight_kg: activeProfile.goal_weight_kg,
      estimated_body_fat_percent: activeProfile.estimated_body_fat_percent ?? undefined,
      goal: activeProfile.goal,
      activity_level: activeProfile.activity_level,
      preferred_units: activeProfile.preferred_units
    });
  }, [activeProfile, form]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile and macro targets</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          aria-busy={pending}
          onSubmit={form.handleSubmit((values) =>
            startTransition(() => {
              void (async () => {
                setMessage(null);
                setErrorMessage(null);
                const bmr = calculateBmr({
                  sex: values.sex,
                  age: values.age,
                  heightCm: values.height_cm,
                  weightKg: values.current_weight_kg,
                  bodyFatPercent: values.estimated_body_fat_percent
                });
                const tdee = calculateTdee(bmr, values.activity_level);
                const targetCalories = Math.round(calculateGoalCalories(tdee, values.goal));
                const macros = calculateMacroTargets({
                  calories: targetCalories,
                  weightKg: values.current_weight_kg,
                  goal: values.goal
                });

                const finalResult = isDemoMode
                  ? await (async () => {
                      await demoData.saveProfile({
                        ...values,
                        target_calories: targetCalories,
                        target_protein_g: macros.protein_g,
                        target_fat_g: macros.fat_g,
                        target_carbs_g: macros.carbs_g
                      });
                      return { success: true, message: "Profile updated." } satisfies ActionResult;
                    })()
                  : await onSubmitAction({
                      ...values,
                      target_calories: targetCalories,
                      target_protein_g: macros.protein_g,
                      target_fat_g: macros.fat_g,
                      target_carbs_g: macros.carbs_g
                    });

                if (!finalResult.success) {
                  setErrorMessage(finalResult.message);
                  toast({ title: "Profile update failed", description: finalResult.message, variant: "error" });
                  return;
                }

                setMessage(finalResult.message);
                toast({ title: "Profile updated", description: finalResult.message, variant: "success" });
                if (!isDemoMode) {
                  router.refresh();
                }
              })();
            })
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField id="profile-first-name" label="First name" error={form.formState.errors.first_name?.message}>
              <Input {...form.register("first_name")} />
            </FormField>
            <FormField id="profile-age" label="Age" error={form.formState.errors.age?.message}>
              <Input type="number" {...form.register("age")} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="profile-sex" label="Sex" error={form.formState.errors.sex?.message}>
              <Select {...form.register("sex")}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </Select>
            </FormField>
            <FormField id="profile-units" label="Units" error={form.formState.errors.preferred_units?.message}>
              <Select {...form.register("preferred_units")}>
                <option value="metric">Metric</option>
                <option value="imperial">Imperial</option>
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="profile-height" label="Height (cm)" error={form.formState.errors.height_cm?.message}>
              <Input type="number" step="0.1" {...form.register("height_cm")} />
            </FormField>
            <FormField id="profile-body-fat" label="Estimated body fat %" error={form.formState.errors.estimated_body_fat_percent?.message}>
              <Input type="number" step="0.1" {...form.register("estimated_body_fat_percent")} />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField id="profile-current-weight" label="Current weight" error={form.formState.errors.current_weight_kg?.message}>
              <Input type="number" step="0.1" {...form.register("current_weight_kg")} />
            </FormField>
            <FormField id="profile-starting-weight" label="Starting weight" error={form.formState.errors.starting_weight_kg?.message}>
              <Input type="number" step="0.1" {...form.register("starting_weight_kg")} />
            </FormField>
            <FormField id="profile-goal-weight" label="Goal weight" error={form.formState.errors.goal_weight_kg?.message}>
              <Input type="number" step="0.1" {...form.register("goal_weight_kg")} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="profile-goal" label="Goal" error={form.formState.errors.goal?.message}>
              <Select {...form.register("goal")}>
                {GOAL_OPTIONS.map((goal) => (
                  <option key={goal.value} value={goal.value}>
                    {goal.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="profile-activity-level" label="Activity level" error={form.formState.errors.activity_level?.message}>
              <Select {...form.register("activity_level")}>
                {Object.entries(ACTIVITY_LEVEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          {message ? <p className="text-sm text-success">{message}</p> : null}
          {errorMessage ? <p role="alert" className="text-sm text-danger">{errorMessage}</p> : null}
          <Button className="w-full" disabled={pending} type="submit">
            {pending ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save profile"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
