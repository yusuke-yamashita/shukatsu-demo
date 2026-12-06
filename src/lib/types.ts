export type ApplicationStatus =
  | "interested"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected";

export type Priority = "high" | "medium" | "low";

/** 0 = 未評価, 1〜5 = 面接官の印象（5が最高） */
export type InterviewerImpression = 0 | 1 | 2 | 3 | 4 | 5;

export interface MentorComment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  position: string;
  status: ApplicationStatus;
  priority: Priority;
  nextActionDate: string;
  url: string;
  memo: string;
  hasReferenceCheck: boolean;
  interviewerImpression: InterviewerImpression;
  reflection: string;
  mentorComments: MentorComment[];
  updatedAt: string;
}

export interface CompanyInput {
  name: string;
  position: string;
  status: ApplicationStatus;
  priority: Priority;
  nextActionDate?: string;
  url?: string;
  memo?: string;
  hasReferenceCheck?: boolean;
  interviewerImpression?: InterviewerImpression;
  reflection?: string;
}

export const STATUS_OPTIONS: {
  value: ApplicationStatus;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: "interested",
    label: "興味あり",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    value: "applied",
    label: "エントリー済",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
  },
  {
    value: "screening",
    label: "書類選考",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  {
    value: "interview",
    label: "面接中",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  {
    value: "offer",
    label: "内定",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    value: "rejected",
    label: "見送り",
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
  },
];

export const PRIORITY_OPTIONS: {
  value: Priority;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: "high",
    label: "志望度: 高",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  {
    value: "medium",
    label: "志望度: 中",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "low",
    label: "志望度: 低",
    badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
  },
];

export const IMPRESSION_OPTIONS: {
  value: InterviewerImpression;
  label: string;
  shortLabel: string;
}[] = [
  { value: 0, label: "未評価", shortLabel: "未評価" },
  { value: 5, label: "★★★★★ (5: とても良い)", shortLabel: "★5 とても良い" },
  { value: 4, label: "★★★★☆ (4: 良い)", shortLabel: "★4 良い" },
  { value: 3, label: "★★★☆☆ (3: 普通)", shortLabel: "★3 普通" },
  { value: 2, label: "★★☆☆☆ (2: やや微妙)", shortLabel: "★2 やや微妙" },
  { value: 1, label: "★☆☆☆☆ (1: 合わない)", shortLabel: "★1 合わない" },
];

export function getStatusMeta(status: ApplicationStatus) {
  return (
    STATUS_OPTIONS.find((item) => item.value === status) ?? STATUS_OPTIONS[0]
  );
}

export function getPriorityMeta(priority: Priority) {
  return (
    PRIORITY_OPTIONS.find((item) => item.value === priority) ??
    PRIORITY_OPTIONS[1]
  );
}

export function getImpressionMeta(impression: InterviewerImpression) {
  return (
    IMPRESSION_OPTIONS.find((item) => item.value === impression) ??
    IMPRESSION_OPTIONS[0]
  );
}
