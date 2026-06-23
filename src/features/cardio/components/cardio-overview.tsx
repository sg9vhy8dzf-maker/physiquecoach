"use client";

import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardioLogForm } from "@/features/cardio/components/cardio-log-form";
import { isSupabaseEnabled } from "@/lib/env";
import { ActionResult } from "@/lib/types/actions";
import { CardioLogFormValues } from "@/lib/schemas/forms";
import { CardioLog } from "@/lib/types/domain";

export function CardioOverview({
  sessions,
  onSubmitAction
}: {
  sessions: CardioLog[];
  onSubmitAction: (values: CardioLogFormValues) => Promise<ActionResult>;
}) {
  const demoData = useDemoData();
  const activeSessions = !isSupabaseEnabled && demoData.hydrated ? demoData.cardioLogs : sessions;

  return (
    <>
      <CardioLogForm onSubmitAction={onSubmitAction} />
      <Card>
        <CardHeader>
          <CardTitle>Recent cardio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeSessions.map((session) => (
            <div key={session.id} className="rounded-2xl border border-white/60 bg-white/70 p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{session.activity}</p>
                  <p className="text-muted-foreground">{session.date}</p>
                </div>
                <p className="font-medium">{session.duration_min} min</p>
              </div>
              <p className="mt-2 text-muted-foreground">
                Distance {session.distance_km ?? 0} km, calories {session.calories_burned ?? 0}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
