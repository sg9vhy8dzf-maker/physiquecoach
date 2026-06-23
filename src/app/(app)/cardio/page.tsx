import { PageHeading } from "@/components/layout/page-heading";
import { saveCardioLogAction } from "@/app/(app)/actions";
import { getAppRepository } from "@/lib/services/repository";
import { CardioOverview } from "@/features/cardio/components/cardio-overview";

export default async function CardioPage() {
  const sessions = await getAppRepository().getCardioLogs();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Cardio Log"
        title="Conditioning and output"
        description="Track duration, distance, and burn estimates without overcomplicating the workflow."
      />
      <CardioOverview sessions={sessions} onSubmitAction={saveCardioLogAction} />
    </div>
  );
}
