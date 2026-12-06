import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Company, CompanyInput, MentorComment } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "companies.json");

export const INITIAL_COMPANIES: Company[] = [
  {
    id: "comp-1",
    name: "株式会社ネクストテック",
    position: "フロントエンドエンジニア",
    status: "interview",
    priority: "high",
    nextActionDate: "2026-12-10",
    url: "https://example.com/nexttech/careers",
    memo: "一次面接通過。次は技術面接（React / TypeScript中心）。",
    hasReferenceCheck: true,
    interviewerImpression: 5,
    reflection:
      "現場エンジニアの方が丁寧に話を聞いてくれて、技術スタックの議論も盛り上がった。",
    mentorComments: [
      {
        id: "cmt-1",
        author: "佐藤メンター",
        content:
          "技術面接では設計の意図を言語化できると強みになります。リファレンス候補者にも早めに声をかけておきましょう。",
        createdAt: "2026-12-01T11:30:00.000Z",
      },
    ],
    updatedAt: "2026-12-01T12:00:00.000Z",
  },
  {
    id: "comp-2",
    name: "ミライクラウド株式会社",
    position: "フルスタックエンジニア",
    status: "screening",
    priority: "high",
    nextActionDate: "2026-12-08",
    url: "https://example.com/miraicloud/jobs",
    memo: "履歴書・職務経歴書を提出済み。結果待ち。",
    hasReferenceCheck: true,
    interviewerImpression: 4,
    reflection:
      "カジュアル面談の雰囲気がフラットで好印象。プロダクトの課題感も明確だった。",
    mentorComments: [],
    updatedAt: "2026-12-01T11:00:00.000Z",
  },
  {
    id: "comp-3",
    name: "サクラフィンテック株式会社",
    position: "QA・テスト自動化エンジニア",
    status: "applied",
    priority: "medium",
    nextActionDate: "2026-12-15",
    url: "https://example.com/sakurafintech",
    memo: "カジュアル面談が好印象だったため本エントリー。",
    hasReferenceCheck: false,
    interviewerImpression: 3,
    reflection: "業務内容は魅力的だが、チーム体制については面接で深掘りしたい。",
    mentorComments: [
      {
        id: "cmt-2",
        author: "田中メンター",
        content:
          "E2Eテスト自動化の経験を具体的にアピールすると良さそうです！",
        createdAt: "2026-11-30T18:00:00.000Z",
      },
    ],
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "comp-4",
    name: "グローバルデザイン合同会社",
    position: "Webエンジニア",
    status: "interested",
    priority: "low",
    nextActionDate: "2026-12-20",
    url: "",
    memo: "カジュアル面談の申し込み前。採用デックと技術ブログを確認予定。",
    hasReferenceCheck: false,
    interviewerImpression: 0,
    reflection: "",
    mentorComments: [],
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "comp-5",
    name: "あおぞらAI株式会社",
    position: "バックエンドエンジニア",
    status: "offer",
    priority: "low",
    nextActionDate: "2026-12-12",
    url: "https://example.com/aozora-ai/careers",
    memo: "内定通知あり。提示年収・業務内容に乖離があり辞退を検討中。",
    hasReferenceCheck: true,
    interviewerImpression: 1,
    reflection:
      "最終面接での圧迫的な質問や、募集要項と実際の業務内容の食い違いが気になった。提示条件も希望と大きく乖離しており、入社は厳しいと感じた。",
    mentorComments: [
      {
        id: "cmt-3",
        author: "佐藤メンター",
        content:
          "内定は出ましたが、面接での違和感や条件面のギャップが大きいですね。無理に承諾せず、他社選考の結果を見て辞退する判断も十分ありです。",
        createdAt: "2026-12-01T08:45:00.000Z",
      },
    ],
    updatedAt: "2026-12-01T08:00:00.000Z",
  },
  {
    id: "comp-6",
    name: "株式会社テクノブリッジ",
    position: "SRE / インフラエンジニア",
    status: "interview",
    priority: "medium",
    nextActionDate: "2026-12-14",
    url: "https://example.com/technobridge",
    memo: "二次面接はEMとの1on1形式。",
    hasReferenceCheck: false,
    interviewerImpression: 4,
    reflection: "障害対応の振り返り文化がしっかりしていて学びが多そう。",
    mentorComments: [],
    updatedAt: "2026-11-30T17:00:00.000Z",
  },
  {
    id: "comp-7",
    name: "リーフヘルスケア株式会社",
    position: "フロントエンドエンジニア",
    status: "rejected",
    priority: "medium",
    nextActionDate: "",
    url: "https://example.com/leaf-health",
    memo: "一次面接の結果、見送り連絡あり。",
    hasReferenceCheck: false,
    interviewerImpression: 2,
    reflection:
      "質問への回答が抽象的になってしまった。次回は具体的な数値や事例を交えて話したい。",
    mentorComments: [
      {
        id: "cmt-4",
        author: "田中メンター",
        content:
          "振り返りが的確です！STAR法でエピソードを整理すると次の面接で活かせます。",
        createdAt: "2026-11-30T15:00:00.000Z",
      },
    ],
    updatedAt: "2026-11-30T14:00:00.000Z",
  },
  {
    id: "comp-8",
    name: "スターライトコマース株式会社",
    position: "ソフトウェアエンジニア",
    status: "screening",
    priority: "medium",
    nextActionDate: "2026-12-18",
    url: "https://example.com/starlight",
    memo: "コーディングテスト提出済み。",
    hasReferenceCheck: true,
    interviewerImpression: 3,
    reflection: "テスト内容は実務に近く取り組みやすかった。",
    mentorComments: [],
    updatedAt: "2026-11-29T18:00:00.000Z",
  },
  {
    id: "comp-9",
    name: "ハーモニーエデュケーション株式会社",
    position: "プロダクトエンジニア",
    status: "applied",
    priority: "high",
    nextActionDate: "2026-12-16",
    url: "https://example.com/harmony-edu",
    memo: "教育系SaaS。ユーザーインタビューの機会が多い点に惹かれた。",
    hasReferenceCheck: false,
    interviewerImpression: 4,
    reflection: "ミッションへの共感が高く、長く働けそうだと感じた。",
    mentorComments: [],
    updatedAt: "2026-11-29T15:00:00.000Z",
  },
  {
    id: "comp-10",
    name: "株式会社データクラフト",
    position: "データエンジニア",
    status: "interested",
    priority: "low",
    nextActionDate: "2026-12-22",
    url: "",
    memo: "技術ブログを読んで興味を持った。まずはカジュアル面談を申し込む予定。",
    hasReferenceCheck: false,
    interviewerImpression: 0,
    reflection: "",
    mentorComments: [],
    updatedAt: "2026-11-28T16:00:00.000Z",
  },
  {
    id: "comp-11",
    name: "株式会社ウェーブセキュリティ",
    position: "セキュリティエンジニア",
    status: "rejected",
    priority: "low",
    nextActionDate: "",
    url: "https://example.com/wavesec",
    memo: "書類選考で見送り。",
    hasReferenceCheck: true,
    interviewerImpression: 1,
    reflection: "専門領域の経験年数が募集要件に届かなかった。",
    mentorComments: [],
    updatedAt: "2026-11-28T11:00:00.000Z",
  },
  {
    id: "comp-12",
    name: "サンライズモビリティ株式会社",
    position: "フルスタックエンジニア",
    status: "interview",
    priority: "high",
    nextActionDate: "2026-12-11",
    url: "https://example.com/sunrise-mobility",
    memo: "現場リーダーとの技術面談予定。",
    hasReferenceCheck: true,
    interviewerImpression: 5,
    reflection: "開発スピードと品質のバランスを重視していて価値観が合いそう。",
    mentorComments: [],
    updatedAt: "2026-11-27T14:00:00.000Z",
  },
];

function normalizeCompany(raw: Partial<Company>): Company {
  return {
    id: raw.id ?? `comp-${crypto.randomUUID().slice(0, 8)}`,
    name: raw.name ?? "",
    position: raw.position ?? "",
    status: raw.status ?? "interested",
    priority: raw.priority ?? "medium",
    nextActionDate: raw.nextActionDate ?? "",
    url: raw.url ?? "",
    memo: raw.memo ?? "",
    hasReferenceCheck: Boolean(raw.hasReferenceCheck),
    interviewerImpression:
      typeof raw.interviewerImpression === "number" &&
      raw.interviewerImpression >= 0 &&
      raw.interviewerImpression <= 5
        ? (raw.interviewerImpression as Company["interviewerImpression"])
        : 0,
    reflection: raw.reflection ?? "",
    mentorComments: Array.isArray(raw.mentorComments) ? raw.mentorComments : [],
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(
      DATA_FILE,
      JSON.stringify(INITIAL_COMPANIES, null, 2),
      "utf-8",
    );
  }
}

export async function getCompanies(): Promise<Company[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const parsed = JSON.parse(raw) as Partial<Company>[];
  return parsed.map(normalizeCompany);
}

export async function getCompanyById(id: string): Promise<Company | null> {
  const companies = await getCompanies();
  return companies.find((c) => c.id === id) ?? null;
}

async function saveCompanies(companies: Company[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(companies, null, 2), "utf-8");
}

export async function createCompany(input: CompanyInput): Promise<Company> {
  const companies = await getCompanies();
  const newCompany: Company = {
    id: `comp-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    position: input.position.trim(),
    status: input.status,
    priority: input.priority,
    nextActionDate: (input.nextActionDate ?? "").trim(),
    url: (input.url ?? "").trim(),
    memo: (input.memo ?? "").trim(),
    hasReferenceCheck: Boolean(input.hasReferenceCheck),
    interviewerImpression: input.interviewerImpression ?? 0,
    reflection: (input.reflection ?? "").trim(),
    mentorComments: [],
    updatedAt: new Date().toISOString(),
  };
  companies.unshift(newCompany);
  await saveCompanies(companies);
  return newCompany;
}

export async function updateCompany(
  id: string,
  patch: Partial<CompanyInput>,
): Promise<Company | null> {
  const companies = await getCompanies();
  const index = companies.findIndex((c) => c.id === id);
  if (index === -1) return null;

  const current = companies[index];
  const updated: Company = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    position:
      patch.position !== undefined ? patch.position.trim() : current.position,
    status: patch.status !== undefined ? patch.status : current.status,
    priority: patch.priority !== undefined ? patch.priority : current.priority,
    nextActionDate:
      patch.nextActionDate !== undefined
        ? patch.nextActionDate.trim()
        : current.nextActionDate,
    url: patch.url !== undefined ? patch.url.trim() : current.url,
    memo: patch.memo !== undefined ? patch.memo.trim() : current.memo,
    hasReferenceCheck:
      patch.hasReferenceCheck !== undefined
        ? Boolean(patch.hasReferenceCheck)
        : current.hasReferenceCheck,
    interviewerImpression:
      patch.interviewerImpression !== undefined
        ? patch.interviewerImpression
        : current.interviewerImpression,
    reflection:
      patch.reflection !== undefined
        ? patch.reflection.trim()
        : current.reflection,
    updatedAt: new Date().toISOString(),
  };
  companies[index] = updated;
  await saveCompanies(companies);
  return updated;
}

export async function deleteCompany(id: string): Promise<boolean> {
  const companies = await getCompanies();
  const filtered = companies.filter((c) => c.id !== id);
  if (filtered.length === companies.length) return false;
  await saveCompanies(filtered);
  return true;
}

export async function addMentorComment(
  companyId: string,
  author: string,
  content: string,
): Promise<{ company: Company; comment: MentorComment } | null> {
  const companies = await getCompanies();
  const index = companies.findIndex((c) => c.id === companyId);
  if (index === -1) return null;

  const comment: MentorComment = {
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    author: author.trim(),
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };

  const updated: Company = {
    ...companies[index],
    mentorComments: [...companies[index].mentorComments, comment],
    updatedAt: new Date().toISOString(),
  };
  companies[index] = updated;
  await saveCompanies(companies);
  return { company: updated, comment };
}

export async function deleteMentorComment(
  companyId: string,
  commentId: string,
): Promise<Company | null> {
  const companies = await getCompanies();
  const index = companies.findIndex((c) => c.id === companyId);
  if (index === -1) return null;

  const before = companies[index].mentorComments.length;
  const filtered = companies[index].mentorComments.filter(
    (c) => c.id !== commentId,
  );
  if (filtered.length === before) return null;

  const updated: Company = {
    ...companies[index],
    mentorComments: filtered,
    updatedAt: new Date().toISOString(),
  };
  companies[index] = updated;
  await saveCompanies(companies);
  return updated;
}

export async function resetCompanies(): Promise<Company[]> {
  const fresh = INITIAL_COMPANIES.map((item) => ({
    ...item,
    mentorComments: item.mentorComments.map((c) => ({ ...c })),
  }));
  await saveCompanies(fresh);
  return fresh;
}
