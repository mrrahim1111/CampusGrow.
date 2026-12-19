import { existsSync } from "node:fs";
import { z } from "zod";

// Next.js loads .env.local for the app, but standalone scripts (like seeding)
// need to load it themselves. Existing process environment values take priority.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z.string().url().optional(),
);

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: optionalUrl,
  DATABASE_URL: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().min(16).optional(),
  ),
  BETTER_AUTH_URL: optionalUrl,
  VERCEL_URL: z.string().optional(),
  VERCEL_BRANCH_URL: z.string().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  MICROSOFT_CLIENT_ID: z.string().optional(),
  MICROSOFT_CLIENT_SECRET: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  OLLAMA_BASE_URL: optionalUrl,
  OLLAMA_MODEL: z.string().optional(),
  E2B_API_KEY: z.string().optional(),
  EXECUTION_RUNNER_URL: optionalUrl,
  YOUTUBE_API_KEY: z.string().optional(),
  GITHUB_TOKEN: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_WEBHOOK_URL: optionalUrl,
  CAMPUSGROW_STORAGE_DIR: z.string().optional(),
  STORAGE_ENDPOINT: optionalUrl,
  STORAGE_REGION: z.string().optional(),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_ACCESS_KEY_ID: z.string().optional(),
  STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv && process.env.NODE_ENV !== "test") {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.issues
        .map((issue) => issue.path.join("."))
        .join(", ")}`,
    );
  }

  if (process.env.NODE_ENV !== "test") {
    cachedEnv = parsed.data;
  }
  return parsed.data;
}

export interface ProviderReadiness {
  coreEnv: {
    databaseUrlConfigured: boolean;
    authSecretConfigured: boolean;
  };
  aiMentor: {
    configured: boolean;
    gemini: boolean;
    ollama: boolean;
  };
  isolatedExecution: {
    configured: boolean;
    e2b: boolean;
    runnerUrl: boolean;
  };
  objectStorage: {
    localFallback: boolean;
    remoteS3: boolean;
  };
  email: {
    configured: boolean;
    resend: boolean;
    webhook: boolean;
  };
  oauth: {
    google: boolean;
    github: boolean;
    microsoft: boolean;
  };
}

/**
 * Returns non-secret boolean flags describing which runtime integrations are configured.
 */
export function getProviderReadiness(env: ServerEnv = getServerEnv()): ProviderReadiness {
  const gemini = Boolean(env.GEMINI_API_KEY?.trim());
  const ollama = Boolean(env.OLLAMA_BASE_URL?.trim());
  const e2b = Boolean(env.E2B_API_KEY?.trim());
  const runnerUrl = Boolean(env.EXECUTION_RUNNER_URL?.trim());
  const resend = Boolean(env.RESEND_API_KEY?.trim());
  const webhook = Boolean(env.EMAIL_WEBHOOK_URL?.trim());
  const remoteS3 = Boolean(
    env.STORAGE_ENDPOINT?.trim() &&
      env.STORAGE_BUCKET?.trim() &&
      env.STORAGE_ACCESS_KEY_ID?.trim() &&
      env.STORAGE_SECRET_ACCESS_KEY?.trim(),
  );

  return {
    coreEnv: {
      databaseUrlConfigured: Boolean(env.DATABASE_URL?.trim()),
      authSecretConfigured: Boolean(env.BETTER_AUTH_SECRET?.trim()),
    },
    aiMentor: {
      configured: gemini || ollama,
      gemini,
      ollama,
    },
    isolatedExecution: {
      configured: e2b || runnerUrl,
      e2b,
      runnerUrl,
    },
    objectStorage: {
      localFallback: Boolean(env.CAMPUSGROW_STORAGE_DIR?.trim()) || !remoteS3,
      remoteS3,
    },
    email: {
      configured: resend || webhook,
      resend,
      webhook,
    },
    oauth: {
      google: Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()),
      github: Boolean(env.GITHUB_CLIENT_ID?.trim() && env.GITHUB_CLIENT_SECRET?.trim()),
      microsoft: Boolean(env.MICROSOFT_CLIENT_ID?.trim() && env.MICROSOFT_CLIENT_SECRET?.trim()),
    },
  };
}
