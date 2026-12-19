import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getProviderReadiness } from "@/lib/env";
import { getDb } from "@/server/db";

export async function GET() {
  let database: "connected" | "error" = "error";
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    database = "connected";
  } catch {
    database = "error";
  }

  const providers = getProviderReadiness();
  return NextResponse.json(
    {
      status: database === "connected" ? "ok" : "degraded",
      service: "campusgrow",
      database,
      coreEnv: providers.coreEnv,
      providers,
      timestamp: new Date().toISOString(),
    },
    { status: database === "connected" ? 200 : 503 },
  );
}
