import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { makeSignature } from "better-auth/crypto";
import { getAuth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { users, verifications } from "@/server/db/schema";
import { getStudentProfile } from "@/server/services/profile-service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawCode = url.searchParams.get("code")?.trim() ?? "";

  if (!rawCode || rawCode.length < 20) {
    return NextResponse.redirect(new URL("/sign-in?error=invalid_mobile_code", url.origin));
  }

  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const db = getDb();

  // Atomically consume the single-use code
  const [consumed] = await db
    .delete(verifications)
    .where(
      and(
        eq(verifications.identifier, `mobile-oauth:${codeHash}`),
        gt(verifications.expiresAt, new Date()),
      ),
    )
    .returning();

  if (!consumed) {
    return NextResponse.redirect(new URL("/sign-in?error=expired_mobile_code", url.origin));
  }

  const userId = consumed.value;
  const [userRow] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId));

  if (!userRow) {
    return NextResponse.redirect(new URL("/sign-in?error=account_not_found", url.origin));
  }

  const auth = getAuth();
  const ctx = await auth.$context;
  const createdSession = await ctx.internalAdapter.createSession(userId);
  const signature = await makeSignature(createdSession.token, ctx.secret);

  const profile = await getStudentProfile(userRow.id, userRow.email);
  const nextPath =
    !profile || profile.onboardingStep !== "completed"
      ? "/onboarding"
      : "/dashboard";

  const response = NextResponse.redirect(new URL(nextPath, url.origin));
  const cookieMeta = ctx.authCookies.sessionToken;
  response.cookies.set(
    cookieMeta.name,
    `${createdSession.token}.${signature}`,
    {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieMeta.attributes.secure ?? true,
      path: "/",
      maxAge: ctx.sessionConfig.expiresIn,
    },
  );
  response.headers.set("Cache-Control", "no-store");

  return response;
}
