import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { getExecutionCapabilities } from "@/server/execution/adapter";
import { handleApiRoute } from "@/server/http/handler";
import { getStackByCategory, STACK_CATALOG } from "@/server/projects/stacks";

export async function GET() {
  return handleApiRoute(async () => {
    await requireSession();
    return NextResponse.json({
      technologies: STACK_CATALOG,
      byCategory: getStackByCategory(),
      executionCapabilities: getExecutionCapabilities(),
    });
  });
}
