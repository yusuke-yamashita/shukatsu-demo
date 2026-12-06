import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { addMentorComment } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  const author = typeof body.author === "string" ? body.author.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";

  if (!author) {
    return NextResponse.json(
      { error: "メンター名を入力してください。" },
      { status: 400 },
    );
  }
  if (!content) {
    return NextResponse.json(
      { error: "コメント内容を入力してください。" },
      { status: 400 },
    );
  }

  const result = await addMentorComment(id, author, content);
  if (!result) {
    return NextResponse.json(
      { error: "対象の企業が見つかりません。" },
      { status: 404 },
    );
  }

  return NextResponse.json(result, { status: 201 });
}
