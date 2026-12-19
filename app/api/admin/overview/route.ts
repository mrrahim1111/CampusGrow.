import { NextResponse } from "next/server";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getAdminOverview } from "@/server/services/admin-service";

export async function GET() {
  return handleApiRoute(async () => {
    await requireAdminSession();
    const overview = await getAdminOverview();
    return NextResponse.json(overview);
  });
}
