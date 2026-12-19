import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getCurriculumCatalog } from "@/server/services/learning-service";

export async function GET() {
  return handleApiRoute(async () => {
    await requireSession();
    const tracks = await getCurriculumCatalog();
    return NextResponse.json({ tracks });
  });
}
