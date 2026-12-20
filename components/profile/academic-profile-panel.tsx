"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, Camera, Plus, Save, Trash2, User, X } from "lucide-react";
import { StatusBanner } from "@/components/feedback/status-banner";
import { apiFetch } from "@/lib/api-client";
import {
  compressAvatarDataUrl,
  type CareerTrackPayload,
  type StudentProfileDto,
} from "./types";

interface AcademicProfilePanelProps {
  profile: StudentProfileDto | null;
  accountEmail: string;
  avatarUrl: string | null;
  availableRoles: CareerTrackPayload["availableRoles"];
  onBack: () => void;
  onProfileSaved: (updated: StudentProfileDto) => Promise<void>;
  onAvatarSaved: (nextAvatar: string | null) => void;
}

export function AcademicProfilePanel({
  profile,
  accountEmail,
  avatarUrl,
  availableRoles,
  onBack,
  onProfileSaved,
  onAvatarSaved,
}: AcademicProfilePanelProps) {
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    profile?.dateOfBirth ?? "2004-01-15",
  );
  const [college, setCollege] = useState(profile?.college ?? "");
  const [branch, setBranch] = useState(profile?.branch ?? "");
  const [yearOfStudy, setYearOfStudy] = useState<number>(
    profile?.yearOfStudy ?? 1,
  );
  const [semester, setSemester] = useState<number>(profile?.semester ?? 1);
  const [graduationYear, setGraduationYear] = useState<string>(
    profile?.graduationYear ? String(profile.graduationYear) : "",
  );
  const [careerGoalSlug, setCareerGoalSlug] = useState<string>(
    profile?.careerGoalSlug ?? "",
  );

  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [skillInput, setSkillInput] = useState("");
  const [interests, setInterests] = useState<string[]>(
    profile?.interests ?? [],
  );
  const [interestInput, setInterestInput] = useState("");

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function addTag(
    value: string,
    list: string[],
    setList: (next: string[]) => void,
    clear: () => void,
  ) {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setList([...list, trimmed]);
    }
    clear();
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    setSuccess(null);
    try {
      const dataUrl = await compressAvatarDataUrl(file);
      const res = await apiFetch<{ image: string | null }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: dataUrl }),
      });
      onAvatarSaved(res.image);
      setSuccess("Profile photo updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload profile photo.",
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleRemovePhoto() {
    setUploadingPhoto(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await apiFetch<{ image: string | null }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: null }),
      });
      onAvatarSaved(res.image);
      setSuccess("Profile photo removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove profile photo.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const parsedGrad = graduationYear.trim()
        ? Number.parseInt(graduationYear.trim(), 10)
        : null;

      const res = await apiFetch<{ profile: StudentProfileDto }>(
        "/api/profile",
        {
          method: "PUT",
          body: JSON.stringify({
            fullName: fullName.trim(),
            dateOfBirth,
            college: college.trim(),
            branch: branch.trim(),
            yearOfStudy: Number(yearOfStudy),
            semester: Number(semester),
            graduationYear: Number.isNaN(parsedGrad) ? null : parsedGrad,
            skills,
            interests,
            careerGoalSlug: careerGoalSlug || null,
          }),
        },
      );

      await onProfileSaved(res.profile);
      setSuccess("Academic profile saved and synced across CampusGrow.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save academic profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--cg-text)] transition hover:bg-[var(--cg-surface-muted)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Profile
        </button>
        <h1 className="text-base font-bold text-[var(--cg-navy)]">
          Edit Academic Profile
        </h1>
        <span className="w-16" />
      </div>

      {error && (
        <StatusBanner
          variant="error"
          title="Could not update profile"
          description={error}
        />
      )}
      {success && (
        <StatusBanner
          variant="success"
          title="Profile updated"
          description={success}
        />
      )}

      {/* Photo section */}
      <section className="rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--cg-text-muted)]">
          Profile Photo
        </p>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#B8F2D0] bg-[var(--cg-surface-muted)]">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName || "Student avatar"}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-7 w-7 text-[var(--cg-text-muted)]" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A878] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#008C63]">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {uploadingPhoto ? "Updating..." : "Upload Photo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handlePhotoUpload(e)}
                disabled={uploadingPhoto}
                className="sr-only"
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => void handleRemovePhoto()}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--cg-border)] px-3 py-2 text-xs font-semibold text-[var(--cg-danger)] transition hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </div>
      </section>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-[24px] border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 shadow-sm"
      >
        <div className="text-xs text-[var(--cg-text-muted)]">
          Signed in as <span className="font-semibold text-[var(--cg-navy)]">{accountEmail}</span>
        </div>

        <label className="block text-xs font-semibold text-[var(--cg-text)]">
          Full Name
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--cg-text)]">
          College / University
          <input
            type="text"
            required
            minLength={2}
            maxLength={160}
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder="e.g., IIT Hyderabad / ABC Institute of Technology"
            className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--cg-text)]">
          Branch / Department
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="e.g., Computer Science & Engineering"
            className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text)]"
          />
        </label>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="block text-xs font-semibold text-[var(--cg-text)]">
            Year
            <select
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-2.5 text-sm text-[var(--cg-text)]"
            >
              {[1, 2, 3, 4, 5, 6].map((yr) => (
                <option key={yr} value={yr}>
                  Year {yr}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[var(--cg-text)]">
            Semester
            <select
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-2.5 text-sm text-[var(--cg-text)]"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((sem) => (
                <option key={sem} value={sem}>
                  Sem {sem}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[var(--cg-text)]">
            Grad Year
            <input
              type="number"
              min={2020}
              max={2036}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              placeholder="2028"
              className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-2.5 text-sm text-[var(--cg-text)]"
            />
          </label>
        </div>

        <label className="block text-xs font-semibold text-[var(--cg-text)]">
          Date of Birth
          <input
            type="date"
            required
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text)]"
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--cg-text)]">
          Career Goal
          <select
            value={careerGoalSlug}
            onChange={(e) => setCareerGoalSlug(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--cg-text)]"
          >
            <option value="">Keep current / undecided</option>
            {availableRoles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
        </label>

        {/* Skills Tag Input */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--cg-text)]">
            Skills
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(skillInput, skills, setSkills, () =>
                    setSkillInput(""),
                  );
                }
              }}
              placeholder="Add skill (e.g., React, Python, SQL)"
              className="flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs text-[var(--cg-text)]"
            />
            <button
              type="button"
              onClick={() =>
                addTag(skillInput, skills, setSkills, () => setSkillInput(""))
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs font-bold text-[var(--cg-navy)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-[#B8F2D0]/65 px-2.5 py-1 text-[11px] font-semibold text-[#006B4C]"
                >
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() =>
                      setSkills(skills.filter((item) => item !== skill))
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Technical Interests Tag Input */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--cg-text)]">
            Technical Interests
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(interestInput, interests, setInterests, () =>
                    setInterestInput(""),
                  );
                }
              }}
              placeholder="Add interest (e.g., AI Systems, Cloud)"
              className="flex-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs text-[var(--cg-text)]"
            />
            <button
              type="button"
              onClick={() =>
                addTag(interestInput, interests, setInterests, () =>
                  setInterestInput(""),
                )
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs font-bold text-[var(--cg-navy)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
          {interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {interests.map((interest) => (
                <span
                  key={interest}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cg-navy)]"
                >
                  {interest}
                  <button
                    type="button"
                    aria-label={`Remove ${interest}`}
                    onClick={() =>
                      setInterests(
                        interests.filter((item) => item !== interest),
                      )
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#00A878] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#008C63] disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving changes..." : "Save Academic Profile"}
        </button>
      </form>
    </div>
  );
}
