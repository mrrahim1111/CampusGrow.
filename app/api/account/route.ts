import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { deleteStudentAccount } from "@/server/services/account-service";

export async function DELETE(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const result = await deleteStudentAccount({
      userId: session.user.id,
      sessionEmail: session.user.email,
      input: body,
    });
    return NextResponse.json(result);
  });
}
