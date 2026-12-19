"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, KeyRound } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface AdminProviderRow {
  slug: string;
  displayName: string;
  baseUrl: string;
  authType: string;
  docsHint: string;
  isEnabled: boolean;
  freeTierOnly: boolean;
  priority: number;
  hasStoredKey: boolean;
  lastHealthStatus: string;
  lastHealthMessage: string | null;
}

export function AdminProvidersCard() {
  const [providers, setProviders] = useState<AdminProviderRow[]>([]);
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  async function loadProviders() {
    try {
      const res = await apiFetch<{ providers: AdminProviderRow[] }>(
        "/api/admin/providers",
      );
      setProviders(res.providers);
    } catch {
      // ignore if non-admin
    }
  }

  useEffect(() => {
    let active = true;
    apiFetch<{ providers: AdminProviderRow[] }>("/api/admin/providers")
      .then((res) => {
        if (active) setProviders(res.providers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProvider(p: AdminProviderRow) {
    setBusySlug(p.slug);
    setStatusMsg(null);
    try {
      await apiFetch("/api/admin/providers", {
        method: "PATCH",
        body: JSON.stringify({
          slug: p.slug,
          isEnabled: p.isEnabled,
          freeTierOnly: p.freeTierOnly,
          ...(keyDrafts[p.slug]?.trim()
            ? { apiKey: keyDrafts[p.slug]!.trim() }
            : {}),
        }),
      });
      setKeyDrafts((prev) => ({ ...prev, [p.slug]: "" }));
      setStatusMsg(`Saved encrypted configuration for ${p.displayName}.`);
      await loadProviders();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not save provider.");
    } finally {
      setBusySlug(null);
    }
  }

  async function handleTestProvider(slug: string) {
    setBusySlug(slug);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(
        "/api/admin/providers",
        {
          method: "POST",
          body: JSON.stringify({ slug }),
        },
      );
      setStatusMsg(`${slug}: ${res.message}`);
      await loadProviders();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Health test failed.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <section className="rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <KeyRound className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
            AI Provider Router & Encrypted Keys (Free-First)
          </h2>
          <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
            Configure Google Gemini, Groq, OpenRouter, Mistral, Cloudflare Workers AI, NVIDIA, Cohere, and Ollama. Keys are encrypted server-side and never exposed to students.
          </p>
        </div>
      </div>

      {statusMsg && (
        <p className="mt-3 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs text-[var(--cg-text)]">
          {statusMsg}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {providers.map((p) => (
          <div
            key={p.slug}
            className="flex flex-col gap-2 rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-[var(--cg-text)]">
                  {p.displayName}
                </span>
                <span className="ml-2 text-[11px] text-[var(--cg-text-muted)]">
                  ({p.docsHint})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={p.isEnabled}
                    onChange={(e) =>
                      setProviders((prev) =>
                        prev.map((row) =>
                          row.slug === p.slug
                            ? { ...row, isEnabled: e.target.checked }
                            : row,
                        ),
                      )
                    }
                  />
                  <span>Enabled</span>
                </label>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    p.lastHealthStatus === "healthy"
                      ? "bg-[var(--cg-mint-glow)] text-[var(--cg-on-mint)]"
                      : "bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {p.lastHealthStatus}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {p.authType !== "base_url" && (
                <input
                  type="password"
                  value={keyDrafts[p.slug] ?? ""}
                  onChange={(e) =>
                    setKeyDrafts((prev) => ({ ...prev, [p.slug]: e.target.value }))
                  }
                  placeholder={
                    p.hasStoredKey
                      ? "Encrypted key saved (enter new key to rotate)"
                      : `Enter API key for ${p.displayName}`
                  }
                  className="min-w-[220px] flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 text-xs"
                />
              )}
              <button
                type="button"
                disabled={busySlug === p.slug}
                onClick={() => void handleSaveProvider(p)}
                className="rounded-xl bg-[var(--cg-primary)] px-3 py-1.5 font-semibold text-[var(--cg-on-primary)]"
              >
                Save
              </button>
              <button
                type="button"
                disabled={busySlug === p.slug}
                onClick={() => void handleTestProvider(p.slug)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--cg-border)] px-3 py-1.5 font-semibold"
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                Test
              </button>
            </div>
            {p.lastHealthMessage && (
              <p className="text-[11px] text-[var(--cg-text-muted)]">
                {p.lastHealthMessage}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
