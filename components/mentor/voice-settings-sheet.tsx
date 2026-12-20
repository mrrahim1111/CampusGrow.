"use client";

import { Check, Volume2, X } from "lucide-react";
import type { MentorPreferencesData } from "./types";

const VOICE_PERSONAS = [
  {
    id: "Kore" as const,
    name: "Kore",
    subtitle: "Warm, balanced & encouraging study mentor",
    pitch: 1.05,
    rateBoost: 1,
  },
  {
    id: "Puck" as const,
    name: "Puck",
    subtitle: "Crisp, clear & technical for coding sessions",
    pitch: 0.96,
    rateBoost: 1.05,
  },
  {
    id: "Aoede" as const,
    name: "Aoede",
    subtitle: "Calm, measured & thoughtful career guide",
    pitch: 1.0,
    rateBoost: 0.95,
  },
];

const LANGUAGES = [
  { code: "en" as const, label: "English", bcp47: "en-US" },
  { code: "hi" as const, label: "Hindi", bcp47: "hi-IN" },
  { code: "te" as const, label: "Telugu", bcp47: "te-IN" },
  { code: "ur" as const, label: "Urdu", bcp47: "ur-PK" },
];

const SPEEDS = ["0.8x", "1.0x", "1.2x", "1.5x"] as const;

export function VoiceSettingsSheet({
  open,
  onClose,
  preferences,
  onUpdate,
}: {
  open: boolean;
  onClose: () => void;
  preferences: MentorPreferencesData;
  onUpdate: (patch: Partial<MentorPreferencesData>) => Promise<void>;
}) {
  if (!open) return null;

  const previewVoice = async (personaId: "Kore" | "Puck" | "Aoede") => {
    const sample = `Hi! I am ${personaId}, your CampusGrow AI Mentor. Ready to learn together?`;
    const numericSpeed =
      parseFloat(preferences.speakingSpeed.replace("x", "")) || 1.0;
    try {
      const res = await fetch("/api/mentor/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sample, voiceName: personaId }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.playbackRate = Math.min(2, Math.max(0.6, numericSpeed));
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        return;
      }
    } catch {
      // Fallback to SpeechSynthesis
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const persona =
      VOICE_PERSONAS.find((v) => v.id === personaId) ?? VOICE_PERSONAS[0]!;
    const utterance = new SpeechSynthesisUtterance(sample);
    const langObj = LANGUAGES.find((l) => l.code === preferences.voiceLanguage);
    utterance.lang = langObj?.bcp47 ?? "en-US";
    utterance.pitch = persona.pitch;
    utterance.rate = Math.min(2, Math.max(0.5, numericSpeed * persona.rateBoost));
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#101C35]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Voice Settings"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#F5F9F7] shadow-2xl">
        <div className="rounded-t-[28px] border-b border-[#DCE5E2] bg-white px-5 pb-3 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold tracking-tight text-[#101C35]">
              Voice Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voice settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-8">
          <div className="rounded-2xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 text-[12px] text-[#526781]">
            Audio uses <strong className="text-[#101C35]">Whisper / Gemini STT</strong>{" "}
            and <strong className="text-[#101C35]">Gemini Neural Audio</strong>{" "}
            (with automatic browser voice fallback).
          </div>

          {/* Voice Persona Cards */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Mentor Voice Persona
            </h3>
            <div className="space-y-2">
              {VOICE_PERSONAS.map((persona) => {
                const selected = preferences.voiceName === persona.id;
                return (
                  <div
                    key={persona.id}
                    className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                      selected
                        ? "border-[#00A878] bg-white ring-1 ring-[#00A878]/25"
                        : "border-[#DCE5E2] bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void onUpdate({ voiceName: persona.id })}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold ${
                          selected
                            ? "bg-[#101C35] text-[#B8F2D0]"
                            : "bg-[#F5F9F7] text-[#101C35]"
                        }`}
                      >
                        {selected ? <Check className="h-4 w-4" /> : persona.name[0]}
                      </div>
                      <div>
                        <p className="text-[14px] font-bold text-[#101C35]">
                          {persona.name}
                        </p>
                        <p className="text-[11.5px] text-[#64748B]">
                          {persona.subtitle}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => previewVoice(persona.id)}
                      className="flex items-center gap-1 rounded-full border border-[#DCE5E2] bg-[#F5F9F7] px-3 py-1.5 text-[11.5px] font-semibold text-[#101C35] transition hover:border-[#00A878]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#00A878]" />
                      Preview
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Language Pills */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Spoken Language
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGES.map((lang) => {
                const active = preferences.voiceLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => void onUpdate({ voiceLanguage: lang.code })}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-[13px] font-semibold transition ${
                      active
                        ? "border-[#00A878] bg-[#101C35] text-white"
                        : "border-[#DCE5E2] bg-white text-[#101C35]"
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white px-4 py-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[#101C35]">
                  Auto-detect Language
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  Respond in the language you speak
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.autoDetectLanguage}
                onClick={() =>
                  void onUpdate({
                    autoDetectLanguage: !preferences.autoDetectLanguage,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  preferences.autoDetectLanguage ? "bg-[#00A878]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    preferences.autoDetectLanguage ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Speaking Speed */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Speaking Speed
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {SPEEDS.map((spd) => {
                const active = preferences.speakingSpeed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => void onUpdate({ speakingSpeed: spd })}
                    className={`rounded-2xl border py-2 text-[13px] font-bold transition ${
                      active
                        ? "border-[#00A878] bg-[#101C35] text-[#B8F2D0]"
                        : "border-[#DCE5E2] bg-white text-[#101C35]"
                    }`}
                  >
                    {spd}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice Toggles */}
          <div className="space-y-2 rounded-2xl border border-[#DCE5E2] bg-white p-4">
            <div className="flex items-center justify-between pb-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[#101C35]">
                  Concise Voice Mode
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  Short spoken answers optimized for listening
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.conciseVoice}
                onClick={() =>
                  void onUpdate({ conciseVoice: !preferences.conciseVoice })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  preferences.conciseVoice ? "bg-[#00A878]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    preferences.conciseVoice ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3">
              <div>
                <p className="text-[13.5px] font-semibold text-[#101C35]">
                  Live Transcript Display
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  Show text captions while talking
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.autoTranscription}
                onClick={() =>
                  void onUpdate({
                    autoTranscription: !preferences.autoTranscription,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  preferences.autoTranscription ? "bg-[#00A878]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    preferences.autoTranscription ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
