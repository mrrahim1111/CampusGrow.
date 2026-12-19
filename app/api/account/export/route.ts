import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { exportStudentAccountData } from "@/server/services/account-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const data = await exportStudentAccountData(session.user.id);
    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="campusgrow-data-export.json"',
      },
    });
  });
}
