import { PageHeading } from "@/components/layout/page-heading";
import { saveBodyLogAction } from "@/app/(app)/actions";
import { ProgressOverview } from "@/features/progress/components/progress-overview";
import { getAppRepository } from "@/lib/services/repository";

export default async function ProgressPage() {
  const repository = getAppRepository();
  const bodyLogs = await repository.getBodyLogs();
  const photos = await repository.getProgressPhotos();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Body Progress"
        title="Scale weight and physique"
        description="Track rate of loss with both quantitative logs and visual checkpoints."
      />
      <ProgressOverview bodyLogs={bodyLogs} photos={photos} onSubmitAction={saveBodyLogAction} />
    </div>
  );
}
