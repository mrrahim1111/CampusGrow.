import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getOptionalSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { verifications } from "@/server/db/schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.redirect(
      new URL("/sign-in?error=mobile_auth_failed", req.url),
    );
  }

  const rawCode = crypto.randomBytes(32).toString("base64url");
  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const expiresAt = new Date(Date.now() + 120_000); // 2 minutes, single use

  const db = getDb();
  await db.insert(verifications).values({
    id: crypto.randomUUID(),
    identifier: `mobile-oauth:${codeHash}`,
    value: session.user.id,
    expiresAt,
  });

  const deepLink = `campusgrow://auth-callback?code=${encodeURIComponent(rawCode)}`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Returning to CampusGrow...</title>
    <meta http-equiv="refresh" content="0;url=${deepLink}" />
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #F6FAF8; color: #062B50; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; text-align: center; }
      .card { background: #fff; border: 1px solid #DCE5E2; border-radius: 24px; padding: 28px 24px; max-width: 340px; width: 100%; box-shadow: 0 12px 32px rgba(6,43,80,.08); }
      a { display: inline-block; margin-top: 16px; background: #00A878; color: #fff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 14px; font-size: 14px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1 style="font-size:18px;margin:0 0 8px;">Signed in!</h1>
      <p style="font-size:13px;color:#475569;margin:0;">Returning you to the CampusGrow app...</p>
      <a href="${deepLink}">Open CampusGrow</a>
    </div>
    <script>window.location.replace(${JSON.stringify(deepLink)});</script>
  </body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
