import { NextResponse } from "next/server";
import { handleApiRoute } from "@/server/http/handler";
import { getRoleCatalog } from "@/server/services/career-service";

export async function GET() {
  return handleApiRoute(async () => {
    const roles = await getRoleCatalog();
    return NextResponse.json({ roles });
  });
}
