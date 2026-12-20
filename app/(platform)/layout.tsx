import { redirect } from "next/navigation";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { FloatingNav } from "@/components/navigation/floating-nav";
import { StudyReminderScheduler } from "@/components/profile/study-reminder-scheduler";
import { getOptionalSession } from "@/server/auth/session";

export default async function PlatformLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/sign-in");
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--cg-background)] text-[var(--cg-text)]">
      {/* Ambient Stitch-inspired subtle backdrop orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[var(--cg-emerald-accent)]/15 blur-3xl" />
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[var(--cg-mint-glow)]/45 blur-3xl" />
        <div className="absolute -right-16 top-2/3 h-72 w-72 rounded-full bg-[var(--cg-mint-glow)]/35 blur-3xl" />
        <div className="absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-[var(--cg-emerald-accent)]/12 blur-3xl" />
      </div>

      <FloatingNav authenticated />
      <StudyReminderScheduler />
      <main className="relative mx-auto w-full max-w-md px-4 pb-28 pt-2">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
