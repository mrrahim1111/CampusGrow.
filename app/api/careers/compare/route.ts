import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { compareCareerRoles } from "@/server/services/curriculum-engine";

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    await requireSession();
    const { searchParams } = new URL(req.url);
    const raw = searchParams.get("slugs") ?? "";
    const slugs = raw.split(",").map((s) => s.trim());
    const comparisons = await compareCareerRoles(slugs);
    return NextResponse.json({ comparisons });
  });
}
