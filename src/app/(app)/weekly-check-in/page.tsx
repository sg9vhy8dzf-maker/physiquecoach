import { PageHeading } from "@/components/layout/page-heading";
import { WeeklyCheckInPanel } from "@/features/weekly-check-in/components/weekly-check-in-panel";
import { getAppRepository } from "@/lib/services/repository";
import { runWeeklyCheckInAction } from "@/app/(app)/actions";

export default async function WeeklyCheckInPage() {
  const reports = await getAppRepository().getWeeklyReports();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Weekly AI Check-In"
        title="Weekly coaching review"
        description="The current service is fully local and rule-driven, but the contract is already shaped for future OpenAI integration."
      />
      <WeeklyCheckInPanel report={reports[0]} onRun={runWeeklyCheckInAction} />
    </div>
  );
}
