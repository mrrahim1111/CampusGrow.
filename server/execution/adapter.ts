import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export interface ExecutionRequest {
  runtime: "node22" | "python312";
  code: string;
  timeoutMs?: number;
}

export interface ExecutionResult {
  status: "passed" | "failed" | "timed_out";
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

/**
 * Isolated execution boundary.
 * Never executes arbitrary student code inside the Next.js web process.
 */
export async function runInIsolatedSandbox(
  req: ExecutionRequest,
): Promise<ExecutionResult> {
  if (!req.code.trim()) {
    throw new AppError("BAD_REQUEST", "Code payload cannot be empty.", 400);
  }
  if (req.code.length > 20_000) {
    throw new AppError(
      "BAD_REQUEST",
      "Code exceeds the 20,000 character execution limit.",
      400,
    );
  }

  const timeoutMs = Math.min(Math.max(req.timeoutMs ?? 10_000, 1_000), 15_000);
  const { E2B_API_KEY, EXECUTION_RUNNER_URL } = getServerEnv();

  // Option A: Dedicated remote isolated runner service (e.g. microVM / locked worker container)
  if (EXECUTION_RUNNER_URL) {
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);
    try {
      const response = await fetch(EXECUTION_RUNNER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runtime: req.runtime,
          code: req.code,
          timeoutMs,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `Execution runner returned status ${response.status}.`,
          502,
        );
      }

      const data = (await response.json()) as Partial<ExecutionResult>;
      const exitCode = typeof data.exitCode === "number" ? data.exitCode : 1;
      const status =
        data.status === "timed_out"
          ? "timed_out"
          : exitCode === 0
            ? "passed"
            : "failed";

      return {
        status,
        exitCode,
        stdout: String(data.stdout ?? ""),
        stderr: String(data.stderr ?? ""),
        durationMs:
          typeof data.durationMs === "number"
            ? data.durationMs
            : Date.now() - start,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        "Configured isolated execution runner is unreachable.",
        503,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  // Option B: E2B Sandboxes REST API
  if (E2B_API_KEY) {
    const start = Date.now();
    const templateId = req.runtime === "python312" ? "code-interpreter-v1" : "base";
    let sandboxId: string | null = null;

    try {
      const createRes = await fetch("https://api.e2b.dev/sandboxes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": E2B_API_KEY,
        },
        body: JSON.stringify({ templateID: templateId, timeout: 60 }),
      });

      if (!createRes.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `E2B sandbox provisioning failed (HTTP ${createRes.status}).`,
          502,
        );
      }

      const created = (await createRes.json()) as {
        sandboxID?: string;
        sandboxId?: string;
      };
      sandboxId = created.sandboxID ?? created.sandboxId ?? null;
      if (!sandboxId) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          "E2B sandbox returned no sandbox ID.",
          502,
        );
      }

      const cmd =
        req.runtime === "python312"
          ? `python3 - <<'__CG_EOF__'\n${req.code}\n__CG_EOF__`
          : `node - <<'__CG_EOF__'\n${req.code}\n__CG_EOF__`;

      const execRes = await fetch(
        `https://api.e2b.dev/sandboxes/${encodeURIComponent(sandboxId)}/commands`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": E2B_API_KEY,
          },
          body: JSON.stringify({ cmd, timeout: Math.ceil(timeoutMs / 1000) }),
        },
      );

      if (!execRes.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `E2B sandbox command failed (HTTP ${execRes.status}).`,
          502,
        );
      }

      const out = (await execRes.json()) as {
        exitCode?: number;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      const exitCode = typeof out.exitCode === "number" ? out.exitCode : 1;
      return {
        status: exitCode === 0 ? "passed" : "failed",
        exitCode,
        stdout: out.stdout ?? "",
        stderr: out.stderr ?? out.error ?? "",
        durationMs: Date.now() - start,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        "E2B execution sandbox is unreachable.",
        503,
      );
    } finally {
      if (sandboxId) {
        await fetch(
          `https://api.e2b.dev/sandboxes/${encodeURIComponent(sandboxId)}`,
          {
            method: "DELETE",
            headers: { "X-API-Key": E2B_API_KEY },
          },
        ).catch(() => {});
      }
    }
  }

  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "Isolated code execution sandbox is not configured yet (set E2B_API_KEY or EXECUTION_RUNNER_URL).",
    503,
  );
}

export interface ProjectCommandRequest {
  runtime: "node22" | "python312";
  command: string;
  files: Array<{ path: string; content: string }>;
  timeoutMs?: number;
}

export interface ProjectCommandResult extends ExecutionResult {
  providerKind: "runner" | "e2b";
  previewUrl?: string | null;
}

export function getExecutionCapabilities() {
  const { EXECUTION_RUNNER_URL, E2B_API_KEY } = getServerEnv();
  const hasRunner = Boolean(EXECUTION_RUNNER_URL?.trim());
  const hasE2b = Boolean(E2B_API_KEY?.trim());
  return {
    configured: hasRunner || hasE2b,
    providerKind: hasRunner ? "runner" : hasE2b ? "e2b" : "unconfigured",
    supportedRuntimes: hasRunner || hasE2b ? ["node22", "python312"] : [],
    cpuLimit: "1 vCPU",
    memoryMb: 512,
    timeoutSeconds: 15,
  } as const;
}

const BLOCKED_HOST_COMMANDS = /(?:^|\s)(?:rm\s+-rf\s+\/|shutdown|reboot|mkfs|dd\s+if=)/i;

export async function runIsolatedProjectCommand(
  req: ProjectCommandRequest,
): Promise<ProjectCommandResult> {
  const cleanCommand = req.command.trim();
  if (!cleanCommand) {
    throw new AppError("BAD_REQUEST", "Terminal command cannot be empty.", 400);
  }
  if (cleanCommand.length > 1_000 || BLOCKED_HOST_COMMANDS.test(cleanCommand)) {
    throw new AppError("BAD_REQUEST", "Command rejected by sandbox policy.", 400);
  }

  const timeoutMs = Math.min(Math.max(req.timeoutMs ?? 12_000, 1_000), 15_000);
  const { EXECUTION_RUNNER_URL, EXECUTION_RUNNER_TOKEN, E2B_API_KEY } =
    getServerEnv();

  if (EXECUTION_RUNNER_URL) {
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (EXECUTION_RUNNER_TOKEN?.trim()) {
        headers.Authorization = `Bearer ${EXECUTION_RUNNER_TOKEN.trim()}`;
      }
      const response = await fetch(EXECUTION_RUNNER_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "command",
          runtime: req.runtime,
          command: cleanCommand,
          files: req.files.slice(0, 40),
          timeoutMs,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `Cloud runner returned status ${response.status}.`,
          502,
        );
      }

      const data = (await response.json()) as Partial<ProjectCommandResult>;
      const exitCode = typeof data.exitCode === "number" ? data.exitCode : 1;
      return {
        providerKind: "runner",
        status:
          data.status === "timed_out"
            ? "timed_out"
            : exitCode === 0
              ? "passed"
              : "failed",
        exitCode,
        stdout: String(data.stdout ?? ""),
        stderr: String(data.stderr ?? ""),
        durationMs:
          typeof data.durationMs === "number"
            ? data.durationMs
            : Date.now() - start,
        previewUrl: typeof data.previewUrl === "string" ? data.previewUrl : null,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        "Configured isolated cloud runner is unreachable.",
        503,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  if (E2B_API_KEY) {
    const start = Date.now();
    const templateId = req.runtime === "python312" ? "code-interpreter-v1" : "base";
    let sandboxId: string | null = null;
    try {
      const createRes = await fetch("https://api.e2b.dev/sandboxes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": E2B_API_KEY,
        },
        body: JSON.stringify({ templateID: templateId, timeout: 60 }),
      });
      if (!createRes.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `E2B sandbox provisioning failed (HTTP ${createRes.status}).`,
          502,
        );
      }
      const created = (await createRes.json()) as {
        sandboxID?: string;
        sandboxId?: string;
      };
      sandboxId = created.sandboxID ?? created.sandboxId ?? null;
      if (!sandboxId) {
        throw new AppError("PROVIDER_UNAVAILABLE", "E2B returned no sandbox ID.", 502);
      }

      // Write files into isolated /home/user/workspace via base64 safely
      const materializeScript = req.files
        .slice(0, 30)
        .map((f) => {
          const safeRel = f.path.replace(/[^a-zA-Z0-9_./-]/g, "");
          const dir = safeRel.includes("/") ? safeRel.split("/").slice(0, -1).join("/") : ".";
          const b64 = Buffer.from(f.content, "utf8").toString("base64");
          return `mkdir -p "/home/user/app/${dir}" && echo "${b64}" | base64 -d > "/home/user/app/${safeRel}"`;
        })
        .join(" && ");

      const fullCmd = `mkdir -p /home/user/app && ${materializeScript ? `${materializeScript} && ` : ""}cd /home/user/app && ${cleanCommand}`;

      const execRes = await fetch(
        `https://api.e2b.dev/sandboxes/${encodeURIComponent(sandboxId)}/commands`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": E2B_API_KEY,
          },
          body: JSON.stringify({ cmd: fullCmd, timeout: Math.ceil(timeoutMs / 1000) }),
        },
      );
      if (!execRes.ok) {
        throw new AppError(
          "PROVIDER_UNAVAILABLE",
          `E2B sandbox command failed (HTTP ${execRes.status}).`,
          502,
        );
      }
      const out = (await execRes.json()) as {
        exitCode?: number;
        stdout?: string;
        stderr?: string;
        error?: string;
      };
      const exitCode = typeof out.exitCode === "number" ? out.exitCode : 1;
      return {
        providerKind: "e2b",
        status: exitCode === 0 ? "passed" : "failed",
        exitCode,
        stdout: out.stdout ?? "",
        stderr: out.stderr ?? out.error ?? "",
        durationMs: Date.now() - start,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError("PROVIDER_UNAVAILABLE", "E2B sandbox is unreachable.", 503);
    } finally {
      if (sandboxId) {
        await fetch(
          `https://api.e2b.dev/sandboxes/${encodeURIComponent(sandboxId)}`,
          { method: "DELETE", headers: { "X-API-Key": E2B_API_KEY } },
        ).catch(() => {});
      }
    }
  }

  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "Isolated terminal execution requires EXECUTION_RUNNER_URL or E2B_API_KEY. CampusGrow never executes untrusted project commands on the main host.",
    503,
  );
}
