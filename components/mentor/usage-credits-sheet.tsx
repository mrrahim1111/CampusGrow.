"use client";

import { Cpu, FileText, MessageSquare, Mic, Sparkles, X } from "lucide-react";
import type { UsageAndCreditsData } from "./types";

export function UsageCreditsSheet({
  open,
  onClose,
  usage,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  usage: UsageAndCreditsData | null;
  loading: boolean;
}) {
  if (!open) return null;

  const account = usage?.account;
  const pctRemaining = account
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round((account.balance / Math.max(1, account.monthlyAllocation)) * 100),
        ),
      )
    : 100;

  const byFeature = usage?.byFeature ?? { text: 0, voice: 0, attachment: 0 };
  const totalFeature = Math.max(1, byFeature.text + byFeature.voice + byFeature.attachment);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#101C35]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Usage and Credits"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#F5F9F7] shadow-2xl">
        <div className="rounded-t-[28px] border-b border-[#DCE5E2] bg-white px-5 pb-3 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold tracking-tight text-[#101C35]">
              AI Usage &amp; Credits
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close usage sheet"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-8">
          {loading || !account ? (
            <div className="h-40 animate-pulse rounded-[24px] bg-[#101C35]/20" />
          ) : (
            <>
              {/* Hero Navy Credits Card (Matches Stitch) */}
              <div className="relative overflow-hidden rounded-[24px] bg-[#101C35] p-5 text-white shadow-lg">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8F2D0]">
                      CampusGrow Credits
                    </p>
                    <p className="mt-1 text-[34px] font-bold tracking-tight">
                      {account.balance.toLocaleString()}
                    </p>
                    <p className="text-[12px] text-white/70">
                      of {account.monthlyAllocation.toLocaleString()} monthly allocation
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-[#B8F2D0]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                </div>

                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#00A878] transition-all"
                    style={{ width: `${pctRemaining}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-[11.5px] text-white/75">
                  <span>
                    Daily safety: {account.dailyUsed}/{account.dailyLimit} used
                  </span>
                  <span>
                    Resets{" "}
                    {new Date(account.cycleResetAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>

              {/* Usage by Feature */}
              <div className="rounded-[22px] border border-[#DCE5E2] bg-white p-4">
                <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
                  Usage by Feature
                </h3>
                <div className="mt-3 space-y-3">
                  {[
                    {
                      label: "Text Mentor Chat",
                      val: byFeature.text,
                      icon: MessageSquare,
                      color: "bg-[#00A878]",
                    },
                    {
                      label: "Voice Conversations",
                      val: byFeature.voice,
                      icon: Mic,
                      color: "bg-[#101C35]",
                    },
                    {
                      label: "Attachments & PDFs",
                      val: byFeature.attachment,
                      icon: FileText,
                      color: "bg-[#38BDF8]",
                    },
                  ].map((item) => {
                    const pct = Math.round((item.val / totalFeature) * 100);
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="flex items-center gap-1.5 font-semibold text-[#101C35]">
                            <Icon className="h-3.5 w-3.5 text-[#00A878]" />
                            {item.label}
                          </span>
                          <span className="font-bold text-[#526781]">
                            {item.val} credits
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${item.val === 0 ? 0 : Math.max(6, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Model Usage Grid */}
              {(usage?.byModel?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Model Activity
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    {usage!.byModel.slice(0, 4).map((m) => (
                      <div
                        key={`${m.providerSlug}:${m.modelId}`}
                        className="rounded-2xl border border-[#DCE5E2] bg-white p-3"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#00A878]">
                          <Cpu className="h-3 w-3" />
                          {m.providerSlug}
                        </div>
                        <p className="mt-1 truncate text-[12.5px] font-bold text-[#101C35]">
                          {m.modelId}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {m.requests} {m.requests === 1 ? "turn" : "turns"} • {m.credits} cr
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Credit Activity */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Credit History
                </h3>
                <div className="divide-y divide-[#F1F5F9] rounded-2xl border border-[#DCE5E2] bg-white">
                  {usage!.transactions.length === 0 ? (
                    <p className="p-4 text-center text-[12.5px] text-[#64748B]">
                      No credit transactions yet.
                    </p>
                  ) : (
                    usage!.transactions.slice(0, 12).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between px-3.5 py-2.5"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-[12.5px] font-semibold text-[#101C35]">
                            {tx.description}
                          </p>
                          <p className="text-[10.5px] text-[#64748B]">
                            {tx.modelId ? `${tx.modelId} • ` : ""}
                            {new Date(tx.createdAt).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-[12.5px] font-bold ${
                            tx.delta >= 0 ? "text-[#00A878]" : "text-[#101C35]"
                          }`}
                        >
                          {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
