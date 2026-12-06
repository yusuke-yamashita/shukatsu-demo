import { NextResponse } from "next/server";
import {
  DEMO_USER,
  SESSION_COOKIE_NAME,
  SESSION_TOKEN_VALUE,
} from "@/lib/auth";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "メールアドレスとパスワードを入力してください。" },
      { status: 400 },
    );
  }

  if (email !== DEMO_USER.email || password !== DEMO_USER.password) {
    return NextResponse.json(
      { error: "メールアドレスまたはパスワードが正しくありません。" },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    user: { email: DEMO_USER.email, name: DEMO_USER.name },
  });

  response.cookies.set(SESSION_COOKIE_NAME, SESSION_TOKEN_VALUE, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
