import { NextResponse } from "next/server";
import { toErrorEnvelope } from "@/lib/errors";

export function createRequestId(): string {
  return crypto.randomUUID();
}

export async function handleApiRoute(
  fn: (ctx: { requestId: string }) => Promise<NextResponse>,
): Promise<NextResponse> {
  const requestId = createRequestId();
  try {
    const res = await fn({ requestId });
    res.headers.set("x-request-id", requestId);
    return res;
  } catch (err) {
    const { status, body } = toErrorEnvelope(err, requestId);
    console.error(
      JSON.stringify({
        level: "error",
        requestId,
        code: body.error.code,
        status,
      }),
    );
    const res = NextResponse.json(body, { status });
    res.headers.set("x-request-id", requestId);
    return res;
  }
}
