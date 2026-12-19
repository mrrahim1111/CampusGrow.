import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { getOptionalSession } from "@/server/auth/session";
import { getStudentProfile } from "@/server/services/profile-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let destination: "/onboarding" | "/dashboard" | null = null;
  try {
    const session = await getOptionalSession();
    if (session) {
      const profile = await getStudentProfile(
        session.user.id,
        session.user.email,
      );
      destination =
        !profile || profile.onboardingStep !== "completed"
          ? "/onboarding"
          : "/dashboard";
    }
  } catch {
    destination = null;
  }

  if (destination) {
    redirect(destination);
  }

  return <AuthForm mode="sign-in" />;
}
