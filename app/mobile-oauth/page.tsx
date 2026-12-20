"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function MobileOAuthPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const provider = params.get("provider");
    if (provider !== "google" && provider !== "github") {
      queueMicrotask(() => setError("Unsupported sign-in provider."));
      return;
    }

    authClient.signIn
      .social({
        provider,
        callbackURL: "/api/auth/mobile-handoff",
      })
      .catch(() => {
        setError(`Could not launch ${provider} sign-in.`);
      });
  }, []);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#F6FAF8] p-6 text-center text-[#062B50]">
      <div className="w-full max-w-xs rounded-[24px] border border-[#DCE5E2] bg-white p-6 shadow-sm">
        {error ? (
          <>
            <p className="text-sm font-bold text-red-600">{error}</p>
            <p className="mt-2 text-xs text-slate-500">
              Close this tab to return to the CampusGrow app.
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-[#00A878]" />
            <p className="text-sm font-semibold">
              Opening secure sign-in...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
