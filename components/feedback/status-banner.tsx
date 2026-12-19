import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react";

interface StatusBannerProps {
  variant: "loading" | "empty" | "error" | "success" | "info";
  title: string;
  description?: string;
  action?: React.ReactNode;
}

const stylesByVariant: Record<StatusBannerProps["variant"], string> = {
  loading:
    "border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)]",
  empty:
    "border-[var(--cg-border)] bg-[var(--cg-surface-muted)] text-[var(--cg-text)]",
  error:
    "border-[var(--cg-danger)]/40 bg-[var(--cg-surface)] text-[var(--cg-danger)]",
  success:
    "border-[var(--cg-success)]/40 bg-[var(--cg-surface-muted)] text-[var(--cg-success)]",
  info: "border-[var(--cg-info)]/40 bg-[var(--cg-surface)] text-[var(--cg-info)]",
};

export function StatusBanner({
  variant,
  title,
  description,
  action,
}: StatusBannerProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-2xl border p-5 ${stylesByVariant[variant]}`}
    >
      <div className="flex items-start gap-3">
        {variant === "loading" && (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        )}
        {variant === "error" && (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        {variant === "success" && (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        {(variant === "empty" || variant === "info") && (
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <div className="flex-1">
          <p className="text-sm font-semibold">{title}</p>
          {description && (
            <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
              {description}
            </p>
          )}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </div>
  );
}
