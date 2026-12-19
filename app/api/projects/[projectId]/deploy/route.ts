import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { findOwnedProject } from "@/server/db/repositories/project-repository";
import { handleApiRoute } from "@/server/http/handler";
import {
  listDeploymentTargets,
  listProjectDeployments,
  prepareOrExecuteDeployment,
} from "@/server/services/deployment-service";

const deploySchema = z.object({
  provider: z.enum([
    "vercel",
    "cloudflare_pages",
    "cloudflare_workers",
    "github_pages",
    "self_hosted",
  ]),
  environment: z.enum(["preview", "production"]).default("preview"),
  executeLive: z.boolean().default(false),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const owned = await findOwnedProject(session.user.id, projectId);
    if (!owned) {
      throw new AppError("NOT_FOUND", "Project not found.", 404);
    }
    const deployments = await listProjectDeployments(session.user.id, projectId);
    return NextResponse.json({
      targets: listDeploymentTargets(),
      deployments,
    });
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const parsed = deploySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid deployment request.", 400);
    }
    const deployment = await prepareOrExecuteDeployment({
      userId: session.user.id,
      projectId,
      ...parsed.data,
    });
    return NextResponse.json({ deployment });
  });
}
