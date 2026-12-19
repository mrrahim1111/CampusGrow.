import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getServerEnv } from "@/lib/env";
import { getDb } from "@/server/db";
import * as schema from "@/server/db/schema";
import { sendTransactionalEmail } from "@/server/email/adapter";

let authInstance: ReturnType<typeof createAuth> | null = null;

export function getConfiguredSocialProviders() {
  const env = getServerEnv();
  return {
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    microsoft: Boolean(env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET),
  };
}

function createAuth() {
  const env = getServerEnv();

  const socialProviders: Record<
    string,
    { clientId: string; clientSecret: string }
  > = {};

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    };
  }

  if (env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET) {
    socialProviders.microsoft = {
      clientId: env.MICROSOFT_CLIENT_ID,
      clientSecret: env.MICROSOFT_CLIENT_SECRET,
    };
  }

  const vercelOrigins = [
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_URL,
  ]
    .filter((host): host is string => Boolean(host?.trim()))
    .map((host) => `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`);

  const staticOrigins = Array.from(
    new Set(
      [
        env.BETTER_AUTH_URL,
        env.NEXT_PUBLIC_APP_URL,
        ...vercelOrigins,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://localhost:3000",
      ].filter((v): v is string => Boolean(v)),
    ),
  );

  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL ?? env.NEXT_PUBLIC_APP_URL ?? vercelOrigins[0],
    trustedOrigins: (request) => {
      if (!request) {
        return staticOrigins;
      }
      const isLocalApp =
        (env.BETTER_AUTH_URL ?? "").includes("localhost") ||
        (env.BETTER_AUTH_URL ?? "").includes("127.0.0.1") ||
        env.NODE_ENV !== "production";

      const origin = request.headers.get("origin");
      if (
        isLocalApp &&
        origin &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return [...staticOrigins, origin];
      }
      return staticOrigins;
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "student",
          input: false,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      async sendResetPassword({ user, url }) {
        await sendTransactionalEmail({
          to: user.email,
          subject: "Reset your CampusGrow password",
          text: `Hello ${user.name || "Student"},\n\nUse this link to reset your CampusGrow password:\n${url}\n\nIf you did not request this, you can safely ignore this message.`,
        });
      },
    },
    socialProviders,
  });
}

export function getAuth() {
  if (!authInstance) {
    authInstance = createAuth();
  }
  return authInstance;
}
