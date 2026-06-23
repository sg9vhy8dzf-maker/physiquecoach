"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LoaderCircle } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { cardioLogSchema, CardioLogFormValues } from "@/lib/schemas/forms";
import { toDateInputValue } from "@/lib/utils";

export function CardioLogForm({
  onSubmitAction
}: {
  onSubmitAction: (values: CardioLogFormValues) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const form = useForm<CardioLogFormValues>({
    resolver: zodResolver(cardioLogSchema),
    defaultValues: {
      date: toDateInputValue(),
      activity: "",
      duration_min: 20,
      distance_km: undefined,
      calories_burned: undefined,
      notes: ""
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Log cardio</CardTitle>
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
                      await demoData.saveCardioLog(values);
                      return { success: true, message: "Cardio session saved." } satisfies ActionResult;
                    })()
                  : await onSubmitAction(values);
                if (!result.success) {
                  setErrorMessage(result.message);
                  toast({ title: "Cardio log failed", description: result.message, variant: "error" });
                  return;
                }
                setMessage(result.message);
                toast({ title: "Cardio saved", description: result.message, variant: "success" });
                if (!isDemoMode) {
                  router.refresh();
                }
              })();
            })
          )}
        >
          <FormField id="cardio-activity" label="Activity" error={form.formState.errors.activity?.message}>
            <Input placeholder="Incline treadmill walk" {...form.register("activity")} />
          </FormField>
          <FormField id="cardio-date" label="Date" error={form.formState.errors.date?.message}>
            <Input type="date" {...form.register("date")} />
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField id="cardio-duration" label="Duration" error={form.formState.errors.duration_min?.message}>
              <Input type="number" {...form.register("duration_min")} />
            </FormField>
            <FormField id="cardio-distance" label="Distance" error={form.formState.errors.distance_km?.message}>
              <Input type="number" step="0.1" {...form.register("distance_km")} />
            </FormField>
            <FormField id="cardio-calories" label="Calories" error={form.formState.errors.calories_burned?.message}>
              <Input type="number" {...form.register("calories_burned")} />
            </FormField>
          </div>
          <FormField id="cardio-notes" label="Notes" error={form.formState.errors.notes?.message}>
            <Textarea placeholder="Pace, heart rate, step count, recovery notes." {...form.register("notes")} />
          </FormField>
          {message ? <p className="text-sm text-success">{message}</p> : null}
          {errorMessage ? <p role="alert" className="text-sm text-danger">{errorMessage}</p> : null}
          <Button className="w-full" disabled={pending} type="submit">
            {pending ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save cardio session"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
