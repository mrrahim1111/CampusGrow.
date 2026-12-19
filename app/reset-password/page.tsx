"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff, Leaf, Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const tokenError = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    tokenError ? "This reset link is invalid or has expired." : null,
  );
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Missing password reset token.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (res.error) {
        setError(res.error.message ?? "Could not reset password.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/sign-in"), 1500);
    } catch {
      setError("Authentication service is unavailable right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-6 w-full rounded-[28px] border border-[#DDF8EC] bg-white p-6 shadow-[0_18px_45px_-18px_rgba(6,43,80,0.18)] sm:p-7">
      <h1 className="text-2xl font-bold text-[#062B50]">Set New Password</h1>
      <p className="mt-1 text-sm text-[#526781]">
        Choose a strong password of at least 8 characters.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </p>
      )}

      {done ? (
        <div className="mt-4 space-y-3">
          <p
            role="status"
            className="rounded-2xl border border-[#B9E4C9] bg-[#DDF8EC] px-3.5 py-2.5 text-xs font-medium text-[#062B50]"
          >
            Password updated! Redirecting to Sign In...
          </p>
          <Link
            href="/sign-in"
            className="inline-block text-xs font-semibold text-[#00A878] hover:underline"
          >
            Go to Sign In →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="flex min-h-[48px] items-center gap-3 rounded-full border border-[#DCE6EE] bg-[#F5F8FA] px-4 focus-within:border-[#00B96B] focus-within:bg-white">
            <Lock className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (8+ characters)"
              className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7E90A4] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="text-[#526781]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex min-h-[48px] items-center gap-3 rounded-full border border-[#DCE6EE] bg-[#F5F8FA] px-4 focus-within:border-[#00B96B] focus-within:bg-white">
            <Lock className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7E90A4] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#00B96B] to-[#00A878] px-5 text-sm font-semibold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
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
        <Suspense
          fallback={
            <div className="mt-6 w-full rounded-[28px] bg-white p-6 text-center text-sm text-[#526781]">
              Loading reset form...
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
        <footer className="mt-6 flex items-center gap-1.5 text-xs font-medium text-[#526781]">
          <Leaf className="h-3.5 w-3.5 text-[#00B96B]" aria-hidden="true" />
          <span>Learn • Build • Grow</span>
        </footer>
      </div>
    </div>
  );
}
