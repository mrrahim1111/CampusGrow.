import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminGenerateCurriculumDraft } from "@/server/services/admin-service";

const genSchema = z.object({
  roleSlug: z.string().min(1),
});

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const parsed = genSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "roleSlug is required.", 400);
    }
    const result = await adminGenerateCurriculumDraft(
      session.user.id,
      parsed.data.roleSlug,
    );
    return NextResponse.json(result, { status: 201 });
  });
}
