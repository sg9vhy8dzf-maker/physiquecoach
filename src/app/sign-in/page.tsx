import { PageHeading } from "@/components/layout/page-heading";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export default function SignInPage() {
  return (
    <main className="mx-auto min-h-screen max-w-md space-y-5 px-4 py-10">
      <PageHeading
        eyebrow="Auth"
        title="Sign in"
        description="Use Supabase email OTP in production, or run AI Physique Coach in demo mode without credentials."
      />
      <SignInForm />
    </main>
  );
}
