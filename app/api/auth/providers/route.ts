import { NextResponse } from "next/server";
import { getConfiguredSocialProviders } from "@/server/auth/auth";

export async function GET() {
  return NextResponse.json({
    providers: getConfiguredSocialProviders(),
  });
}
