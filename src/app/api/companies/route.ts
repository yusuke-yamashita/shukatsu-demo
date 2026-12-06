import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createCompany, getCompanies } from "@/lib/store";
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  type ApplicationStatus,
  type InterviewerImpression,
  type Priority,
} from "@/lib/types";

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((s) => s.value));
const VALID_PRIORITIES = new Set<string>(PRIORITY_OPTIONS.map((p) => p.value));

function parseImpression(value: unknown): InterviewerImpression | null {
  if (value === undefined || value === null || value === "") return 0;
  const num = Number(value);
  if (Number.isInteger(num) && num >= 0 && num <= 5) {
    return num as InterviewerImpression;
  }
  return null;
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  }
  const companies = await getCompanies();
  return NextResponse.json({ companies });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "リクエスト形式が不正です。" },
      { status: 400 },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const position =
    typeof body.position === "string" ? body.position.trim() : "";
  const status = typeof body.status === "string" ? body.status : "interested";
  const priority = typeof body.priority === "string" ? body.priority : "medium";
  const impression = parseImpression(body.interviewerImpression);

  if (!name) {
    return NextResponse.json(
      { error: "企業名を入力してください。" },
      { status: 400 },
    );
  }
  if (!position) {
    return NextResponse.json(
      { error: "職種を入力してください。" },
      { status: 400 },
    );
  }
  if (!VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "不正なステータスです。" },
      { status: 400 },
    );
  }
  if (!VALID_PRIORITIES.has(priority)) {
    return NextResponse.json(
      { error: "不正な志望度です。" },
      { status: 400 },
    );
  }
  if (impression === null) {
    return NextResponse.json(
      { error: "面接官の印象は0〜5の整数で指定してください。" },
      { status: 400 },
    );
  }

  const hasReferenceCheck = Boolean(body.hasReferenceCheck);
  const reflection =
    typeof body.reflection === "string" ? body.reflection.trim() : "";

  if ((status === "offer" || status === "rejected") && !reflection) {
    return NextResponse.json(
      {
        error:
          "「内定」または「見送り」にするには、就活結果の所感の入力が必要です。",
      },
      { status: 400 },
    );
  }
  if (status === "offer" && hasReferenceCheck) {
    return NextResponse.json(
      {
        error:
          "リファレンスチェックありの企業を「内定」にするには、先に企業を登録しメンターコメントを1件以上追加してください。",
      },
      { status: 400 },
    );
  }

  const company = await createCompany({
    name,
    position,
    status: status as ApplicationStatus,
    priority: priority as Priority,
    nextActionDate:
      typeof body.nextActionDate === "string" ? body.nextActionDate : "",
    url: typeof body.url === "string" ? body.url : "",
    memo: typeof body.memo === "string" ? body.memo : "",
    hasReferenceCheck,
    interviewerImpression: impression,
    reflection,
  });

  return NextResponse.json({ company }, { status: 201 });
}
