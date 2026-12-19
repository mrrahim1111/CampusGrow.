export default function Loading() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-4xl items-center justify-center px-6">
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-6 py-4 text-sm text-[var(--cg-text-muted)]"
      >
        Loading CampusGrow...
      </div>
    </main>
  );
}
