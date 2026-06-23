"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { TrainingLogFormValues, trainingLogSchema } from "@/lib/schemas/forms";
import { generateId, toDateInputValue } from "@/lib/utils";

export function TrainingLogForm({
  onSubmitAction
}: {
  onSubmitAction: (values: TrainingLogFormValues) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const form = useForm<TrainingLogFormValues>({
    resolver: zodResolver(trainingLogSchema),
    defaultValues: {
      date: toDateInputValue(),
      training_session: "",
      notes: "",
      exercises: [{ id: generateId("exercise"), exercise: "", sets: 3, reps: 8, weight_kg: 0 }]
    }
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "exercises"
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Log training session</CardTitle>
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
                      await demoData.saveTrainingLog(values);
                      return { success: true, message: "Training log saved." } satisfies ActionResult;
                    })()
                  : await onSubmitAction(values);
                if (!result.success) {
                  setErrorMessage(result.message);
                  toast({ title: "Training log failed", description: result.message, variant: "error" });
                  return;
                }
                setMessage(result.message);
                toast({ title: "Training log saved", description: result.message, variant: "success" });
                if (!isDemoMode) {
                  router.refresh();
                }
              })();
            })
          )}
        >
          <FormField id="training-session-name" label="Session name" error={form.formState.errors.training_session?.message}>
            <Input placeholder="Push Hypertrophy" {...form.register("training_session")} />
          </FormField>
          <FormField id="training-date" label="Date" error={form.formState.errors.date?.message}>
            <Input type="date" {...form.register("date")} />
          </FormField>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Exercises</Label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  append({ id: generateId("exercise"), exercise: "", sets: 3, reps: 8, weight_kg: 0 })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Add
              </Button>
            </div>
            {fields.map((field, index) => (
              <div key={field.id} className="space-y-3 rounded-2xl border border-white/60 bg-white/70 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Exercise {index + 1}</p>
                  {fields.length > 1 ? (
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                      <span className="sr-only">Remove exercise {index + 1}</span>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
                <FormField
                  id={`exercise-name-${index}`}
                  label="Exercise name"
                  error={form.formState.errors.exercises?.[index]?.exercise?.message}
                >
                  <Input placeholder="Incline bench press" {...form.register(`exercises.${index}.exercise`)} />
                </FormField>
                <div className="grid grid-cols-3 gap-3">
                  <FormField id={`exercise-sets-${index}`} label="Sets" error={form.formState.errors.exercises?.[index]?.sets?.message}>
                    <Input type="number" {...form.register(`exercises.${index}.sets`)} />
                  </FormField>
                  <FormField id={`exercise-reps-${index}`} label="Reps" error={form.formState.errors.exercises?.[index]?.reps?.message}>
                    <Input type="number" {...form.register(`exercises.${index}.reps`)} />
                  </FormField>
                  <FormField id={`exercise-weight-${index}`} label="Weight (kg)" error={form.formState.errors.exercises?.[index]?.weight_kg?.message}>
                    <Input type="number" step="0.5" {...form.register(`exercises.${index}.weight_kg`)} />
                  </FormField>
                </div>
              </div>
            ))}
          </div>

          <FormField id="training-notes" label="Notes" error={form.formState.errors.notes?.message}>
            <Textarea placeholder="Performance, pumps, recovery, joint feedback." {...form.register("notes")} />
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
              "Save training session"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
