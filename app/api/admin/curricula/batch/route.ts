import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminBatchGenerateDrafts } from "@/server/services/admin-service";

const batchSchema = z.object({
  roleSlugs: z.array(z.string().min(1)).min(1).max(5),
});

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const parsed = batchSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Provide 1 to 5 roleSlugs.", 400);
    }
    const results = await adminBatchGenerateDrafts(
      session.user.id,
      parsed.data.roleSlugs,
    );
    return NextResponse.json({ results });
  });
}
