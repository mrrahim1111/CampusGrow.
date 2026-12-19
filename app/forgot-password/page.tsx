"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Leaf, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSentMessage(null);

    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authClient.requestPasswordReset({
        email: trimmed,
        redirectTo: "/reset-password",
      });
      if (res.error) {
        setError(res.error.message ?? "Could not request password reset.");
        return;
      }
      setSentMessage(
        "If an account exists for that email, a password reset link has been generated.",
      );
    } catch {
      setError("Authentication service is unavailable right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#E3F9EE] via-[#F4FCF8] to-[#FFFFFF] px-4 py-8 text-[#062B50]">
      <div className="mx-auto flex w-full max-w-[440px] flex-col items-center">
        <Image
          src="/brand/campusgrow-icon.jpg"
          alt="CampusGrow"
          width={64}
          height={64}
          className="h-16 w-16 rounded-2xl shadow-md"
          priority
        />
        <p className="mt-3 text-xl font-bold tracking-tight">
          <span className="text-[#062B50]">Campus</span>
          <span className="text-[#00B96B]">Grow</span>
        </p>
        <p className="text-xs font-medium text-[#526781]">
          Grow Beyond the Classroom.
        </p>

        <div className="mt-6 w-full rounded-[28px] border border-[#DDF8EC] bg-white p-6 shadow-[0_18px_45px_-18px_rgba(6,43,80,0.18)] sm:p-7">
          <Link
            href="/sign-in"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#00A878] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Sign In
          </Link>

          <h1 className="mt-3 text-2xl font-bold text-[#062B50]">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-[#526781]">
            Enter your student email to receive a password reset link.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          {sentMessage && (
            <p
              role="status"
              className="mt-4 rounded-2xl border border-[#B9E4C9] bg-[#DDF8EC] px-3.5 py-2.5 text-xs font-medium text-[#062B50]"
            >
              {sentMessage}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="sr-only">
                Email address
              </label>
              <div className="flex min-h-[48px] items-center gap-3 rounded-full border border-[#DCE6EE] bg-[#F5F8FA] px-4 focus-within:border-[#00B96B] focus-within:bg-white">
                <Mail className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
                <input
                  id="reset-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7E90A4] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#00B96B] to-[#00A878] px-5 text-sm font-semibold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? "Sending Reset Link..." : "Send Reset Link"}
            </button>
          </form>
        </div>

        <footer className="mt-6 flex items-center gap-1.5 text-xs font-medium text-[#526781]">
          <Leaf className="h-3.5 w-3.5 text-[#00B96B]" aria-hidden="true" />
          <span>Learn • Build • Grow</span>
        </footer>
      </div>
    </div>
  );
}
