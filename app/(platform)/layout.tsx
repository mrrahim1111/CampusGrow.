import { BottomNav } from "@/components/navigation/bottom-nav";
import { FloatingNav } from "@/components/navigation/floating-nav";

export default function PlatformLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-5 sm:pt-6">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
