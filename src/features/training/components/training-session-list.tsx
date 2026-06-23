"use client";

import { useDemoData } from "@/features/demo-data/demo-data-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isSupabaseEnabled } from "@/lib/env";
import { TrainingLog } from "@/lib/types/domain";

export function TrainingSessionList({ sessions }: { sessions: TrainingLog[] }) {
  const demoData = useDemoData();
  const activeSessions = !isSupabaseEnabled && demoData.hydrated ? demoData.trainingLogs : sessions;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent training</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {activeSessions.map((session) => (
          <div key={session.id} className="rounded-2xl border border-white/60 bg-white/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{session.training_session}</p>
                <p className="text-sm text-muted-foreground">{session.date}</p>
              </div>
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-primary">
                {session.exercises.length} movements
              </span>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              {session.exercises.map((exercise) => (
                <div key={exercise.id} className="flex items-center justify-between">
                  <span>{exercise.exercise}</span>
                  <span className="text-muted-foreground">
                    {exercise.sets} x {exercise.reps} @ {exercise.weight_kg} kg
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
