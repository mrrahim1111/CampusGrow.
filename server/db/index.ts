import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

let client: ReturnType<typeof postgres> | null = null;

function shouldRequireSsl(databaseUrl: string): boolean {
  const isLocalHost =
    databaseUrl.includes("localhost") ||
    databaseUrl.includes("127.0.0.1") ||
    databaseUrl.includes("::1");
  return !isLocalHost && !databaseUrl.includes("sslmode=disable");
}

export function getDb() {
  const { DATABASE_URL, NODE_ENV } = getServerEnv();
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!client) {
    client = postgres(DATABASE_URL, {
      // Required when connecting through Supabase/PgBouncer transaction poolers (port 6543).
      prepare: false,
      fetch_types: false,
      max_pipeline: 1,
      max: NODE_ENV === "production" ? 10 : 5,
      idle_timeout: 20,
      connect_timeout: 15,
      ...(shouldRequireSsl(DATABASE_URL) ? { ssl: "require" } : {}),
    });
  }

  return drizzle(client, { schema });
}
