import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteMentorComment } from "@/lib/store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; commentId: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  const { id, commentId } = await context.params;
  const updated = await deleteMentorComment(id, commentId);
  if (!updated) {
    return NextResponse.json(
      { error: "対象のコメントが見つかりません。" },
      { status: 404 },
    );
  }

  return NextResponse.json({ company: updated });
}
