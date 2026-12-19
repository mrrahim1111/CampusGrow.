import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import {
  createSignedProjectDownloadUrl,
  deleteProjectStorageFolder,
  normalizeProjectFilePath,
  putPrivateProjectFile,
  readPrivateProjectFile,
} from "./project-storage";

describe("project-storage", () => {
  const tempDirs: string[] = [];
  const originalEnv = { ...process.env };

  afterEach(async () => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
    for (const dir of tempDirs.splice(0)) {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects path traversal and empty paths", () => {
    expect(() => normalizeProjectFilePath("../secret.txt")).toThrow(AppError);
    expect(() => normalizeProjectFilePath("src/../../etc/passwd")).toThrow(
      AppError,
    );
    expect(() => normalizeProjectFilePath("")).toThrow(AppError);
    expect(normalizeProjectFilePath("/src/index.ts")).toBe("src/index.ts");
  });

  it("writes, reads, hashes, and deletes project files privately on disk fallback", async () => {
    const tmp = await mkdtemp(path.join(os.tmpdir(), "cg-storage-"));
    tempDirs.push(tmp);
    process.env.CAMPUSGROW_STORAGE_DIR = tmp;
    delete process.env.STORAGE_ENDPOINT;
    delete process.env.STORAGE_BUCKET;

    const stored = await putPrivateProjectFile({
      userId: "user-123",
      projectId: "proj-456",
      filePath: "src/app.ts",
      content: "export const ok = true;\n",
    });

    expect(stored.normalizedPath).toBe("src/app.ts");
    expect(stored.mimeType).toBe("text/typescript");
    expect(stored.sha256).toHaveLength(64);
    expect(createSignedProjectDownloadUrl(stored.storageKey)).toBeNull();

    const content = await readPrivateProjectFile(stored.storageKey);
    expect(content).toBe("export const ok = true;\n");

    await deleteProjectStorageFolder("user-123", "proj-456");
    const afterDelete = await readPrivateProjectFile(stored.storageKey);
    expect(afterDelete).toBeNull();
  });

  it("signs S3/R2 requests and pre-signed download URLs when remote storage is configured", async () => {
    process.env.STORAGE_ENDPOINT = "https://r2.example.com";
    process.env.STORAGE_REGION = "auto";
    process.env.STORAGE_BUCKET = "campusgrow-artifacts";
    process.env.STORAGE_ACCESS_KEY_ID = "AKIAEXAMPLE";
    process.env.STORAGE_SECRET_ACCESS_KEY = "secret-key-example";

    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const stored = await putPrivateProjectFile({
      userId: "user-1",
      projectId: "proj-1",
      filePath: "main.py",
      content: "print('hello')\n",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://r2.example.com/campusgrow-artifacts/projects/user-1/proj-1/main.py",
      expect.objectContaining({
        method: "PUT",
        headers: expect.objectContaining({
          Authorization: expect.stringContaining("AWS4-HMAC-SHA256"),
        }),
      }),
    );

    const signedUrl = createSignedProjectDownloadUrl(stored.storageKey, 120);
    expect(signedUrl).toContain("X-Amz-Algorithm=AWS4-HMAC-SHA256");
    expect(signedUrl).toContain("X-Amz-Expires=120");
    expect(signedUrl).toContain("X-Amz-Signature=");
  });
});
