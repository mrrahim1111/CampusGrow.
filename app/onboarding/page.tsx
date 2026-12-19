"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Compass, Search, Sparkles } from "lucide-react";
import { FloatingNav } from "@/components/navigation/floating-nav";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";
import { calculateAgeFromDob, MINIMUM_STUDENT_AGE } from "@/lib/validation/age";

interface RoleItem {
  id: string;
  slug: string;
  title: string;
  family: string;
  summary: string;
  skills: Array<{ slug: string; name: string; importance: string }>;
}

interface RoleSuggestion {
  roleSlug: string;
  roleTitle: string;
  score: number;
  reasons: string[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<"profile" | "role">("profile");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [branch, setBranch] = useState("");
  const [college, setCollege] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [semester, setSemester] = useState(1);

  // Role selection & discovery
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [roleQuery, setRoleQuery] = useState("");
  const [showDiscovery, setShowDiscovery] = useState(false);
  const [interestsInput, setInterestsInput] = useState("apis, databases, web");
  const [goalsInput, setGoalsInput] = useState("build software projects");
  const [activitiesInput, setActivitiesInput] = useState("coding, debugging");
  const [workStyle, setWorkStyle] = useState<"builder" | "systems" | "analytical" | "security" | "research">("builder");
  const [consentToRetain, setConsentToRetain] = useState(true);
  const [suggestions, setSuggestions] = useState<RoleSuggestion[]>([]);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [profileRes, rolesRes] = await Promise.all([
          apiFetch<{
            profile: {
              fullName: string;
              dateOfBirth: string;
              branch: string;
              college: string;
              yearOfStudy: number;
              semester: number;
              onboardingStep: string;
            } | null;
            account: { email: string; name: string };
          }>("/api/profile"),
          apiFetch<{ roles: RoleItem[] }>("/api/roles"),
        ]);

        if (!active) return;
        if (profileRes.profile?.onboardingStep === "completed") {
          router.replace("/dashboard");
          return;
        }
        setEmail(profileRes.account.email);
        setFullName(profileRes.profile?.fullName ?? profileRes.account.name ?? "");
        setDateOfBirth(profileRes.profile?.dateOfBirth ?? "");
        setBranch(profileRes.profile?.branch ?? "");
        setCollege(profileRes.profile?.college ?? "");
        setYearOfStudy(profileRes.profile?.yearOfStudy ?? 1);
        setSemester(profileRes.profile?.semester ?? 1);
        if (profileRes.profile?.onboardingStep === "role") {
          setStep("role");
        }
        setRoles(rolesRes.roles);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Sign in to complete your onboarding.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [router]);

  const derivedAge = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
    try {
      return calculateAgeFromDob(dateOfBirth);
    } catch {
      return null;
    }
  }, [dateOfBirth]);

  const filteredRoles = useMemo(() => {
    const q = roleQuery.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.family.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q),
    );
  }, [roles, roleQuery]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiFetch("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName,
          dateOfBirth,
          branch,
          college,
          yearOfStudy: Number(yearOfStudy),
          semester: Number(semester),
        }),
      });
      setStep("role");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRunDiscovery(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ suggestions: RoleSuggestion[] }>(
        "/api/roles/discover",
        {
          method: "POST",
          body: JSON.stringify({
            interests: interestsInput.split(",").map((s) => s.trim()).filter(Boolean),
            goals: goalsInput.split(",").map((s) => s.trim()).filter(Boolean),
            preferredActivities: activitiesInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            workStyle,
            consentToRetain,
          }),
        },
      );
      setSuggestions(res.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run role discovery.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSelectRole(
    roleSlug: string,
    selectionSource: "direct" | "discovery",
  ) {
    setError(null);
    setSaving(true);
    try {
      await apiFetch("/api/roles/select", {
        method: "POST",
        body: JSON.stringify({ roleSlug, selectionSource }),
      });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save target role.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cg-background)] text-[var(--cg-text)]">
      <FloatingNav authenticated />
      <main className="mx-auto w-full max-w-md px-4 pb-12 pt-4">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--cg-primary)]">
              Student Onboarding
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              {step === "profile"
                ? "Step 1: Complete your student profile"
                : "Step 2: Choose your dream engineering role"}
            </h1>
          </div>
          <div className="flex gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStep("profile")}
              className={`rounded-full px-3 py-1 ${
                step === "profile"
                  ? "bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                  : "bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
              }`}
            >
              1. Profile
            </button>
            <button
              type="button"
              onClick={() => setStep("role")}
              className={`rounded-full px-3 py-1 ${
                step === "role"
                  ? "bg-[var(--cg-primary)] text-[var(--cg-on-primary)]"
                  : "bg-[var(--cg-surface-muted)] text-[var(--cg-text-muted)]"
              }`}
            >
              2. Target Role
            </button>
          </div>
        </div>

        {loading && (
          <StatusBanner variant="loading" title="Loading your onboarding state..." />
        )}

        {error && (
          <div className="mb-6">
            <StatusBanner variant="error" title="Could not continue" description={error} />
          </div>
        )}

        {!loading && step === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="space-y-5 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm md:p-8"
          >
            <StatusBanner
              variant="info"
              title="Privacy notice"
              description="Your date of birth, age, college, and academic details are kept private and are not shared publicly or sent to AI providers."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium">
                  Full name <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium">
                  Verified email
                </label>
                <input
                  id="email"
                  disabled
                  value={email}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text-muted)]"
                />
              </div>

              <div>
                <label htmlFor="dob" className="block text-sm font-medium">
                  Date of birth <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="dob"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="derivedAge" className="block text-sm font-medium">
                  Calculated age (confirmation)
                </label>
                <input
                  id="derivedAge"
                  readOnly
                  value={
                    derivedAge === null
                      ? "Enter date of birth"
                      : `${derivedAge} years ${
                          derivedAge < MINIMUM_STUDENT_AGE
                            ? `(minimum ${MINIMUM_STUDENT_AGE} required)`
                            : "(eligible)"
                        }`
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text-muted)]"
                />
              </div>

              <div>
                <label htmlFor="branch" className="block text-sm font-medium">
                  Engineering branch / discipline{" "}
                  <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="branch"
                  required
                  placeholder="Computer Science & Engineering"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="college" className="block text-sm font-medium">
                  College / University{" "}
                  <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="college"
                  required
                  placeholder="Institute of Technology"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="year" className="block text-sm font-medium">
                  Current year <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="year"
                  type="number"
                  min={1}
                  max={6}
                  required
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="semester" className="block text-sm font-medium">
                  Current semester{" "}
                  <span className="text-[var(--cg-danger)]">*</span>
                </label>
                <input
                  id="semester"
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[var(--cg-primary)] px-5 py-2.5 text-sm font-medium text-[var(--cg-on-primary)] transition-colors hover:bg-[var(--cg-primary-hover)] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save & Choose Target Role →"}
              </button>
            </div>
          </form>
        )}

        {!loading && step === "role" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-semibold">Not sure which role fits best?</h2>
                <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
                  Answer a quick 4-question discovery check to get explainable role recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDiscovery((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--cg-primary)] px-4 py-2.5 text-sm font-medium text-[var(--cg-on-primary)] hover:bg-[var(--cg-primary-hover)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {showDiscovery ? "Hide Discover a role" : "Discover a role"}
              </button>
            </div>

            {showDiscovery && (
              <form
                onSubmit={handleRunDiscovery}
                className="space-y-4 rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm"
              >
                <h3 className="text-base font-semibold">Role Discovery Questionnaire</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="interests" className="block text-sm font-medium">
                      Topics that interest you (comma-separated)
                    </label>
                    <input
                      id="interests"
                      value={interestsInput}
                      onChange={(e) => setInterestsInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="goals" className="block text-sm font-medium">
                      Learning goals
                    </label>
                    <input
                      id="goals"
                      value={goalsInput}
                      onChange={(e) => setGoalsInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="activities" className="block text-sm font-medium">
                      Preferred activities
                    </label>
                    <input
                      id="activities"
                      value={activitiesInput}
                      onChange={(e) => setActivitiesInput(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="workStyle" className="block text-sm font-medium">
                      Work preference
                    </label>
                    <select
                      id="workStyle"
                      value={workStyle}
                      onChange={(e) =>
                        setWorkStyle(e.target.value as typeof workStyle)
                      }
                      className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] px-3.5 py-2 text-sm"
                    >
                      <option value="builder">Product & Full-Stack Builder</option>
                      <option value="systems">Backend & Cloud Systems</option>
                      <option value="analytical">Data & Analytical Modeling</option>
                      <option value="security">Security & Reliability</option>
                      <option value="research">AI & Applied Research</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-[var(--cg-text-muted)]">
                  <input
                    type="checkbox"
                    checked={consentToRetain}
                    onChange={(e) => setConsentToRetain(e.target.checked)}
                  />
                  Save my discovery answers to personalize future recommendations.
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[var(--cg-primary)] px-4 py-2 text-sm font-medium text-[var(--cg-on-primary)] hover:bg-[var(--cg-primary-hover)]"
                >
                  {saving ? "Analyzing..." : "Show Suggested Roles"}
                </button>

                {suggestions.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-3">
                    {suggestions.map((s) => (
                      <div
                        key={s.roleSlug}
                        className="flex flex-col justify-between rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[var(--cg-primary)]">
                              {s.score}% match
                            </span>
                          </div>
                          <h4 className="mt-1 font-semibold">{s.roleTitle}</h4>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--cg-text-muted)]">
                            {s.reasons.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectRole(s.roleSlug, "discovery")}
                          className="mt-4 rounded-xl bg-[var(--cg-primary)] px-3 py-2 text-xs font-medium text-[var(--cg-on-primary)] hover:bg-[var(--cg-primary-hover)]"
                        >
                          Confirm & Build Roadmap
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            )}

            <div className="rounded-3xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                  <Compass className="h-4 w-4 text-[var(--cg-primary)]" aria-hidden="true" />
                  Select directly from the Role Catalog
                </h3>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--cg-text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search roles"
                    placeholder="Search roles..."
                    value={roleQuery}
                    onChange={(e) => setRoleQuery(e.target.value)}
                    className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-background)] py-2 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              {filteredRoles.length === 0 ? (
                <div className="mt-4">
                  <StatusBanner
                    variant="empty"
                    title="No matching roles found"
                    description="Seed the database or adjust your search filter."
                  />
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {filteredRoles.map((role) => (
                    <article
                      key={role.id}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-background)] p-4"
                    >
                      <div>
                        <span className="text-xs font-medium text-[var(--cg-primary)]">
                          {role.family}
                        </span>
                        <h4 className="mt-1 font-semibold">{role.title}</h4>
                        <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
                          {role.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSelectRole(role.slug, "direct")}
                        className="mt-4 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--cg-text)] hover:bg-[var(--cg-surface-muted)]"
                      >
                        Choose Role & Build Roadmap
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
