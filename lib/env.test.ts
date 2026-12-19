import { describe, expect, it } from "vitest";
import { getProviderReadiness } from "./env";

describe("getProviderReadiness", () => {
  it("reports missing integrations truthfully when secrets are unset", () => {
    const readiness = getProviderReadiness({
      NODE_ENV: "test",
      CAMPUSGROW_STORAGE_DIR: ".campusgrow-storage",
    });

    expect(readiness.coreEnv).toEqual({
      databaseUrlConfigured: false,
      authSecretConfigured: false,
    });
    expect(readiness.aiMentor).toEqual({
      configured: false,
      gemini: false,
      ollama: false,
    });
    expect(readiness.isolatedExecution).toEqual({
      configured: false,
      e2b: false,
      runnerUrl: false,
    });
    expect(readiness.objectStorage).toEqual({
      localFallback: true,
      remoteS3: false,
    });
    expect(readiness.email).toEqual({
      configured: false,
      resend: false,
      webhook: false,
    });
    expect(readiness.oauth).toEqual({
      google: false,
      github: false,
      microsoft: false,
    });
  });

  it("detects configured AI, OAuth, execution, and S3 providers without exposing values", () => {
    const readiness = getProviderReadiness({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@db.example.com:6543/postgres",
      BETTER_AUTH_SECRET: "1234567890123456",
      GEMINI_API_KEY: "test-key",
      E2B_API_KEY: "e2b-key",
      GOOGLE_CLIENT_ID: "cid",
      GOOGLE_CLIENT_SECRET: "csec",
      STORAGE_ENDPOINT: "https://r2.example",
      STORAGE_BUCKET: "cg",
      STORAGE_ACCESS_KEY_ID: "ak",
      STORAGE_SECRET_ACCESS_KEY: "sk",
    });

    expect(readiness.coreEnv).toEqual({
      databaseUrlConfigured: true,
      authSecretConfigured: true,
    });
    expect(readiness.aiMentor).toEqual({
      configured: true,
      gemini: true,
      ollama: false,
    });
    expect(readiness.isolatedExecution).toEqual({
      configured: true,
      e2b: true,
      runnerUrl: false,
    });
    expect(readiness.objectStorage).toEqual({
      localFallback: false,
      remoteS3: true,
    });
    expect(readiness.oauth.google).toBe(true);
    expect(readiness.oauth.github).toBe(false);
  });
});
