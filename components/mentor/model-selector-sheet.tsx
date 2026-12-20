"use client";

import {
  Check,
  Code2,
  Cpu,
  Eye,
  FileText,
  Mic,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { MentorModelOption } from "./types";

const CATEGORY_TABS = [
  { id: "all", label: "All Models" },
  { id: "recommended", label: "Recommended" },
  { id: "fast", label: "Fast" },
  { id: "reasoning", label: "Reasoning" },
  { id: "coding", label: "Coding" },
  { id: "multimodal", label: "Vision" },
  { id: "voice", label: "Voice" },
] as const;

export function ModelSelectorSheet({
  open,
  onClose,
  models,
  selectedProvider,
  selectedModelId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  models: MentorModelOption[];
  selectedProvider: string | null;
  selectedModelId: string | null;
  onSelect: (model: MentorModelOption) => void;
}) {
  const [filter, setFilter] = useState<string>("all");

  const filteredModels = useMemo(() => {
    if (filter === "all") return models;
    if (filter === "multimodal") {
      return models.filter(
        (m) => m.supportsVision || m.categoryTags.includes("multimodal"),
      );
    }
    if (filter === "voice") {
      return models.filter((m) => m.supportsVoice || m.categoryTags.includes("voice"));
    }
    return models.filter((m) => m.categoryTags.includes(filter));
  }, [models, filter]);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { providerDisplayName: string; items: MentorModelOption[] }
    >();
    for (const m of filteredModels) {
      const group = map.get(m.providerSlug) ?? {
        providerDisplayName: m.providerDisplayName,
        items: [],
      };
      group.items.push(m);
      map.set(m.providerSlug, group);
    }
    return Array.from(map.entries());
  }, [filteredModels]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#101C35]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose AI Model"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex max-h-[85vh] w-full max-w-md flex-col rounded-t-[28px] bg-white shadow-2xl">
        {/* Handle + Header */}
        <div className="flex flex-col items-center border-b border-[#F1F5F9] px-5 pb-3 pt-2.5">
          <div className="mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
          <div className="flex w-full items-center justify-between">
            <div>
              <h2 className="text-[17px] font-bold tracking-tight text-[#101C35]">
                Choose AI Model
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Only configured &amp; live providers appear below
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close model selector"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35] transition hover:bg-[#E2EFE9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Pills */}
          <div className="mt-3 flex w-full gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORY_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    active
                      ? "bg-[#101C35] text-white shadow-sm"
                      : "border border-[#DCE5E2] bg-[#F6FAF8] text-[#334155] hover:border-[#00A878]/40"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Model List */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {grouped.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-5 text-center text-[13px] text-[#64748B]">
              No configured models match this filter.
            </div>
          ) : (
            grouped.map(([slug, group]) => (
              <section key={slug} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    {group.providerDisplayName}
                  </h3>
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#00A878]">
                    Connected
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.items.map((model) => {
                    const isSelected =
                      model.providerSlug === selectedProvider &&
                      model.modelId === selectedModelId;

                    return (
                      <button
                        key={`${model.providerSlug}:${model.modelId}`}
                        type="button"
                        onClick={() => {
                          onSelect(model);
                          onClose();
                        }}
                        className={`flex w-full items-start gap-3 rounded-[20px] border p-3.5 text-left transition ${
                          isSelected
                            ? "border-[#00A878] bg-[#F5F9F7] ring-1 ring-[#00A878]/30"
                            : "border-[#E2E8F0] bg-white hover:border-[#00A878]/50"
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                            isSelected
                              ? "bg-[#101C35] text-[#B8F2D0]"
                              : "bg-[#F5F9F7] text-[#101C35]"
                          }`}
                        >
                          <Sparkles className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14px] font-bold text-[#101C35]">
                              {model.displayName}
                            </span>
                            {model.recommended && (
                              <span className="rounded-full bg-[#101C35] px-2 py-0.5 text-[10px] font-bold text-[#B8F2D0]">
                                Recommended
                              </span>
                            )}
                            {model.isFreeTier && (
                              <span className="rounded-full bg-[#DDF8EC] px-2 py-0.5 text-[10px] font-bold text-[#00875A]">
                                Free Tier
                              </span>
                            )}
                          </div>

                          <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#526781]">
                            {model.description}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-medium text-[#475569]">
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-1.5 py-0.5">
                              <Cpu className="h-3 w-3 text-[#00A878]" />
                              {Math.round(model.contextWindow / 1000)}K ctx
                            </span>
                            {model.supportsVision && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[#065F46]">
                                <Eye className="h-3 w-3" />
                                Vision
                              </span>
                            )}
                            {model.supportsFiles && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-1.5 py-0.5">
                                <FileText className="h-3 w-3" />
                                Files
                              </span>
                            )}
                            {model.supportsVoice && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[#065F46]">
                                <Mic className="h-3 w-3" />
                                Voice
                              </span>
                            )}
                            {model.categoryTags.includes("coding") && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-1.5 py-0.5">
                                <Code2 className="h-3 w-3" />
                                Coding
                              </span>
                            )}
                            {model.supportsStreaming && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-1.5 py-0.5">
                                <Zap className="h-3 w-3 text-[#00A878]" />
                                Stream
                              </span>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00A878] text-white">
                            <Check className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
