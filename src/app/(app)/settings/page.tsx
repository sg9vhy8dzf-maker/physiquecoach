import { AuthStatusCard } from "@/features/settings/components/auth-status-card";
import { ProfileForm } from "@/features/settings/components/profile-form";
import { ResetDemoDataCard } from "@/features/settings/components/reset-demo-data-card";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { PageHeading } from "@/components/layout/page-heading";
import { saveProfileAction } from "@/app/(app)/actions";
import { getAppRepository } from "@/lib/services/repository";

export default async function SettingsPage() {
  const profile = await getAppRepository().getProfile();

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Settings"
        title="Profile setup"
        description="Calorie and macro targets are derived from your profile and activity level to keep the coaching logic coherent."
      />
      <AuthStatusCard />
      <div className="flex justify-end">
        <SignOutButton />
      </div>
      <ProfileForm profile={profile} onSubmitAction={saveProfileAction} />
      <ResetDemoDataCard />
    </div>
  );
}
