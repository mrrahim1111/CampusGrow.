import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getMentorModelsRegistry } from "@/server/services/mentor-service";

export async function GET() {
  return handleApiRoute(async () => {
    await requireSession();
    const registry = await getMentorModelsRegistry();
    return NextResponse.json(registry);
  });
}
