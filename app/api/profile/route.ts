import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getStudentProfile,
  getUserAvatar,
  saveStudentProfile,
  saveUserAvatar,
} from "@/server/services/profile-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const [profile, image] = await Promise.all([
      getStudentProfile(session.user.id, session.user.email),
      getUserAvatar(session.user.id),
    ]);
    return NextResponse.json({
      profile,
      account: {
        email: session.user.email,
        name: session.user.name,
        emailVerified: session.user.emailVerified,
        image,
      },
    });
  });
}

export async function PUT(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const profile = await saveStudentProfile(
      session.user.id,
      session.user.email,
      body,
    );
    return NextResponse.json({ profile });
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const image = await saveUserAvatar(session.user.id, body);
    return NextResponse.json({ image });
  });
}
