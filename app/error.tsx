"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-8 shadow-sm">
        <p className="text-sm font-medium text-[var(--cg-danger)]">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--cg-text)]">
          We hit an unexpected error
        </h1>
        <p className="mt-2 text-sm text-[var(--cg-text-muted)]">
          {error.message || "Please try again."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)] transition-colors hover:bg-[var(--cg-primary-hover)]"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
