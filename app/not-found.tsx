import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-8 shadow-sm">
        <p className="text-sm font-medium text-[var(--cg-primary)]">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--cg-text)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--cg-text-muted)]">
          The page you are looking for does not exist in CampusGrow.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)] transition-colors hover:bg-[var(--cg-primary-hover)]"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
