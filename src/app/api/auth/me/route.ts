import { NextResponse } from "next/server";
import { DEMO_USER, isAuthenticated } from "@/lib/auth";

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    user: { email: DEMO_USER.email, name: DEMO_USER.name },
  });
}
