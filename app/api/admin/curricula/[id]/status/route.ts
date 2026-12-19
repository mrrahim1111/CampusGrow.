import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminTransitionCurriculumStatus } from "@/server/services/admin-service";

const statusSchema = z.object({
  status: z.enum(["draft", "under_review", "approved", "published", "archived"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const { id } = await context.params;
    const parsed = statusSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid status transition.", 400);
    }
    const result = await adminTransitionCurriculumStatus(
      session.user.id,
      id,
      parsed.data.status,
    );
    return NextResponse.json(result);
  });
}
