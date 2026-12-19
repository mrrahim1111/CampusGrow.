import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { projectSubmissions, projectTemplates } from "@/server/db/schema";
import { handleApiRoute } from "@/server/http/handler";
import { logLearningActivity } from "@/server/services/learning-service";
import { createNotification } from "@/server/services/notification-service";
import { recalculateStudentSkills } from "@/server/services/skill-service";

const submitSchema = z.object({
  templateId: z.string().uuid(),
  submissionUrl: z.string().url().optional().or(z.literal("")),
  notes: z.string().trim().min(10).max(4000),
});

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const db = getDb();
    const [templates, submissions] = await Promise.all([
      db.select().from(projectTemplates),
      db
        .select()
        .from(projectSubmissions)
        .where(eq(projectSubmissions.userId, session.user.id))
        .orderBy(desc(projectSubmissions.createdAt)),
    ]);
    return NextResponse.json({ templates, submissions });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const parsed = submitSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid submission.",
        400,
      );
    }

    const db = getDb();
    const [tpl] = await db
      .select()
      .from(projectTemplates)
      .where(eq(projectTemplates.id, parsed.data.templateId));

    if (!tpl) {
      throw new AppError("NOT_FOUND", "Project template not found.", 404);
    }

    const [submission] = await db
      .insert(projectSubmissions)
      .values({
        userId: session.user.id,
        templateId: tpl.id,
        submissionUrl: parsed.data.submissionUrl || null,
        notes: parsed.data.notes,
        status: "submitted",
      })
      .returning();

    await logLearningActivity({
      userId: session.user.id,
      activityType: "project_submitted",
      targetType: "project_template",
      targetId: tpl.id,
      title: tpl.title,
      href: "/studio?tab=challenges",
      durationMinutes: 20,
    });

    await createNotification({
      userId: session.user.id,
      kind: "project",
      title: `Project submitted: ${tpl.title}`,
      body: "Your solution has been recorded in Studio Challenges.",
      href: "/studio?tab=challenges",
    });

    await recalculateStudentSkills(session.user.id);

    return NextResponse.json({ submission }, { status: 201 });
  });
}
