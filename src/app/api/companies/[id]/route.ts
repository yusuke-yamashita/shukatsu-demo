import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteCompany, getCompanyById, updateCompany } from "@/lib/store";
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type ApplicationStatus,
  type InterviewerImpression,
  type Priority,
} from "@/lib/types";

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((s) => s.value));
const VALID_PRIORITIES = new Set<string>(PRIORITY_OPTIONS.map((p) => p.value));

export async function PATCH(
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

  if (
    body.name !== undefined &&
    (typeof body.name !== "string" || !body.name.trim())
  ) {
    return NextResponse.json(
      { error: "企業名を入力してください。" },
      { status: 400 },
    );
  }
  if (
    body.position !== undefined &&
    (typeof body.position !== "string" || !body.position.trim())
  ) {
    return NextResponse.json(
      { error: "職種を入力してください。" },
      { status: 400 },
    );
  }
  if (
    body.status !== undefined &&
    (typeof body.status !== "string" || !VALID_STATUSES.has(body.status))
  ) {
    return NextResponse.json(
      { error: "不正なステータスです。" },
      { status: 400 },
    );
  }
  if (
    body.priority !== undefined &&
    (typeof body.priority !== "string" || !VALID_PRIORITIES.has(body.priority))
  ) {
    return NextResponse.json(
      { error: "不正な志望度です。" },
      { status: 400 },
    );
  }

  let parsedImpression: InterviewerImpression | undefined;
  if (body.interviewerImpression !== undefined) {
    const num = Number(body.interviewerImpression);
    if (!Number.isInteger(num) || num < 0 || num > 5) {
      return NextResponse.json(
        { error: "面接官の印象は0〜5の整数で指定してください。" },
        { status: 400 },
      );
    }
    parsedImpression = num as InterviewerImpression;
  }

  const existing = await getCompanyById(id);
  if (!existing) {
    return NextResponse.json(
      { error: "対象の企業が見つかりません。" },
      { status: 404 },
    );
  }

  const nextStatus =
    typeof body.status === "string"
      ? (body.status as ApplicationStatus)
      : existing.status;
  const nextHasReferenceCheck =
    body.hasReferenceCheck !== undefined
      ? Boolean(body.hasReferenceCheck)
      : existing.hasReferenceCheck;
  const nextReflection =
    typeof body.reflection === "string"
      ? body.reflection.trim()
      : existing.reflection.trim();

  if ((nextStatus === "offer" || nextStatus === "rejected") && !nextReflection) {
    return NextResponse.json(
      {
        error:
          "「内定」または「見送り」にするには、就活結果の所感の入力が必要です。",
      },
      { status: 400 },
    );
  }

  if (
    nextStatus === "offer" &&
    nextHasReferenceCheck &&
    existing.mentorComments.length === 0
  ) {
    return NextResponse.json(
      {
        error:
          "リファレンスチェックありの企業を「内定」にするには、メンターコメントが1件以上必要です。",
      },
      { status: 400 },
    );
  }

  const updated = await updateCompany(id, {
    name: typeof body.name === "string" ? body.name : undefined,
    position: typeof body.position === "string" ? body.position : undefined,
    status:
      typeof body.status === "string"
        ? (body.status as ApplicationStatus)
        : undefined,
    priority:
      typeof body.priority === "string"
        ? (body.priority as Priority)
        : undefined,
    nextActionDate:
      typeof body.nextActionDate === "string" ? body.nextActionDate : undefined,
    url: typeof body.url === "string" ? body.url : undefined,
    memo: typeof body.memo === "string" ? body.memo : undefined,
    hasReferenceCheck:
      body.hasReferenceCheck !== undefined
        ? Boolean(body.hasReferenceCheck)
        : undefined,
    interviewerImpression: parsedImpression,
    reflection:
      typeof body.reflection === "string" ? body.reflection : undefined,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "対象の企業が見つかりません。" },
      { status: 404 },
    );
  }

  return NextResponse.json({ company: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteCompany(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "対象の企業が見つかりません。" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
