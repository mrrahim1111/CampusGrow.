"use client";

import { Check, Copy, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";

interface ExecOutput {
  status: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

function resolveMode(
  lang: string,
  explicitRuntime?: string,
): "python312" | "node22" | "html_preview" | "reference_only" {
  if (explicitRuntime === "python312" || explicitRuntime === "node22" || explicitRuntime === "html_preview") {
    return explicitRuntime;
  }
  const low = lang.toLowerCase();
  if (low === "python" || low === "py" || low === "python312") return "python312";
  if (low === "javascript" || low === "js" || low === "node" || low === "node22") {
    return "node22";
  }
  if (low === "html" || low === "css") return "html_preview";
  return "reference_only";
}

export function LearningCodePlayground({
  title,
  language,
  initialCode,
  explicitRuntime,
  expectedOutput,
}: {
  title: string;
  language: string;
  initialCode: string;
  explicitRuntime?: string;
  expectedOutput?: string;
}) {
  const [code, setCode] = useState(initialCode);
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<ExecOutput | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);

  const mode = resolveMode(language, explicitRuntime);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleRun() {
    setErrorMsg(null);
    if (mode === "html_preview") {
      setShowHtmlPreview(true);
      return;
    }
    if (mode === "reference_only") return;

    setRunning(true);
    try {
      const res = await apiFetch<{ result: ExecOutput }>(
        "/api/learning/playground",
        {
          method: "POST",
          body: JSON.stringify({ runtime: mode, code }),
        },
      );
      setOutput(res.result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not execute snippet.",
      );
    } finally {
      setRunning(false);
    }
  }

  const matchedExpected =
    expectedOutput &&
    output &&
    output.exitCode === 0 &&
    output.stdout.trim() === expectedOutput.trim();

  return (
    <section className="space-y-2.5 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-title text-sm font-semibold text-[var(--cg-text)]">
            {title}
          </h3>
          <span className="font-label text-[11px] uppercase tracking-wide text-[var(--cg-primary)]">
            {mode === "python312"
              ? "Interactive Python 3.12"
              : mode === "node22"
                ? "Interactive Node 22 JS"
                : mode === "html_preview"
                  ? "Interactive HTML/CSS Preview"
                  : `${language.toUpperCase()} Reference`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode !== "reference_only" && (
            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--cg-cta-dark-bg)] px-3 py-1 font-label text-xs font-semibold text-[var(--cg-cta-dark-text)] transition hover:opacity-90 disabled:opacity-60"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              {running ? "Running..." : mode === "html_preview" ? "Preview" : "Run Code"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCode(initialCode);
              setOutput(null);
              setErrorMsg(null);
              setShowHtmlPreview(false);
            }}
            aria-label="Reset example"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 text-xs font-medium text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] px-2.5 py-1 text-xs font-medium text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[var(--cg-success)]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={Math.min(12, Math.max(4, code.split("\n").length + 1))}
        spellCheck={false}
        aria-label={`Code editor for ${title}`}
        className="w-full rounded-2xl bg-[var(--cg-code-background)] p-3.5 font-code text-xs leading-relaxed text-[var(--cg-code-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cg-emerald-accent)]"
      />

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {showHtmlPreview && mode === "html_preview" && (
        <div className="overflow-hidden rounded-2xl border border-[var(--cg-border)] bg-white">
          <div className="border-b border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-1.5 font-label text-[11px] font-semibold text-[var(--cg-text)]">
            Live Sandboxed Preview
          </div>
          <iframe
            title={`Preview ${title}`}
            sandbox=""
            srcDoc={code}
            className="h-44 w-full border-0 bg-white"
          />
        </div>
      )}

      {output && (
        <div className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-3 text-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-label font-semibold text-[var(--cg-text)]">
              Output · exit {output.exitCode} · {output.durationMs}ms
            </span>
            {matchedExpected && (
              <span className="rounded-full bg-[var(--cg-mint-glow)] px-2 py-0.5 font-semibold text-[var(--cg-on-mint)]">
                Matches Expected
              </span>
            )}
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap font-code text-[var(--cg-text)]">
            {output.stdout || (output.stderr ? "" : "(no stdout)")}
          </pre>
          {output.stderr && (
            <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap font-code text-red-600">
              {output.stderr}
            </pre>
          )}
        </div>
      )}
    </section>
  );
}
