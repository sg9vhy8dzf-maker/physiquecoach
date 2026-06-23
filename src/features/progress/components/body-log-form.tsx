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
import { BodyLogFormValues, bodyLogSchema } from "@/lib/schemas/forms";
import { toDateInputValue } from "@/lib/utils";

export function BodyLogForm({
  onSubmitAction
}: {
  onSubmitAction: (values: BodyLogFormValues) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const form = useForm<BodyLogFormValues>({
    resolver: zodResolver(bodyLogSchema),
    defaultValues: {
      date: toDateInputValue(),
      body_weight_kg: 0,
      waist_cm: undefined,
      notes: ""
    }
  });

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = form;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Log body progress</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          aria-busy={pending}
          onSubmit={handleSubmit((values) =>
            startTransition(() => {
              void (async () => {
                setMessage(null);
                setErrorMessage(null);
                const result = isDemoMode
                  ? await (async () => {
                      await demoData.saveBodyLog(values);
                      return { success: true, message: "Body log saved." } satisfies ActionResult;
                    })()
                  : await onSubmitAction(values);
                if (!result.success) {
                  setErrorMessage(result.message);
                  toast({ title: "Body log failed", description: result.message, variant: "error" });
                  return;
                }
                setMessage(result.message);
                toast({ title: "Body log saved", description: result.message, variant: "success" });
                if (!isDemoMode) {
                  router.refresh();
                }
              })();
            })
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField id="body-weight-kg" label="Body weight (kg)" error={errors.body_weight_kg?.message}>
              <Input type="number" step="0.1" {...register("body_weight_kg")} />
            </FormField>
            <FormField id="waist-cm" label="Waist (cm)" error={errors.waist_cm?.message}>
              <Input type="number" step="0.1" {...register("waist_cm")} />
            </FormField>
          </div>
          <FormField id="body-log-date" label="Date" error={errors.date?.message}>
            <Input type="date" {...register("date")} />
          </FormField>
          <FormField id="body-log-notes" label="Notes" error={errors.notes?.message}>
            <Textarea placeholder="Flat, full, high stress, digestion, anything worth tracking." {...register("notes")} />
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
              "Save body log"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
