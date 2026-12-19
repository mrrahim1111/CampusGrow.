import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { listCareerDomainsAndRoles } from "@/server/services/curriculum-engine";

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    await requireSession();
    const { searchParams } = new URL(req.url);
    const domainSlug = searchParams.get("domain") ?? undefined;
    const query = searchParams.get("q") ?? undefined;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const limit = Number(searchParams.get("limit") ?? "24") || 24;
    const data = await listCareerDomainsAndRoles({
      domainSlug,
      query,
      page,
      limit,
    });
    return NextResponse.json(data);
  });
}
