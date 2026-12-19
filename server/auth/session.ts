import { headers } from "next/headers";
import { AppError } from "@/lib/errors";
import { getAuth } from "./auth";

export interface AuthenticatedSession {
  user: {
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
    role: string;
  };
  sessionId: string;
}

export async function getOptionalSession(): Promise<AuthenticatedSession | null> {
  const auth = getAuth();
  const result = await auth.api.getSession({
    headers: await headers(),
  });

  if (!result?.user || !result?.session) {
    return null;
  }

  return {
    user: {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      emailVerified: result.user.emailVerified,
      role: (result.user as { role?: string }).role ?? "student",
    },
    sessionId: result.session.id,
  };
}

export async function requireSession(): Promise<AuthenticatedSession> {
  const session = await getOptionalSession();
  if (!session) {
    throw new AppError("UNAUTHORIZED", "Authentication required.", 401);
  }
  return session;
}

export async function requireAdminSession(): Promise<AuthenticatedSession> {
  const session = await requireSession();
  if (session.user.role !== "admin") {
    throw new AppError("FORBIDDEN", "Administrator access required.", 403);
  }
  return session;
}
