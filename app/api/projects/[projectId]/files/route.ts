import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getStudentProjectDetail,
  getStudentProjectFile,
  removeStudentProjectFile,
  renameStudentProjectFile,
  saveStudentProjectFile,
} from "@/server/services/project-service";

export async function GET(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const { searchParams } = new URL(req.url);
    const filePath = searchParams.get("path");
    if (filePath) {
      const result = await getStudentProjectFile(
        session.user.id,
        projectId,
        filePath,
      );
      return NextResponse.json(result);
    }

    const detail = await getStudentProjectDetail(session.user.id, projectId);
    return NextResponse.json({ files: detail.files });
  });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const result = await saveStudentProjectFile(session.user.id, projectId, body);
    return NextResponse.json(result);
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const result = await renameStudentProjectFile(session.user.id, projectId, body);
    return NextResponse.json(result);
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const { searchParams } = new URL(req.url);
    const filePath = searchParams.get("path");
    if (!filePath) {
      throw new AppError("BAD_REQUEST", "path query parameter is required.", 400);
    }
    const deleted = await removeStudentProjectFile(
      session.user.id,
      projectId,
      filePath,
    );
    return NextResponse.json({ deletedPath: deleted.path });
  });
}
