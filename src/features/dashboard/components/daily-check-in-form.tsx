"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { DailyCheckin, MoodState } from "@/lib/types/domain";
import { dailyCheckinSchema, DailyCheckinFormValues } from "@/lib/schemas/forms";
import { toDateInputValue } from "@/lib/utils";

const moodLabels: Record<MoodState, string> = {
  low: "Low",
  steady: "Steady",
  high: "High"
};

export function DailyCheckInForm({
  onSubmitAction,
  currentCheckin
}: {
  onSubmitAction: (values: DailyCheckinFormValues) => Promise<ActionResult>;
  currentCheckin?: DailyCheckin;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeCheckin = isDemoMode ? demoData.dailyCheckins.find((checkin) => checkin.date === (currentCheckin?.date ?? toDateInputValue())) : currentCheckin;

  const form = useForm<DailyCheckinFormValues>({
    resolver: zodResolver(dailyCheckinSchema),
    defaultValues: {
      date: activeCheckin?.date ?? toDateInputValue(),
      morning_weight_kg: activeCheckin?.morning_weight_kg ?? undefined,
      mood: activeCheckin?.mood ?? "steady",
      energy_score: activeCheckin?.energy_score ?? 7,
      hunger_score: activeCheckin?.hunger_score ?? 5,
      notes: activeCheckin?.notes ?? ""
    }
  });

  useEffect(() => {
    form.reset({
      date: activeCheckin?.date ?? toDateInputValue(),
      morning_weight_kg: activeCheckin?.morning_weight_kg ?? undefined,
      mood: activeCheckin?.mood ?? "steady",
      energy_score: activeCheckin?.energy_score ?? 7,
      hunger_score: activeCheckin?.hunger_score ?? 5,
      notes: activeCheckin?.notes ?? ""
    });
  }, [activeCheckin, form]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily check-in</CardTitle>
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
                const result = isDemoMode
                  ? await (async () => {
                      await demoData.saveDailyCheckin(values);
                      return { success: true, message: "Daily check-in saved." } satisfies ActionResult;
                    })()
                  : await onSubmitAction(values);
                if (!result.success) {
                  setErrorMessage(result.message);
                  toast({ title: "Check-in failed", description: result.message, variant: "error" });
                  return;
                }

                setMessage(result.message);
                toast({ title: "Check-in saved", description: result.message, variant: "success" });
                if (!isDemoMode) {
                  router.refresh();
                }
              })();
            })
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField
              id="checkin-date"
              label="Date"
              error={form.formState.errors.date?.message}
            >
              <Input type="date" {...form.register("date")} />
            </FormField>
            <FormField
              id="checkin-weight"
              label="Morning weight"
              error={form.formState.errors.morning_weight_kg?.message}
            >
              <Input type="number" step="0.1" {...form.register("morning_weight_kg")} />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField id="checkin-mood" label="Mood" error={form.formState.errors.mood?.message ?? undefined}>
              <Select {...form.register("mood")}>
                {Object.entries(moodLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="checkin-energy" label="Energy" error={form.formState.errors.energy_score?.message}>
              <Input type="number" min="1" max="10" {...form.register("energy_score")} />
            </FormField>
            <FormField id="checkin-hunger" label="Hunger" error={form.formState.errors.hunger_score?.message}>
              <Input type="number" min="1" max="10" {...form.register("hunger_score")} />
            </FormField>
          </div>

          <FormField id="checkin-notes" label="Notes" error={form.formState.errors.notes?.message ?? undefined}>
            <Input placeholder="Stress, digestion, sleep quality, recovery." {...form.register("notes")} />
          </FormField>

          {message ? <p className="text-sm text-success">{message}</p> : null}
          {errorMessage ? <p role="alert" className="text-sm text-danger">{errorMessage}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save daily check-in"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
