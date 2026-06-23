import Link from "next/link";

import { PageHeading } from "@/components/layout/page-heading";
import { Button } from "@/components/ui/button";
import { TrainingLogForm } from "@/features/training/components/training-log-form";
import { TrainingSessionList } from "@/features/training/components/training-session-list";
import { saveTrainingLogAction } from "@/app/(app)/actions";
import { getAppRepository } from "@/lib/services/repository";

export default async function TrainingPage() {
  const sessions = await getAppRepository().getTrainingLogs();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Training Log"
        title="Strength and hypertrophy work"
        description="Log the lifts that matter most, then keep fatigue in check while dieting."
        action={
          <Button asChild size="sm" variant="secondary">
            <Link href="/cardio">
              Open cardio
            </Link>
          </Button>
        }
      />
      <TrainingLogForm onSubmitAction={saveTrainingLogAction} />
      <TrainingSessionList sessions={sessions} />
    </div>
  );
}
