import { createHash, createHmac } from "node:crypto";
import { mkdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const MAX_PROJECT_FILE_BYTES = 262_144; // 256 KB per text/code file

interface RemoteS3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

function getRemoteS3Config(): RemoteS3Config | null {
  const env = getServerEnv();
  const endpoint = env.STORAGE_ENDPOINT?.trim();
  const bucket = env.STORAGE_BUCKET?.trim();
  const accessKeyId = env.STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.STORAGE_SECRET_ACCESS_KEY?.trim();

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return {
    endpoint: endpoint.replace(/\/+$/, ""),
    region: env.STORAGE_REGION?.trim() || "auto",
    bucket,
    accessKeyId,
    secretAccessKey,
  };
}

function sha256Hex(input: Buffer | string): string {
  return createHash("sha256").update(input).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeS3UriSegment(segment: string): string {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function formatAmzTimestamps(now: Date): { amzDate: string; dateStamp: string } {
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function deriveSigningKey(
  secretAccessKey: string,
  dateStamp: string,
  region: string,
): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

export function buildS3SignedHeaders(params: {
  method: "GET" | "PUT" | "DELETE";
  url: URL;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  payloadHash: string;
  contentType?: string;
  now?: Date;
}): Record<string, string> {
  const { amzDate, dateStamp } = formatAmzTimestamps(params.now ?? new Date());
  const host = params.url.host;
  const canonicalUri = params.url.pathname
    .split("/")
    .map(encodeS3UriSegment)
    .join("/");
  const canonicalQuery = [...params.url.searchParams.entries()]
    .sort(([aKey, aVal], [bKey, bVal]) =>
      aKey === bKey ? aVal.localeCompare(bVal) : aKey.localeCompare(bKey),
    )
    .map(([k, v]) => `${encodeS3UriSegment(k)}=${encodeS3UriSegment(v)}`)
    .join("&");

  const headersToSign: Record<string, string> = {
    host,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
  };
  if (params.contentType) {
    headersToSign["content-type"] = params.contentType;
  }

  const sortedKeys = Object.keys(headersToSign).sort();
  const canonicalHeaders = sortedKeys
    .map((k) => `${k}:${headersToSign[k]}\n`)
    .join("");
  const signedHeaders = sortedKeys.join(";");
  const canonicalRequest = [
    params.method,
    canonicalUri || "/",
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${params.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = deriveSigningKey(
    params.secretAccessKey,
    dateStamp,
    params.region,
  );
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  return {
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
    ...(params.contentType ? { "Content-Type": params.contentType } : {}),
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

/**
 * Generates a short-lived SigV4 pre-signed download URL when remote S3/R2 storage is configured.
 * Returns null when running on local disk fallback.
 */
export function createSignedProjectDownloadUrl(
  storageKey: string,
  expiresInSeconds = 300,
): string | null {
  const cfg = getRemoteS3Config();
  if (!cfg) return null;

  const clampedExpiry = Math.min(Math.max(Math.floor(expiresInSeconds), 60), 3600);
  const safeKey = storageKey.replace(/^\/+/, "");
  const targetUrl = new URL(`${cfg.endpoint}/${cfg.bucket}/${safeKey}`);
  const { amzDate, dateStamp } = formatAmzTimestamps(new Date());
  const scope = `${dateStamp}/${cfg.region}/s3/aws4_request`;

  targetUrl.searchParams.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
  targetUrl.searchParams.set("X-Amz-Credential", `${cfg.accessKeyId}/${scope}`);
  targetUrl.searchParams.set("X-Amz-Date", amzDate);
  targetUrl.searchParams.set("X-Amz-Expires", String(clampedExpiry));
  targetUrl.searchParams.set("X-Amz-SignedHeaders", "host");

  const canonicalUri = targetUrl.pathname
    .split("/")
    .map(encodeS3UriSegment)
    .join("/");
  const canonicalQuery = [...targetUrl.searchParams.entries()]
    .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
    .map(([k, v]) => `${encodeS3UriSegment(k)}=${encodeS3UriSegment(v)}`)
    .join("&");

  const canonicalRequest = [
    "GET",
    canonicalUri || "/",
    canonicalQuery,
    `host:${targetUrl.host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = deriveSigningKey(cfg.secretAccessKey, dateStamp, cfg.region);
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  targetUrl.searchParams.set("X-Amz-Signature", signature);
  return targetUrl.toString();
}

async function s3Request(params: {
  cfg: RemoteS3Config;
  method: "GET" | "PUT" | "DELETE";
  key?: string;
  query?: Record<string, string>;
  body?: Buffer;
  contentType?: string;
}): Promise<Response> {
  const objectPath = params.key
    ? `/${params.cfg.bucket}/${params.key.replace(/^\/+/, "")}`
    : `/${params.cfg.bucket}`;
  const url = new URL(`${params.cfg.endpoint}${objectPath}`);
  if (params.query) {
    for (const [k, v] of Object.entries(params.query)) {
      url.searchParams.set(k, v);
    }
  }

  const payloadHash = params.body
    ? sha256Hex(params.body)
    : sha256Hex("");
  const headers = buildS3SignedHeaders({
    method: params.method,
    url,
    region: params.cfg.region,
    accessKeyId: params.cfg.accessKeyId,
    secretAccessKey: params.cfg.secretAccessKey,
    payloadHash,
    contentType: params.contentType,
  });

  return fetch(url.toString(), {
    method: params.method,
    headers,
    ...(params.body ? { body: new Uint8Array(params.body) } : {}),
  });
}

async function deleteRemotePrefix(cfg: RemoteS3Config, prefix: string): Promise<void> {
  const listRes = await s3Request({
    cfg,
    method: "GET",
    query: { "list-type": "2", prefix },
  });
  if (!listRes.ok) return;

  const xml = await listRes.text();
  const keys = Array.from(xml.matchAll(/<Key>([^<]+)<\/Key>/g)).map(
    (m) => m[1]!,
  );
  await Promise.all(
    keys.map((key) => s3Request({ cfg, method: "DELETE", key }).catch(() => {})),
  );
}

function getStorageRoot(): string {
  const { CAMPUSGROW_STORAGE_DIR } = getServerEnv();
  if (CAMPUSGROW_STORAGE_DIR?.trim()) {
    return path.resolve(CAMPUSGROW_STORAGE_DIR.trim());
  }
  if (process.env.VERCEL) {
    return path.join("/tmp", ".campusgrow-storage");
  }
  return path.resolve(process.cwd(), ".campusgrow-storage");
}

export function normalizeProjectFilePath(rawPath: string): string {
  const cleaned = rawPath.replace(/\\/g, "/").replace(/^\/+/, "").trim();
  if (
    !cleaned ||
    cleaned.length > 240 ||
    cleaned.includes("\0") ||
    cleaned.split("/").some((seg) => !seg || seg === "." || seg === "..")
  ) {
    throw new AppError("BAD_REQUEST", "Invalid project file path.", 400);
  }
  return cleaned;
}

export function inferMimeType(filePath: string): string {
  const ext = path.posix.extname(filePath).toLowerCase();
  switch (ext) {
    case ".ts":
    case ".tsx":
      return "text/typescript";
    case ".js":
    case ".jsx":
    case ".mjs":
      return "text/javascript";
    case ".json":
      return "application/json";
    case ".py":
      return "text/x-python";
    case ".css":
      return "text/css";
    case ".html":
      return "text/html";
    case ".md":
      return "text/markdown";
    case ".sql":
      return "application/sql";
    default:
      return "text/plain";
  }
}

export function buildProjectStorageKey(
  userId: string,
  projectId: string,
  relativePath: string,
): string {
  const safePath = normalizeProjectFilePath(relativePath);
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `projects/${safeUser}/${projectId}/${safePath}`;
}

function resolveStorageDiskPath(storageKey: string): string {
  const root = getStorageRoot();
  const target = path.resolve(root, storageKey);
  if (!target.startsWith(`${root}${path.sep}`)) {
    throw new AppError("BAD_REQUEST", "Invalid storage location.", 400);
  }
  return target;
}

async function writeObjectBytes(
  storageKey: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  const s3 = getRemoteS3Config();
  if (s3) {
    const res = await s3Request({
      cfg: s3,
      method: "PUT",
      key: storageKey,
      body: buffer,
      contentType,
    });
    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `Object storage write failed (HTTP ${res.status}).`,
        502,
      );
    }
    return;
  }
  const diskPath = resolveStorageDiskPath(storageKey);
  await mkdir(path.dirname(diskPath), { recursive: true });
  await writeFile(diskPath, buffer);
}

async function readObjectBuffer(storageKey: string): Promise<Buffer | null> {
  const s3 = getRemoteS3Config();
  if (s3) {
    const res = await s3Request({ cfg: s3, method: "GET", key: storageKey });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `Object storage read failed (HTTP ${res.status}).`,
        502,
      );
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const diskPath = resolveStorageDiskPath(storageKey);
  try {
    return await readFile(/*turbopackIgnore: true*/ diskPath);
  } catch {
    return null;
  }
}

export async function putPrivateBinaryObject(params: {
  storageKey: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ storageKey: string; sizeBytes: number; sha256: string }> {
  const sha256 = sha256Hex(params.buffer);
  await writeObjectBytes(params.storageKey, params.buffer, params.contentType);
  return {
    storageKey: params.storageKey,
    sizeBytes: params.buffer.byteLength,
    sha256,
  };
}

export async function readPrivateBinaryObject(
  storageKey: string,
): Promise<Buffer | null> {
  return readObjectBuffer(storageKey);
}

export async function putPrivateProjectFile(params: {
  userId: string;
  projectId: string;
  filePath: string;
  content: string;
}): Promise<{
  normalizedPath: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}> {
  const normalizedPath = normalizeProjectFilePath(params.filePath);
  const buffer = Buffer.from(params.content, "utf8");
  if (buffer.byteLength > MAX_PROJECT_FILE_BYTES) {
    throw new AppError(
      "BAD_REQUEST",
      `File "${normalizedPath}" exceeds the 256 KB limit.`,
      400,
    );
  }

  const storageKey = buildProjectStorageKey(
    params.userId,
    params.projectId,
    normalizedPath,
  );
  const mimeType = inferMimeType(normalizedPath);
  const sha256 = sha256Hex(buffer);

  await writeObjectBytes(storageKey, buffer, mimeType);

  return {
    normalizedPath,
    storageKey,
    mimeType,
    sizeBytes: buffer.byteLength,
    sha256,
  };
}

export async function readPrivateProjectFile(storageKey: string): Promise<string | null> {
  const buf = await readObjectBuffer(storageKey);
  return buf ? buf.toString("utf8") : null;
}

export async function deletePrivateProjectFile(storageKey: string): Promise<void> {
  const s3 = getRemoteS3Config();
  if (s3) {
    await s3Request({ cfg: s3, method: "DELETE", key: storageKey }).catch(() => {});
    return;
  }

  const diskPath = resolveStorageDiskPath(storageKey);
  try {
    await unlink(diskPath);
  } catch {
    // Ignore missing object
  }
}

export async function deleteProjectStorageFolder(
  userId: string,
  projectId: string,
): Promise<void> {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const prefix = `projects/${safeUser}/${projectId}`;

  const s3 = getRemoteS3Config();
  if (s3) {
    await deleteRemotePrefix(s3, `${prefix}/`);
    return;
  }

  const diskPath = resolveStorageDiskPath(prefix);
  await rm(diskPath, { recursive: true, force: true });
}

export async function deleteUserStorageFolder(userId: string): Promise<void> {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const prefixes = [`projects/${safeUser}`, `mentor-attachments/${safeUser}`];

  const s3 = getRemoteS3Config();
  if (s3) {
    await Promise.all(prefixes.map((p) => deleteRemotePrefix(s3, `${p}/`)));
    return;
  }

  await Promise.all(
    prefixes.map((p) =>
      rm(resolveStorageDiskPath(p), { recursive: true, force: true }),
    ),
  );
}
