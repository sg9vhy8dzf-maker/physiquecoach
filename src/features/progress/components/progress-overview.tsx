"use client";

import { useMemo } from "react";

import { MetricCard } from "@/components/layout/metric-card";
import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { BodyLogForm } from "@/features/progress/components/body-log-form";
import { ProgressPhotoComparison } from "@/features/progress/components/progress-photo-comparison";
import { ProgressPhotoGrid } from "@/features/progress/components/progress-photo-grid";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { BodyLogFormValues } from "@/lib/schemas/forms";
import { BodyLog, ProgressPhoto } from "@/lib/types/domain";
import { formatKg } from "@/lib/utils";

export function ProgressOverview({
  bodyLogs,
  photos,
  onSubmitAction
}: {
  bodyLogs: BodyLog[];
  photos: ProgressPhoto[];
  onSubmitAction: (values: BodyLogFormValues) => Promise<ActionResult>;
}) {
  const demoData = useDemoData();
  const activeBodyLogs = !isSupabaseEnabled && demoData.hydrated ? demoData.bodyLogs : bodyLogs;

  const derived = useMemo(() => {
    const latest = activeBodyLogs.at(-1);
    const prior = activeBodyLogs.at(-8);
    const latestWithWaist = [...activeBodyLogs].reverse().find((log) => typeof log.waist_cm === "number");
    const priorWithWaist = [...activeBodyLogs]
      .reverse()
      .find((log) => log.id !== latestWithWaist?.id && typeof log.waist_cm === "number");

    return { latest, prior, latestWithWaist, priorWithWaist };
  }, [activeBodyLogs]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Latest weigh-in"
          value={derived.latest ? formatKg(derived.latest.body_weight_kg) : "N/A"}
          helper={derived.latest?.date ?? "No logs yet"}
        />
        <MetricCard
          label="7-day change"
          value={derived.latest && derived.prior ? `${(derived.latest.body_weight_kg - derived.prior.body_weight_kg).toFixed(1)} kg` : "N/A"}
          helper="Compared with the weigh-in 7 days ago"
          trend={derived.latest && derived.prior && derived.latest.body_weight_kg < derived.prior.body_weight_kg ? "down" : "flat"}
        />
        <MetricCard
          label="Waist change"
          value={
            derived.latestWithWaist &&
            derived.priorWithWaist &&
            derived.latestWithWaist.waist_cm !== null &&
            derived.priorWithWaist.waist_cm !== null
              ? `${(derived.latestWithWaist.waist_cm - derived.priorWithWaist.waist_cm).toFixed(1)} cm`
              : "N/A"
          }
          helper="Compared with the previous waist measurement"
          trend={
            derived.latestWithWaist &&
            derived.priorWithWaist &&
            derived.latestWithWaist.waist_cm !== null &&
            derived.priorWithWaist.waist_cm !== null &&
            derived.latestWithWaist.waist_cm < derived.priorWithWaist.waist_cm
              ? "down"
              : "flat"
          }
        />
      </div>
      <BodyLogForm onSubmitAction={onSubmitAction} />
      <ProgressPhotoComparison photos={photos} />
      <ProgressPhotoGrid photos={photos} />
    </div>
  );
}
