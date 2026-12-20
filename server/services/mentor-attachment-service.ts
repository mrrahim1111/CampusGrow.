import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { extractText } from "unpdf";
import { AppError } from "@/lib/errors";
import type { ProviderImageAttachment } from "@/server/ai/providers";
import { getDb } from "@/server/db";
import { mentorAttachments } from "@/server/db/schema";
import {
  deletePrivateProjectFile,
  putPrivateBinaryObject,
  readPrivateBinaryObject,
} from "@/server/storage/project-storage";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_TEXT_BYTES = 1024 * 1024; // 1 MB
const MAX_EXTRACTED_CHARS = 18_000;

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const CODE_EXTENSIONS = new Set([
  ".py",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".java",
  ".cpp",
  ".cc",
  ".c",
  ".h",
  ".go",
  ".rs",
  ".sql",
  ".html",
  ".css",
  ".json",
]);
const DOC_EXTENSIONS = new Set([".txt", ".md", ".csv", ".yaml", ".yml", ".xml"]);
const BLOCKED_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".dll",
  ".so",
  ".dylib",
  ".dmg",
  ".pkg",
  ".msi",
  ".apk",
  ".bin",
]);

function classifyAttachment(fileName: string, mimeType: string): {
  kind: "image" | "pdf" | "document" | "code";
  maxBytes: number;
  normalizedMime: string;
} {
  const ext = path.extname(fileName).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new AppError(
      "BAD_REQUEST",
      `File type "${ext}" is blocked for security reasons.`,
      400,
    );
  }
  if (IMAGE_EXTENSIONS.has(ext) || mimeType.startsWith("image/")) {
    const safeMime =
      mimeType === "image/png" ||
      mimeType === "image/jpeg" ||
      mimeType === "image/webp" ||
      mimeType === "image/gif"
        ? mimeType
        : ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : ext === ".gif"
              ? "image/gif"
              : "image/jpeg";
    return { kind: "image", maxBytes: MAX_IMAGE_BYTES, normalizedMime: safeMime };
  }
  if (ext === ".pdf" || mimeType === "application/pdf") {
    return {
      kind: "pdf",
      maxBytes: MAX_PDF_BYTES,
      normalizedMime: "application/pdf",
    };
  }
  if (CODE_EXTENSIONS.has(ext)) {
    return {
      kind: "code",
      maxBytes: MAX_TEXT_BYTES,
      normalizedMime: mimeType || "text/plain",
    };
  }
  if (DOC_EXTENSIONS.has(ext) || mimeType.startsWith("text/")) {
    return {
      kind: "document",
      maxBytes: MAX_TEXT_BYTES,
      normalizedMime: mimeType || "text/plain",
    };
  }
  throw new AppError(
    "BAD_REQUEST",
    `Unsupported file type "${ext || mimeType}". Supported: images, PDF, Markdown/TXT/CSV, and source code files.`,
    400,
  );
}

async function extractDocumentText(
  kind: "image" | "pdf" | "document" | "code",
  buffer: Buffer,
): Promise<string | null> {
  if (kind === "image") return null;
  if (kind === "pdf") {
    try {
      const result = await extractText(new Uint8Array(buffer), {
        mergePages: true,
      });
      const text = Array.isArray(result.text)
        ? result.text.join("\n")
        : String(result.text ?? "");
      const cleaned = text.trim();
      if (!cleaned) {
        return "[PDF contained no extractable selectable text; it may be a scanned image-only PDF.]";
      }
      return cleaned.slice(0, MAX_EXTRACTED_CHARS);
    } catch {
      return "[Could not extract readable text from this PDF file; it may be encrypted or malformed.]";
    }
  }
  const text = buffer.toString("utf8").trim();
  return text.slice(0, MAX_EXTRACTED_CHARS);
}

export async function uploadMentorAttachment(params: {
  userId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}) {
  const safeName =
    path.basename(params.fileName).replace(/[^a-zA-Z0-9._-]/g, "_") || "upload";
  const { kind, maxBytes, normalizedMime } = classifyAttachment(
    safeName,
    params.mimeType,
  );

  if (params.buffer.byteLength === 0) {
    throw new AppError("BAD_REQUEST", "Uploaded file cannot be empty.", 400);
  }
  if (params.buffer.byteLength > maxBytes) {
    const mb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw new AppError(
      "BAD_REQUEST",
      `"${safeName}" exceeds the ${mb} MB limit for ${kind} uploads.`,
      400,
    );
  }

  const attachmentId = crypto.randomUUID();
  const safeUser = params.userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const storageKey = `mentor-attachments/${safeUser}/${attachmentId}-${safeName}`;

  const [stored, extractedText] = await Promise.all([
    putPrivateBinaryObject({
      storageKey,
      buffer: params.buffer,
      contentType: normalizedMime,
    }),
    extractDocumentText(kind, params.buffer),
  ]);

  const db = getDb();
  const [created] = await db
    .insert(mentorAttachments)
    .values({
      id: attachmentId,
      userId: params.userId,
      fileName: safeName,
      kind,
      mimeType: normalizedMime,
      sizeBytes: stored.sizeBytes,
      storageKey: stored.storageKey,
      extractedText,
      sha256: stored.sha256,
    })
    .returning();

  return created!;
}

export async function getOwnedMentorAttachmentContent(
  userId: string,
  attachmentId: string,
) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(mentorAttachments)
    .where(
      and(
        eq(mentorAttachments.id, attachmentId),
        eq(mentorAttachments.userId, userId),
      ),
    );
  if (!row) {
    throw new AppError("NOT_FOUND", "Attachment not found.", 404);
  }
  const buffer = await readPrivateBinaryObject(row.storageKey);
  if (!buffer) {
    throw new AppError("NOT_FOUND", "Attachment object missing in storage.", 404);
  }
  return { row, buffer };
}

export async function deleteOwnedMentorAttachment(
  userId: string,
  attachmentId: string,
) {
  const db = getDb();
  const [deleted] = await db
    .delete(mentorAttachments)
    .where(
      and(
        eq(mentorAttachments.id, attachmentId),
        eq(mentorAttachments.userId, userId),
      ),
    )
    .returning();
  if (!deleted) {
    throw new AppError("NOT_FOUND", "Attachment not found.", 404);
  }
  await deletePrivateProjectFile(deleted.storageKey);
  return deleted;
}

export async function resolveOwnedAttachmentsForPrompt(
  userId: string,
  attachmentIds: string[],
  conversationId?: string,
) {
  if (attachmentIds.length === 0) {
    return {
      refs: [],
      textContext: "",
      images: [] as ProviderImageAttachment[],
    };
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(mentorAttachments)
    .where(
      and(
        eq(mentorAttachments.userId, userId),
        inArray(mentorAttachments.id, attachmentIds),
      ),
    );

  if (rows.length !== attachmentIds.length) {
    throw new AppError(
      "FORBIDDEN",
      "One or more attachments are missing or not owned by you.",
      403,
    );
  }

  if (conversationId) {
    await db
      .update(mentorAttachments)
      .set({ conversationId })
      .where(
        and(
          eq(mentorAttachments.userId, userId),
          inArray(mentorAttachments.id, attachmentIds),
        ),
      );
  }

  const images: ProviderImageAttachment[] = [];
  const docBlocks: string[] = [];

  for (const row of rows) {
    if (row.kind === "image") {
      const buffer = await readPrivateBinaryObject(row.storageKey);
      if (buffer) {
        images.push({
          mimeType: row.mimeType,
          dataBase64: buffer.toString("base64"),
        });
      }
      docBlocks.push(`[Attached Image: ${row.fileName} (${row.mimeType})]`);
    } else {
      docBlocks.push(
        `--- Attached ${row.kind.toUpperCase()}: ${row.fileName} ---\n${row.extractedText ?? "(No readable text extracted)"}\n--- End ${row.fileName} ---`,
      );
    }
  }

  return {
    refs: rows.map((r) => ({
      id: r.id,
      fileName: r.fileName,
      kind: r.kind as "image" | "pdf" | "document" | "code",
      mimeType: r.mimeType,
      sizeBytes: r.sizeBytes,
    })),
    textContext: docBlocks.join("\n\n"),
    images,
  };
}
