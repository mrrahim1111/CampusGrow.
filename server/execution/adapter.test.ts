import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { runInIsolatedSandbox, runIsolatedProjectCommand } from "./adapter";

describe("Isolated execution adapter", () => {
  const prevUrl = process.env.EXECUTION_RUNNER_URL;
  const prevToken = process.env.EXECUTION_RUNNER_TOKEN;
  const prevE2b = process.env.E2B_API_KEY;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (prevUrl === undefined) delete process.env.EXECUTION_RUNNER_URL;
    else process.env.EXECUTION_RUNNER_URL = prevUrl;
    if (prevToken === undefined) delete process.env.EXECUTION_RUNNER_TOKEN;
    else process.env.EXECUTION_RUNNER_TOKEN = prevToken;
    if (prevE2b === undefined) delete process.env.E2B_API_KEY;
    else process.env.E2B_API_KEY = prevE2b;
  });

  it("forwards bearer token and executes snippet and command payloads via EXECUTION_RUNNER_URL", async () => {
    process.env.EXECUTION_RUNNER_URL = "http://127.0.0.1:8787";
    process.env.EXECUTION_RUNNER_TOKEN = "runner-secret-token";
    delete process.env.E2B_API_KEY;

    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer runner-secret-token");
      return new Response(
        JSON.stringify({
          status: "passed",
          exitCode: 0,
          stdout: "ok\n",
          stderr: "",
          durationMs: 12,
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const snippet = await runInIsolatedSandbox({
      runtime: "node22",
      code: "console.log('ok');",
    });
    expect(snippet.status).toBe("passed");
    expect(snippet.stdout).toBe("ok\n");

    const cmd = await runIsolatedProjectCommand({
      runtime: "python312",
      command: "python3 main.py",
      files: [{ path: "main.py", content: "print('ok')" }],
    });
    expect(cmd.providerKind).toBe("runner");
    expect(cmd.exitCode).toBe(0);
  });

  it("rejects empty commands and missing sandbox config explicitly", async () => {
    delete process.env.EXECUTION_RUNNER_URL;
    delete process.env.E2B_API_KEY;

    await expect(
      runIsolatedProjectCommand({
        runtime: "node22",
        command: "   ",
        files: [],
      }),
    ).rejects.toThrow(AppError);

    await expect(
      runIsolatedProjectCommand({
        runtime: "node22",
        command: "node -v",
        files: [],
      }),
    ).rejects.toThrow(AppError);
  });
});
