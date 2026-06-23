"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { useToast } from "@/components/layout/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { WeeklyAiReport } from "@/lib/types/domain";

export function WeeklyCheckInPanel({
  report,
  onRun
}: {
  report: WeeklyAiReport | undefined;
  onRun: () => Promise<ActionResult>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const demoData = useDemoData();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isDemoMode = !isSupabaseEnabled && demoData.hydrated;
  const activeReport = isDemoMode ? demoData.weeklyReports[0] : report;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Generate weekly analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            V1 uses a local mock coaching service with trend logic and recommendation templates. The interface stays compatible with a future OpenAI provider.
          </p>
          <Button
            onClick={() =>
              startTransition(() => {
                void (async () => {
                  setMessage(null);
                  setErrorMessage(null);
                  const result = isDemoMode
                    ? await (async () => {
                        await demoData.createWeeklyReport();
                        return { success: true, message: "Weekly analysis refreshed." } satisfies ActionResult;
                      })()
                    : await onRun();
                  if (!result.success) {
                    setErrorMessage(result.message);
                    toast({ title: "Check-in failed", description: result.message, variant: "error" });
                    return;
                  }
                  setMessage(result.message);
                  toast({ title: "Weekly analysis updated", description: result.message, variant: "success" });
                  if (!isDemoMode) {
                    router.refresh();
                  }
                })();
              })
            }
            disabled={pending}
          >
            {pending ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              "Run weekly check-in"
            )}
          </Button>
          {message ? <p className="text-sm text-success">{message}</p> : null}
          {errorMessage ? <p role="alert" className="text-sm text-danger">{errorMessage}</p> : null}
        </CardContent>
      </Card>

      {activeReport ? (
        <Card>
          <CardHeader>
            <CardTitle>Latest weekly report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <InfoRow label="Week start" value={activeReport.week_start} />
            <InfoRow label="Estimated body fat" value={activeReport.estimatedBodyFatRange} />
            <InfoRow label="Recommendation" value={activeReport.cutOrBulkRecommendation} />
            <InfoRow label="Calorie adjustment" value={activeReport.calorieAdjustment} />
            <InfoRow label="Protein recommendation" value={activeReport.proteinRecommendation} />
            <InfoRow label="Training notes" value={activeReport.trainingNotes} />
            <InfoRow label="Cardio notes" value={activeReport.cardioNotes} />
            <div>
              <p className="font-medium">Risk warnings</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                {activeReport.riskWarnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium">Next 7-day plan</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                {activeReport.next7DayPlan.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/60 bg-white/70 p-3">
      <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}
