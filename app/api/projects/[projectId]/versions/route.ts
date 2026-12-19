import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { findOwnedProject } from "@/server/db/repositories/project-repository";
import { handleApiRoute } from "@/server/http/handler";
import {
  computeLineDiff,
  createProjectVersionSnapshot,
  listProjectVersions,
  rollbackProjectToVersion,
} from "@/server/services/version-service";

const versionActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("commit"),
    commitMessage: z.string().trim().min(2).max(200),
    branchName: z.string().trim().max(80).optional(),
  }),
  z.object({
    action: z.literal("rollback"),
    versionId: z.string().uuid(),
  }),
]);

export async function GET(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const owned = await findOwnedProject(session.user.id, projectId);
    if (!owned) {
      throw new AppError("NOT_FOUND", "Project not found.", 404);
    }

    const versions = await listProjectVersions(session.user.id, projectId);
    const { searchParams } = new URL(req.url);
    const filePath = searchParams.get("path");
    const fromId = searchParams.get("fromId");
    const toId = searchParams.get("toId");

    if (filePath && toId) {
      const toVer = versions.find((v) => v.id === toId);
      const fromVer = fromId ? versions.find((v) => v.id === fromId) : undefined;
      const before =
        fromVer?.filesSnapshotJson?.find((f) => f.path === filePath)?.content ?? "";
      const after =
        toVer?.filesSnapshotJson?.find((f) => f.path === filePath)?.content ?? "";
      return NextResponse.json({
        versions,
        diff: computeLineDiff(before, after),
      });
    }

    return NextResponse.json({ versions });
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const owned = await findOwnedProject(session.user.id, projectId);
    if (!owned) {
      throw new AppError("NOT_FOUND", "Project not found.", 404);
    }

    const body = await req.json();
    const parsed = versionActionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid version action.", 400);
    }

    if (parsed.data.action === "rollback") {
      const version = await rollbackProjectToVersion({
        userId: session.user.id,
        projectId,
        versionId: parsed.data.versionId,
      });
      return NextResponse.json({ version });
    }

    const version = await createProjectVersionSnapshot({
      userId: session.user.id,
      projectId,
      commitMessage: parsed.data.commitMessage,
      branchName: parsed.data.branchName,
    });
    return NextResponse.json({ version }, { status: 201 });
  });
}
