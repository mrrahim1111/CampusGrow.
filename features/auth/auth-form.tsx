"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Code2,
  Compass,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Sparkles,
  TrendingUp,
  User,
  UserPlus,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { validateAuthForm } from "./validation";

interface ConfiguredProviders {
  google: boolean;
  github: boolean;
  microsoft: boolean;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.12A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.26A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.26V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.12c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4 shrink-0 text-[#062B50]"
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12a12 12 0 0 0 8.21 11.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

const featureHighlights = [
  { icon: Compass, labelTop: "Explore", labelBottom: "Careers" },
  { icon: BookOpen, labelTop: "Learn", labelBottom: "Skills" },
  { icon: Code2, labelTop: "Build", labelBottom: "Projects" },
  { icon: TrendingUp, labelTop: "Track", labelBottom: "Progress" },
];

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [providers, setProviders] = useState<ConfiguredProviders>({
    google: false,
    github: false,
    microsoft: false,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/providers")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers?: ConfiguredProviders } | null) => {
        if (active && data?.providers) {
          setProviders(data.providers);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validation = validateAuthForm({ mode, name, email, password });
    setFieldErrors(validation.fieldErrors);
    if (!validation.valid) {
      setError(validation.summary ?? "Please check your inputs.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "sign-up") {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim(),
          callbackURL: "/onboarding",
        });
        if (res.error) {
          setError(res.error.message ?? "Could not create account.");
          return;
        }
        router.push("/onboarding");
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
          rememberMe,
          callbackURL: "/onboarding",
        });
        if (res.error) {
          setError(res.error.message ?? "Invalid email or password.");
          return;
        }
        const profileRes = await fetch("/api/profile").catch(() => null);
        const profileData = profileRes?.ok
          ? ((await profileRes.json().catch(() => null)) as {
              profile?: { onboardingStep?: string } | null;
            } | null)
          : null;

        if (
          !profileData?.profile ||
          profileData.profile.onboardingStep !== "completed"
        ) {
          router.push("/onboarding");
        } else {
          router.push("/dashboard");
        }
      }
    } catch {
      setError("Authentication service is unavailable. Check database setup.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOAuth(provider: "google" | "github" | "microsoft") {
    setError(null);
    if (!providers[provider]) {
      const label =
        provider === "google"
          ? "Google"
          : provider === "github"
            ? "GitHub"
            : "Microsoft";
      setError(
        `${label} sign-in is not configured in this environment yet. Use email & password or another configured provider.`,
      );
      return;
    }

    try {
      await authClient.signIn.social({
        provider,
        callbackURL: "/onboarding",
      });
    } catch {
      setError(`Could not start ${provider} sign-in.`);
    }
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-[#DDF8EC] text-[#062B50]">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col bg-gradient-to-b from-[#E5FBF0] via-[#F2FCF7] to-[#DDF8EC] shadow-2xl">
        {/* A. Branding Section */}
        <section className="relative z-10 flex flex-col items-center px-5 pt-[max(1.25rem,env(safe-area-inset-top))] text-center">
          <Image
            src="/brand/campusgrow-icon.jpg"
            alt="CampusGrow logo"
            width={80}
            height={80}
            className="h-[78px] w-[78px] rounded-[20px] shadow-[0_12px_26px_-8px_rgba(6,43,80,0.35)]"
            priority
          />
          <p className="mt-2.5 text-[28px] font-extrabold leading-none tracking-tight">
            <span className="text-[#062B50]">Campus</span>
            <span className="text-[#00B96B]">Grow</span>
          </p>
          <p className="mt-1 text-xs font-semibold text-[#062B50]">
            Grow Beyond the Classroom.
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#00B96B]/60" />
            <Leaf className="h-3.5 w-3.5 text-[#00B96B]" aria-hidden="true" />
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#00B96B]/60" />
          </div>
          <p className="mt-1.5 max-w-[270px] text-[12px] leading-snug text-[#526781]">
            Your personal learning companion for your engineering journey.
          </p>
        </section>

        {/* B & C. Scenic Hero Illustration with Overlaid Feature Pills & AI Mentor Speech Bubble */}
        <section
          aria-label="CampusGrow visual overview and AI Mentor introduction"
          className="relative -mt-2 h-[245px] w-full overflow-hidden sm:h-[265px]"
        >
          <Image
            src="/brand/login-hero-scene.jpg"
            alt="Engineering student looking toward the CampusGrow campus alongside the AI Mentor"
            fill
            sizes="(max-width: 440px) 100vw, 440px"
            className="object-cover object-center"
            priority
          />

          {/* Soft mint top fade so header blends seamlessly into sky */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#EDFDF5] via-[#EDFDF5]/60 to-transparent"
          />

          {/* Left floating feature highlight pills */}
          <div className="relative z-10 flex h-full flex-col justify-center gap-2 pl-3 pb-5">
            {featureHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={`${item.labelTop}-${item.labelBottom}`}
                  className="inline-flex w-fit items-center gap-2 rounded-full bg-white/92 py-1 pl-1.5 pr-3 shadow-[0_6px_16px_-4px_rgba(6,43,80,0.2)] backdrop-blur-xs"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DDF8EC] text-[#00A878]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col text-[10px] font-bold leading-[1.1] text-[#062B50]">
                    <span>{item.labelTop}</span>
                    <span>{item.labelBottom}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right floating AI Mentor speech bubble above the waving robot */}
          <div className="pointer-events-none absolute right-3 top-6 z-10 animate-[cg-float_4s_ease-in-out_infinite] motion-reduce:animate-none">
            <div className="relative rounded-2xl border border-[#00B96B]/40 bg-gradient-to-br from-[#062B50] via-[#0B3D5E] to-[#0E6A58] px-3.5 py-2 text-center text-white shadow-[0_10px_24px_-6px_rgba(6,43,80,0.45)]">
              <p className="flex items-center justify-center gap-1 text-[10px] font-medium text-[#DDF8EC]">
                <Sparkles className="h-3 w-3 text-[#75C99A]" aria-hidden="true" />
                <span>Meet Your</span>
              </p>
              <p className="text-xs font-extrabold tracking-tight text-white">
                AI Mentor
              </p>
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 right-8 h-3 w-3 rotate-45 bg-[#0C555B]"
              />
            </div>
          </div>
        </section>

        {/* D. Overlapping White Login Card */}
        <section className="relative z-20 -mt-6 flex-1 rounded-t-[32px] bg-white px-6 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-10px_32px_-12px_rgba(6,43,80,0.18)]">
          <div className="text-center">
            <h1 className="text-[26px] font-extrabold tracking-tight">
              {mode === "sign-up" ? (
                <>
                  <span className="text-[#062B50]">Create </span>
                  <span className="text-[#00B96B]">Account!</span>
                </>
              ) : (
                <>
                  <span className="text-[#062B50]">Welcome </span>
                  <span className="text-[#00B96B]">Back!</span>
                </>
              )}
            </h1>
            <p className="mt-0.5 text-xs text-[#526781]">
              {mode === "sign-up"
                ? "Create your account to start your learning journey."
                : "Sign in to continue your learning journey."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
            {mode === "sign-up" && (
              <div>
                <label htmlFor="auth-name" className="sr-only">
                  Full name
                </label>
                <div
                  className={`flex min-h-[48px] items-center gap-3 rounded-full border bg-[#EEF2F5] px-4 transition-colors focus-within:bg-white ${
                    fieldErrors.name
                      ? "border-red-400"
                      : "border-transparent focus-within:border-[#00B96B]"
                  }`}
                >
                  <User className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7A8C9E] focus:outline-none"
                  />
                </div>
                {fieldErrors.name && (
                  <p className="mt-1 pl-3 text-[11px] font-medium text-red-600">
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="sr-only">
                Email address
              </label>
              <div
                className={`flex min-h-[48px] items-center gap-3 rounded-full border bg-[#EEF2F5] px-4 transition-colors focus-within:bg-white ${
                  fieldErrors.email
                    ? "border-red-400"
                    : "border-transparent focus-within:border-[#00B96B]"
                }`}
              >
                <Mail className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7A8C9E] focus:outline-none"
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 pl-3 text-[11px] font-medium text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="auth-password" className="sr-only">
                Password
              </label>
              <div
                className={`flex min-h-[48px] items-center gap-3 rounded-full border bg-[#EEF2F5] px-4 transition-colors focus-within:bg-white ${
                  fieldErrors.password
                    ? "border-red-400"
                    : "border-transparent focus-within:border-[#00B96B]"
                }`}
              >
                <Lock className="h-4 w-4 shrink-0 text-[#526781]" aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "sign-up" ? "new-password" : "current-password"
                  }
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-sm text-[#062B50] placeholder:text-[#7A8C9E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#526781] hover:bg-[#DFE6EC]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 pl-3 text-[11px] font-medium text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {mode === "sign-in" && (
              <div className="flex items-center justify-between px-1 text-xs">
                <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-[#062B50]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD8E2] accent-[#00B96B]"
                  />
                  <span>Remember me</span>
                </label>
                <Link
                  href="/forgot-password"
                  className="inline-flex min-h-[36px] items-center font-semibold text-[#00A878] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            )}

            {/* E. Emerald Gradient Sign In Pill */}
            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#00C471] to-[#009E6D] px-6 text-base font-bold text-white shadow-[0_12px_26px_-8px_rgba(0,185,107,0.75)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>
                    {mode === "sign-up" ? "Creating Account..." : "Signing In..."}
                  </span>
                </>
              ) : (
                <>
                  {mode === "sign-up" ? (
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{mode === "sign-up" ? "Create Account" : "Sign In"}</span>
                </>
              )}
            </button>
          </form>

          {/* F. Social Authentication */}
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5EDF2]" />
            <span className="text-xs text-[#526781]">or continue with</span>
            <div className="h-px flex-1 bg-[#E5EDF2]" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              aria-label="Continue with Google"
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-semibold shadow-2xs transition-colors ${
                providers.google
                  ? "border-[#DCE6EE] bg-white text-[#062B50] hover:bg-[#F5F8FA]"
                  : "border-[#E6EDF2] bg-white text-[#526781] hover:bg-[#F8FAFC]"
              }`}
            >
              <GoogleIcon />
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              aria-label="Continue with GitHub"
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-semibold shadow-2xs transition-colors ${
                providers.github
                  ? "border-[#DCE6EE] bg-white text-[#062B50] hover:bg-[#F5F8FA]"
                  : "border-[#E6EDF2] bg-white text-[#526781] hover:bg-[#F8FAFC]"
              }`}
            >
              <GitHubIcon />
              <span>GitHub</span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("microsoft")}
              aria-label="Continue with Microsoft"
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-semibold shadow-2xs transition-colors ${
                providers.microsoft
                  ? "border-[#DCE6EE] bg-white text-[#062B50] hover:bg-[#F5F8FA]"
                  : "border-[#E6EDF2] bg-white text-[#526781] hover:bg-[#F8FAFC]"
              }`}
            >
              <MicrosoftIcon />
              <span>Microsoft</span>
            </button>
          </div>

          {/* G. Account Creation / Sign-In Navigation */}
          <p className="mt-4 text-center text-xs text-[#526781]">
            {mode === "sign-up" ? (
              <>
                Already have an account?{" "}
                <Link
                  href="/sign-in"
                  className="font-semibold text-[#00A878] hover:underline"
                >
                  Sign In
                </Link>
              </>
            ) : (
              <>
                Don&apos;t have an account?{" "}
                <Link
                  href="/sign-up"
                  className="font-semibold text-[#00A878] hover:underline"
                >
                  Create your account
                </Link>
              </>
            )}
          </p>

          {/* H. Footer */}
          <footer className="mt-5 flex flex-col items-center gap-1 border-t border-[#EDF5F0] pt-3 text-center">
            <div className="flex items-center gap-2">
              <span className="h-px w-8 bg-[#00B96B]/40" />
              <Leaf className="h-3.5 w-3.5 text-[#00B96B]" aria-hidden="true" />
              <span className="h-px w-8 bg-[#00B96B]/40" />
            </div>
            <p className="text-[11px] font-semibold tracking-wide text-[#526781]">
              Learn • Build • Grow
            </p>
          </footer>
        </section>
      </div>
    </div>
  );
}
