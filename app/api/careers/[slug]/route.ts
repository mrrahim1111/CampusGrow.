import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getCareerProfileDetail } from "@/server/services/curriculum-engine";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  return handleApiRoute(async () => {
    await requireSession();
    const { slug } = await context.params;
    const detail = await getCareerProfileDetail(slug);
    return NextResponse.json(detail);
  });
}
