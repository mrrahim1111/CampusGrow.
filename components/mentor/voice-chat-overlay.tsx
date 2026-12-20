"use client";

import {
  ChevronLeft,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MentorPreferencesData } from "./types";

export type VoiceSessionState =
  | "connecting"
  | "listening"
  | "processing"
  | "thinking"
  | "speaking"
  | "muted"
  | "reconnecting"
  | "connection_lost"
  | "ended";

const LANG_BCP47: Record<string, string> = {
  en: "en-US",
  hi: "hi-IN",
  te: "te-IN",
  ur: "ur-PK",
};

const STATE_META: Record<
  VoiceSessionState,
  { label: string; dotColor: string; subtitle: string }
> = {
  connecting: {
    label: "Connecting...",
    dotColor: "bg-amber-400 animate-pulse",
    subtitle: "Preparing microphone & AI session",
  },
  listening: {
    label: "Listening",
    dotColor: "bg-[#00A878] animate-pulse",
    subtitle: "Speak naturally, then tap Send Turn or Mute",
  },
  processing: {
    label: "Processing Audio...",
    dotColor: "bg-sky-500 animate-pulse",
    subtitle: "Transcribing speech securely",
  },
  thinking: {
    label: "AI Mentor Thinking...",
    dotColor: "bg-[#00A878] animate-ping",
    subtitle: "Crafting concise spoken answer",
  },
  speaking: {
    label: "Speaking",
    dotColor: "bg-[#101C35] animate-pulse",
    subtitle: "Tap orb or Interrupt anytime to talk",
  },
  muted: {
    label: "Muted",
    dotColor: "bg-slate-400",
    subtitle: "Microphone paused — tap mic to resume",
  },
  reconnecting: {
    label: "Reconnecting...",
    dotColor: "bg-amber-500 animate-pulse",
    subtitle: "Restoring voice pipeline",
  },
  connection_lost: {
    label: "Connection Lost",
    dotColor: "bg-red-500",
    subtitle: "Tap Retry or type below to continue",
  },
  ended: {
    label: "Session Ended",
    dotColor: "bg-slate-500",
    subtitle: "Voice transcript saved to your chat history",
  },
};

export function VoiceChatOverlay({
  open,
  onClose,
  onOpenSettings,
  conversationId,
  onConversationSync,
  preferences,
  selectedProvider,
  selectedModelId,
}: {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  conversationId: string | null;
  onConversationSync: (conversationId: string) => void;
  preferences: MentorPreferencesData;
  selectedProvider: string | null;
  selectedModelId: string | null;
}) {
  const [voiceState, setVoiceState] = useState<VoiceSessionState>("connecting");
  const [userTranscript, setUserTranscript] = useState<string>("");
  const [aiTranscript, setAiTranscript] = useState<string>("");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [fallbackInput, setFallbackInput] = useState<string>("");
  const [localConvId, setLocalConvId] = useState<string | null>(null);
  const activeConvId = localConvId ?? conversationId;

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const speechRecRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const stopSpeechPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const cleanupHardware = useCallback(() => {
    stopSpeechPlayback();
    abortControllerRef.current?.abort();
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    try {
      speechRecRef.current?.stop();
    } catch {
      // Ignore already stopped speech recognition
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore recorder stop error
      }
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
  }, [stopSpeechPlayback]);

  const speakReply = useCallback(
    async (text: string) => {
      stopSpeechPlayback();
      const baseRate = parseFloat(preferences.speakingSpeed.replace("x", "")) || 1.0;

      // Try server Gemini Neural TTS first (Kore / Puck / Aoede WAV)
      try {
        setVoiceState("speaking");
        const ttsRes = await fetch("/api/mentor/voice/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            voiceName: preferences.voiceName,
          }),
        });
        if (ttsRes.ok) {
          const blob = await ttsRes.blob();
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          const audio = new Audio(url);
          audio.playbackRate = Math.min(1.8, Math.max(0.6, baseRate));
          audioElRef.current = audio;
          audio.onended = () => {
            stopSpeechPlayback();
            setVoiceState("muted");
          };
          audio.onerror = () => {
            stopSpeechPlayback();
            setVoiceState("muted");
          };
          await audio.play();
          return;
        }
      } catch {
        // Fallback smoothly to browser SpeechSynthesis
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceState("muted");
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANG_BCP47[preferences.voiceLanguage] ?? "en-US";
      utterance.rate = Math.min(1.8, Math.max(0.6, baseRate));
      utterance.pitch =
        preferences.voiceName === "Kore"
          ? 1.05
          : preferences.voiceName === "Puck"
            ? 0.96
            : 1.0;
      utterance.onstart = () => setVoiceState("speaking");
      utterance.onend = () => setVoiceState("muted");
      utterance.onerror = () => setVoiceState("muted");
      window.speechSynthesis.speak(utterance);
    },
    [
      preferences.speakingSpeed,
      preferences.voiceLanguage,
      preferences.voiceName,
      stopSpeechPlayback,
    ],
  );

  const startListening = useCallback(async () => {
    setErrorBanner(null);
    stopSpeechPlayback();
    setVoiceState("connecting");
    chunksRef.current = [];

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setVoiceState("connection_lost");
      setErrorBanner(
        "Microphone API is unavailable in this browser. You can still type a spoken turn below.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Real Web Audio RMS visualizer
      const AudioCtx = window.AudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length);
          setAudioLevel(Math.min(1, avg / 70));
          animFrameRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      if (typeof MediaRecorder !== "undefined") {
        const recorder = new MediaRecorder(stream);
        recorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.start(250);
      }

      // Live Web Speech preview if browser supports it
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = LANG_BCP47[preferences.voiceLanguage] ?? "en-US";
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          rec.onresult = (event: any) => {
            let finalText = "";
            for (let i = 0; i < event.results.length; i += 1) {
              finalText += event.results[i][0].transcript + " ";
            }
            if (finalText.trim()) setUserTranscript(finalText.trim());
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Live interim STT is optional; MediaRecorder handles real Whisper/Gemini STT
        }
      }

      setVoiceState("listening");
    } catch (err) {
      setVoiceState("connection_lost");
      setErrorBanner(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone permission was denied. Enable mic access in site settings or type below."
          : "Could not access microphone.",
      );
    }
  }, [preferences.voiceLanguage, stopSpeechPlayback]);

  useEffect(() => {
    if (!open) {
      cleanupHardware();
      return;
    }
    const timer = setTimeout(() => {
      void startListening();
    }, 0);
    return () => {
      clearTimeout(timer);
      cleanupHardware();
    };
  }, [open, startListening, cleanupHardware]);

  const submitVoiceTurn = async (explicitText?: string) => {
    setErrorBanner(null);
    const livePreview = (explicitText ?? userTranscript).trim();
    const audioBlob =
      chunksRef.current.length > 0
        ? new Blob(chunksRef.current, { type: "audio/webm" })
        : null;

    // Pause active recording for this turn
    cleanupHardware();
    setVoiceState("processing");

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setTimeout(() => {
        setVoiceState((prev) => (prev === "processing" ? "thinking" : prev));
      }, 450);

      let res: Response;
      if (audioBlob && audioBlob.size > 0 && !explicitText) {
        const fd = new FormData();
        fd.append("audio", audioBlob, "voice-turn.webm");
        if (livePreview) fd.append("transcriptText", livePreview);
        if (activeConvId) fd.append("conversationId", activeConvId);
        fd.append("language", preferences.voiceLanguage);
        if (selectedProvider) fd.append("providerSlug", selectedProvider);
        if (selectedModelId) fd.append("modelId", selectedModelId);
        res = await fetch("/api/mentor/voice", {
          method: "POST",
          body: fd,
          signal: controller.signal,
        });
      } else {
        if (!livePreview) {
          setVoiceState("muted");
          return;
        }
        res = await fetch("/api/mentor/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcriptText: livePreview,
            conversationId: activeConvId ?? undefined,
            language: preferences.voiceLanguage,
            providerSlug: selectedProvider ?? undefined,
            modelId: selectedModelId ?? undefined,
          }),
          signal: controller.signal,
        });
      }

      const json = (await res.json()) as {
        conversationId?: string | null;
        transcript?: string;
        reply?: string;
        error?: { message?: string };
      };

      if (!res.ok || !json.reply) {
        throw new Error(json.error?.message ?? "Voice turn failed.");
      }

      if (json.conversationId) {
        setLocalConvId(json.conversationId);
        onConversationSync(json.conversationId);
      }
      if (json.transcript) setUserTranscript(json.transcript);
      setAiTranscript(json.reply);
      void speakReply(json.reply);
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setVoiceState("muted");
        return;
      }
      setVoiceState("connection_lost");
      setErrorBanner(
        err instanceof Error ? err.message : "Voice connection error.",
      );
    }
  };

  if (!open) return null;

  const meta = STATE_META[voiceState];
  const waveScale =
    voiceState === "listening"
      ? 0.35 + audioLevel * 0.65
      : voiceState === "speaking"
        ? 0.8
        : voiceState === "thinking" || voiceState === "processing"
          ? 0.55
          : 0.2;

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col justify-between bg-[#F5F9F7] text-[#101C35]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Mentor Voice Chat"
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-4 pb-2 pt-4">
        <button
          type="button"
          onClick={() => {
            cleanupHardware();
            onClose();
          }}
          aria-label="Back to text chat"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-xs"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 rounded-full border border-[#DCE5E2] bg-white px-3.5 py-1 shadow-xs">
            <span className={`h-2 w-2 rounded-full ${meta.dotColor}`} />
            <span className="text-[12.5px] font-bold text-[#101C35]">
              {meta.label}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-medium text-[#526781]">
            {preferences.voiceName} • {preferences.voiceLanguage.toUpperCase()} •{" "}
            {preferences.speakingSpeed}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open voice settings"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-xs"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </header>

      {/* Center Animated Voice Orb + Transcript */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 overflow-y-auto px-5 py-3">
        <button
          type="button"
          onClick={() => {
            if (voiceState === "speaking") {
              stopSpeechPlayback();
              void startListening();
            } else if (voiceState === "listening") {
              void submitVoiceTurn();
            } else {
              void startListening();
            }
          }}
          aria-label="AI Voice Orb"
          className="relative flex h-44 w-44 items-center justify-center rounded-full focus:outline-none"
        >
          <span
            className="absolute inset-0 rounded-full bg-[#B8F2D0]/60 transition-transform duration-150"
            style={{ transform: `scale(${1 + waveScale * 0.22})` }}
          />
          <span
            className="absolute inset-3 rounded-full bg-[#00A878]/25 transition-transform duration-150"
            style={{ transform: `scale(${1 + waveScale * 0.14})` }}
          />
          <div className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#101C35] via-[#0B3B3C] to-[#00A878] text-white shadow-xl">
            {/* 5 Animated Wave Bars */}
            <div className="flex h-8 items-center gap-1.5">
              {[0.55, 0.9, 1, 0.8, 0.5].map((mult, idx) => (
                <span
                  key={idx}
                  className="w-1.5 rounded-full bg-[#B8F2D0] transition-all duration-150"
                  style={{
                    height: `${Math.round(8 + waveScale * mult * 24)}px`,
                  }}
                />
              ))}
            </div>
          </div>
        </button>

        <p className="text-center text-[12.5px] font-medium text-[#526781]">
          {meta.subtitle}
        </p>

        {errorBanner && (
          <div className="w-full rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-center text-[12px] font-medium text-red-700">
            {errorBanner}
          </div>
        )}

        {/* Transcript Cards */}
        {preferences.autoTranscription && (
          <div className="w-full space-y-2.5">
            {userTranscript && (
              <div className="rounded-2xl border border-[#DCE5E2] bg-white p-3.5 shadow-xs">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
                  You
                </p>
                <p className="mt-1 text-[13.5px] leading-snug text-[#101C35]">
                  {userTranscript}
                </p>
              </div>
            )}

            {aiTranscript && (
              <div className="rounded-2xl border border-[#00A878]/30 bg-white p-3.5 shadow-xs">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#00A878]">
                  AI Mentor
                </p>
                <p className="mt-1 text-[13.5px] leading-snug text-[#101C35]">
                  {aiTranscript}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Optional Quick Spoken Fallback / Prompt Input */}
        <div className="flex w-full items-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white px-3 py-2">
          <input
            type="text"
            value={fallbackInput}
            onChange={(e) => setFallbackInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && fallbackInput.trim()) {
                const txt = fallbackInput.trim();
                setFallbackInput("");
                setUserTranscript(txt);
                void submitVoiceTurn(txt);
              }
            }}
            placeholder="Or type a prompt for AI to speak..."
            className="w-full bg-transparent text-[13px] text-[#101C35] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (!fallbackInput.trim()) return;
              const txt = fallbackInput.trim();
              setFallbackInput("");
              setUserTranscript(txt);
              void submitVoiceTurn(txt);
            }}
            aria-label="Send spoken text turn"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#101C35] text-white"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="mx-auto flex w-full max-w-md items-center justify-center gap-5 px-6 pb-8 pt-3">
        <button
          type="button"
          onClick={() => {
            if (voiceState === "speaking") {
              stopSpeechPlayback();
              void startListening();
            } else {
              stopSpeechPlayback();
              setVoiceState("muted");
            }
          }}
          aria-label={voiceState === "speaking" ? "Interrupt AI speech" : "Mute audio"}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#DCE5E2] bg-white text-[#101C35] shadow-sm"
        >
          {voiceState === "speaking" ? (
            <Volume2 className="h-5 w-5 text-[#00A878]" />
          ) : (
            <VolumeX className="h-5 w-5 text-[#64748B]" />
          )}
        </button>

        {voiceState === "listening" ? (
          <button
            type="button"
            onClick={() => void submitVoiceTurn()}
            aria-label="Send voice turn"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-[#00A878] text-white shadow-lg ring-4 ring-[#B8F2D0] transition active:scale-95"
          >
            <Mic className="h-7 w-7 animate-pulse" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startListening()}
            aria-label="Start listening"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-[#101C35] text-white shadow-lg transition active:scale-95"
          >
            <MicOff className="h-6 w-6 text-[#B8F2D0]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            cleanupHardware();
            setVoiceState("ended");
            setTimeout(() => onClose(), 200);
          }}
          aria-label="End voice session"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </footer>
    </div>
  );
}
