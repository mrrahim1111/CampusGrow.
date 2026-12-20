"use client";

import {
  Camera,
  Code2,
  FileText,
  FileType2,
  Image as ImageIcon,
  Loader2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { MentorAttachmentRef } from "./types";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentSheet({
  open,
  onClose,
  attachments,
  onUploaded,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  attachments: MentorAttachmentRef[];
  onUploaded: (attachment: MentorAttachmentRef) => void;
  onRemove: (attachmentId: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/mentor/attachments", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        attachment?: MentorAttachmentRef;
        error?: { message?: string };
      };
      if (!res.ok || !json.attachment) {
        throw new Error(json.error?.message ?? "Failed to upload attachment.");
      }
      onUploaded(json.attachment);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload attachment.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attachmentId: string) => {
    setError(null);
    try {
      await fetch(`/api/mentor/attachments?attachmentId=${encodeURIComponent(attachmentId)}`, {
        method: "DELETE",
      });
      onRemove(attachmentId);
    } catch {
      onRemove(attachmentId);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#101C35]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Attach to Message"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex w-full max-w-md flex-col rounded-t-[28px] bg-white px-5 pb-7 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DCE5E2]" />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight text-[#101C35]">
              Attach to Message
            </h2>
            <p className="text-[12px] text-[#64748B]">
              Images (4MB), PDFs (5MB), Code &amp; Text docs (1MB)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close attachment menu"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F9F7] text-[#101C35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden Real File Inputs */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={codeInputRef}
          type="file"
          accept=".py,.js,.ts,.tsx,.jsx,.java,.cpp,.c,.go,.rs,.sql,.html,.css,.json"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".txt,.md,.csv,.yaml,.yml,.xml"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {error && (
          <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Selected Files Tray */}
        {attachments.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Attached Files ({attachments.length}/6)
            </p>
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] px-2.5 py-1.5"
                >
                  {att.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/mentor/attachments/${att.id}`}
                      alt={att.fileName}
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101C35] text-[#B8F2D0]">
                      {att.kind === "code" ? (
                        <Code2 className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                  )}
                  <div className="max-w-[140px]">
                    <p className="truncate text-[12px] font-semibold text-[#101C35]">
                      {att.fileName}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      {att.kind.toUpperCase()} • {formatBytes(att.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(att.id)}
                    aria-label={`Remove ${att.fileName}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#64748B] hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5 Stitch Upload Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center gap-3 rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-3.5 text-left transition hover:border-[#00A878]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00A878] shadow-xs">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#101C35]">Photo Library</p>
              <p className="text-[11px] text-[#64748B]">PNG, JPG, WebP</p>
            </div>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center gap-3 rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-3.5 text-left transition hover:border-[#00A878]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#101C35] shadow-xs">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#101C35]">Take Photo</p>
              <p className="text-[11px] text-[#64748B]">Camera capture</p>
            </div>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => pdfInputRef.current?.click()}
            className="flex items-center gap-3 rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-3.5 text-left transition hover:border-[#00A878]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00A878] shadow-xs">
              <FileType2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#101C35]">PDF Document</p>
              <p className="text-[11px] text-[#64748B]">Extract &amp; Q&amp;A</p>
            </div>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => codeInputRef.current?.click()}
            className="flex items-center gap-3 rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-3.5 text-left transition hover:border-[#00A878]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101C35] text-[#B8F2D0] shadow-xs">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#101C35]">Code File</p>
              <p className="text-[11px] text-[#64748B]">.py .ts .java .cpp</p>
            </div>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => docInputRef.current?.click()}
            className="col-span-2 flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] p-3.5 text-left transition hover:border-[#00A878]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00A878] shadow-xs">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#101C35]">
                  Text / Markdown / CSV
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Notes, assignments, or logs
                </p>
              </div>
            </div>
            {uploading && (
              <Loader2 className="h-4 w-4 animate-spin text-[#00A878]" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-full bg-[#101C35] py-3 text-[13.5px] font-bold text-white transition hover:bg-[#1B2B4E]"
        >
          Done &amp; Return to Chat
        </button>
      </div>
    </div>
  );
}
