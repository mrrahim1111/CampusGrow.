import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db", () => ({
  getDb: () => ({
    insert: () => ({
      values: () => ({
        returning: async () => [
          {
            id: "att-1",
            userId: "user-1",
            fileName: "script.py",
            kind: "code",
            mimeType: "text/plain",
            sizeBytes: 24,
            storageKey: "mentor-attachments/user-1/att-1-script.py",
            extractedText: "print('hello campusgrow')",
            sha256: "abc",
          },
        ],
      }),
    }),
  }),
}));

vi.mock("@/server/storage/project-storage", () => ({
  putPrivateBinaryObject: vi.fn(async ({ storageKey, buffer }) => ({
    storageKey,
    sizeBytes: buffer.byteLength,
    sha256: "mock-sha",
  })),
  readPrivateBinaryObject: vi.fn(async () => null),
  deletePrivateProjectFile: vi.fn(async () => undefined),
}));

import { uploadMentorAttachment } from "./mentor-attachment-service";

describe("Mentor Attachment Service", () => {
  it("blocks executable and dangerous file extensions", async () => {
    await expect(
      uploadMentorAttachment({
        userId: "user-1",
        fileName: "payload.exe",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("MZ..."),
      }),
    ).rejects.toThrow(/blocked for security reasons/i);

    await expect(
      uploadMentorAttachment({
        userId: "user-1",
        fileName: "run.sh",
        mimeType: "text/x-shellscript",
        buffer: Buffer.from("#!/bin/sh"),
      }),
    ).rejects.toThrow(/blocked for security reasons/i);
  });

  it("rejects empty files and oversized uploads", async () => {
    await expect(
      uploadMentorAttachment({
        userId: "user-1",
        fileName: "empty.txt",
        mimeType: "text/plain",
        buffer: Buffer.alloc(0),
      }),
    ).rejects.toThrow(/cannot be empty/i);

    await expect(
      uploadMentorAttachment({
        userId: "user-1",
        fileName: "huge.py",
        mimeType: "text/plain",
        buffer: Buffer.alloc(2 * 1024 * 1024, 65),
      }),
    ).rejects.toThrow(/exceeds the/i);
  });

  it("extracts readable text from code files and stores metadata", async () => {
    const row = await uploadMentorAttachment({
      userId: "user-1",
      fileName: "script.py",
      mimeType: "text/plain",
      buffer: Buffer.from("print('hello campusgrow')"),
    });
    expect(row.kind).toBe("code");
    expect(row.extractedText).toContain("hello campusgrow");
  });
});
