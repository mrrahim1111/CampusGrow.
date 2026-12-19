import { timingSafeEqual, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 8787);
const RUNNER_TOKEN = process.env.EXECUTION_RUNNER_TOKEN?.trim() ?? "";
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_TIMEOUT_MS = 15_000;

function jsonResponse(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function isAuthorized(req) {
  if (!RUNNER_TOKEN) return true;
  const auth = req.headers.authorization ?? "";
  const prefix = "Bearer ";
  if (!auth.startsWith(prefix)) return false;
  const provided = Buffer.from(auth.slice(prefix.length).trim(), "utf8");
  const expected = Buffer.from(RUNNER_TOKEN, "utf8");
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error("BODY_TOO_LARGE");
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function resolveSafePath(workdir, rawRelPath) {
  const normalized = String(rawRelPath ?? "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  const resolved = path.resolve(workdir, normalized);
  if (!resolved.startsWith(workdir + path.sep) && resolved !== workdir) {
    throw new Error(`Unsafe file path rejected: ${rawRelPath}`);
  }
  return resolved;
}

function runIsolatedProcess({ cmd, args, cwd, timeoutMs }) {
  return new Promise((resolve) => {
    const start = Date.now();
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const child = spawn(cmd, args, {
      cwd,
      detached: true,
      env: {
        PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
        HOME: cwd,
        TMPDIR: cwd,
        LANG: "C.UTF-8",
        NO_COLOR: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    const killGroup = () => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        try {
          child.kill("SIGKILL");
        } catch {
          // process already exited
        }
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8").slice(0, MAX_OUTPUT_BYTES - stdout.length);
      }
    });

    child.stderr.on("data", (chunk) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8").slice(0, MAX_OUTPUT_BYTES - stderr.length);
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        status: "failed",
        exitCode: 1,
        stdout,
        stderr: err.message,
        durationMs: Date.now() - start,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      const exitCode = typeof code === "number" ? code : 1;
      resolve({
        status: timedOut ? "timed_out" : exitCode === 0 ? "passed" : "failed",
        exitCode,
        stdout,
        stderr: timedOut && !stderr ? `Execution timed out after ${timeoutMs}ms.` : stderr,
        durationMs: Date.now() - start,
      });
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    jsonResponse(res, 200, {
      status: "ok",
      service: "campusgrow-execution-runner",
      runtimes: ["node22", "python312"],
      authRequired: Boolean(RUNNER_TOKEN),
    });
    return;
  }

  if (req.method !== "POST") {
    jsonResponse(res, 405, { error: "Method not allowed" });
    return;
  }

  if (!isAuthorized(req)) {
    jsonResponse(res, 401, { error: "Unauthorized execution runner token" });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === "BODY_TOO_LARGE";
    jsonResponse(res, tooLarge ? 413 : 400, {
      error: tooLarge ? "Payload exceeds 2MB limit." : "Invalid JSON payload.",
    });
    return;
  }

  const runtime = body.runtime === "python312" ? "python312" : "node22";
  const timeoutMs = Math.min(
    Math.max(Number(body.timeoutMs ?? 10_000) || 10_000, 1_000),
    MAX_TIMEOUT_MS,
  );

  const workdir = await mkdtemp(path.join(os.tmpdir(), `cg-exec-${randomUUID().slice(0, 8)}-`));

  try {
    if (body.mode === "command") {
      const files = Array.isArray(body.files) ? body.files.slice(0, 50) : [];
      for (const file of files) {
        if (!file || typeof file.path !== "string") continue;
        const target = resolveSafePath(workdir, file.path);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, String(file.content ?? ""), "utf8");
      }

      const command = String(body.command ?? "").trim();
      if (!command || command.length > 1000) {
        jsonResponse(res, 400, { error: "Invalid command." });
        return;
      }

      const result = await runIsolatedProcess({
        cmd: "/bin/sh",
        args: ["-c", command],
        cwd: workdir,
        timeoutMs,
      });
      jsonResponse(res, 200, result);
      return;
    }

    const code = String(body.code ?? "");
    if (!code.trim()) {
      jsonResponse(res, 400, { error: "Code payload cannot be empty." });
      return;
    }

    const entryFile = runtime === "python312" ? "main.py" : "main.mjs";
    await writeFile(path.join(workdir, entryFile), code, "utf8");

    const result = await runIsolatedProcess({
      cmd: runtime === "python312" ? "python3" : "node",
      args: [entryFile],
      cwd: workdir,
      timeoutMs,
    });
    jsonResponse(res, 200, result);
  } catch (err) {
    jsonResponse(res, 500, {
      status: "failed",
      exitCode: 1,
      stdout: "",
      stderr: err instanceof Error ? err.message : "Runner error",
      durationMs: 0,
    });
  } finally {
    await rm(workdir, { recursive: true, force: true }).catch(() => {});
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[campusgrow-execution-runner] listening on :${PORT}`);
});
