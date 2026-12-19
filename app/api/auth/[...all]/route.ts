import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/server/auth/auth";

export async function GET(req: Request) {
  const handler = toNextJsHandler(getAuth());
  return handler.GET(req);
}

export async function POST(req: Request) {
  const handler = toNextJsHandler(getAuth());
  return handler.POST(req);
}
