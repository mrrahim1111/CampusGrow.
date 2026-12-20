"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AuthForm } from "@/features/auth/auth-form";

const INTRO_VIDEO_SRC = "/brand/campusgrow-intro.mp4";
const FADE_DURATION_MS = 450;
const SAFETY_TIMEOUT_MS = 13_000;

export function IntroSplash() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishingRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  const finishIntro = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setFading(true);

    fadeTimerRef.current = window.setTimeout(() => {
      setHidden(true);
      router.replace("/sign-in");
    }, FADE_DURATION_MS);
  }, [router]);

  useEffect(() => {
    const video = videoRef.current;
    const safetyTimer = window.setTimeout(() => {
      finishIntro();
    }, SAFETY_TIMEOUT_MS);

    if (video) {
      // Enforce zero audio defensively even though the MP4 has no audio track.
      video.defaultMuted = true;
      video.muted = true;
      video.volume = 0;

      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          finishIntro();
        });
      }
    }

    return () => {
      window.clearTimeout(safetyTimer);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [finishIntro]);

  return (
    <>
      <AuthForm mode="sign-in" />

      {!hidden && (
        <div
          aria-label="CampusGrow opening animation"
          className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#EFEDE6] via-[#EAE8E1] to-[#E6E6DE] transition-opacity duration-[450ms] ease-out ${
            fading ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <video
            ref={videoRef}
            src={INTRO_VIDEO_SRC}
            autoPlay
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            controls={false}
            onEnded={finishIntro}
            onError={finishIntro}
            style={{
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
            }}
            className="aspect-[9/16] h-auto max-h-full w-full max-w-[540px] object-contain"
          />

          <button
            type="button"
            onClick={finishIntro}
            className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] rounded-full border border-[#101C35]/10 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[#101C35] shadow-sm backdrop-blur-md transition hover:bg-white"
          >
            Skip
          </button>
        </div>
      )}
    </>
  );
}
