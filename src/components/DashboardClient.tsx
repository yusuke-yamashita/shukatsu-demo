"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  IMPRESSION_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  getImpressionMeta,
  getPriorityMeta,
  getStatusMeta,
  type ApplicationStatus,
  type Company,
  type InterviewerImpression,
  type Priority,
} from "@/lib/types";

interface DashboardClientProps {
  initialCompanies: Company[];
  userName: string;
}

type SortKey =
  | "updatedAt"
  | "impressionDesc"
  | "impressionAsc"
  | "nextActionDate"
  | "name";

interface FormState {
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
}

interface CommentDraft {
  author: string;
  content: string;
  error?: string;
  submitting?: boolean;
}

const PAGE_SIZE = 5;

const EMPTY_FORM: FormState = {
  name: "",
  position: "",
  status: "interested",
  priority: "medium",
  nextActionDate: "",
  url: "",
  memo: "",
  hasReferenceCheck: false,
  interviewerImpression: 0,
  reflection: "",
};

export function DashboardClient({
  initialCompanies,
  userName,
}: DashboardClientProps) {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [referenceFilter, setReferenceFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("updatedAt");
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [decliningCompany, setDecliningCompany] = useState<Company | null>(
    null,
  );
  const [declineReason, setDeclineReason] = useState("");
  const [declineError, setDeclineError] = useState("");
  const [declining, setDeclining] = useState(false);

  const [openComments, setOpenComments] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      initialCompanies
        .filter((c) => c.mentorComments.length > 0)
        .map((c) => [c.id, true]),
    ),
  );
  const [commentDrafts, setCommentDrafts] = useState<
    Record<string, CommentDraft>
  >({});

  const [toast, setToast] = useState<string | null>(null);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  }

  const riskyOfferCompanies = useMemo(
    () =>
      companies.filter(
        (company) =>
          company.status === "offer" &&
          company.interviewerImpression >= 1 &&
          company.interviewerImpression <= 2,
      ),
    [companies],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: companies.length };
    for (const option of STATUS_OPTIONS) {
      counts[option.value] = 0;
    }
    for (const company of companies) {
      counts[company.status] = (counts[company.status] ?? 0) + 1;
    }
    return counts;
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = companies.filter((company) => {
      if (statusFilter !== "all" && company.status !== statusFilter) {
        return false;
      }
      if (referenceFilter === "yes" && !company.hasReferenceCheck) {
        return false;
      }
      if (referenceFilter === "no" && company.hasReferenceCheck) {
        return false;
      }
      if (!query) return true;
      return (
        company.name.toLowerCase().includes(query) ||
        company.position.toLowerCase().includes(query) ||
        company.memo.toLowerCase().includes(query) ||
        company.reflection.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "impressionDesc") {
        // 未評価(0)は後ろ、評価済みは高い順
        if (a.interviewerImpression === 0 && b.interviewerImpression === 0) {
          return b.updatedAt.localeCompare(a.updatedAt);
        }
        if (a.interviewerImpression === 0) return 1;
        if (b.interviewerImpression === 0) return -1;
        if (b.interviewerImpression !== a.interviewerImpression) {
          return b.interviewerImpression - a.interviewerImpression;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      if (sortBy === "impressionAsc") {
        // 未評価(0)は後ろ、評価済みは低い順
        if (a.interviewerImpression === 0 && b.interviewerImpression === 0) {
          return b.updatedAt.localeCompare(a.updatedAt);
        }
        if (a.interviewerImpression === 0) return 1;
        if (b.interviewerImpression === 0) return -1;
        if (a.interviewerImpression !== b.interviewerImpression) {
          return a.interviewerImpression - b.interviewerImpression;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name, "ja");
      }
      if (sortBy === "nextActionDate") {
        if (!a.nextActionDate && !b.nextActionDate) return 0;
        if (!a.nextActionDate) return 1;
        if (!b.nextActionDate) return -1;
        return a.nextActionDate.localeCompare(b.nextActionDate);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [companies, searchQuery, statusFilter, referenceFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedCompanies = filteredCompanies.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  function openAddModal() {
    setEditingCompany(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setIsModalOpen(true);
  }

  function openEditModal(company: Company) {
    setEditingCompany(company);
    setForm({
      name: company.name,
      position: company.position,
      status: company.status,
      priority: company.priority,
      nextActionDate: company.nextActionDate,
      url: company.url,
      memo: company.memo,
      hasReferenceCheck: company.hasReferenceCheck,
      interviewerImpression: company.interviewerImpression,
      reflection: company.reflection,
    });
    setFormError("");
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingCompany(null);
    setFormError("");
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("企業名を入力してください。");
      return;
    }
    if (!form.position.trim()) {
      setFormError("職種を入力してください。");
      return;
    }
    if (
      (form.status === "offer" || form.status === "rejected") &&
      !form.reflection.trim()
    ) {
      setFormError(
        "「内定」または「見送り」にするには、就活結果の所感の入力が必要です。",
      );
      return;
    }
    if (form.status === "offer" && form.hasReferenceCheck) {
      if (!editingCompany) {
        setFormError(
          "リファレンスチェックありの企業を「内定」にするには、先に企業を登録しメンターコメントを1件以上追加してください。",
        );
        return;
      }
      if (editingCompany.mentorComments.length === 0) {
        setFormError(
          "リファレンスチェックありの企業を「内定」にするには、メンターコメントが1件以上必要です。",
        );
        return;
      }
    }

    setSaving(true);
    try {
      const endpoint = editingCompany
        ? `/api/companies/${editingCompany.id}`
        : "/api/companies";
      const method = editingCompany ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error ?? "保存に失敗しました。");
        return;
      }

      if (editingCompany) {
        setCompanies((prev) =>
          prev.map((c) => (c.id === editingCompany.id ? data.company : c)),
        );
        showToast(`「${data.company.name}」を更新しました`);
      } else {
        setCompanies((prev) => [data.company, ...prev]);
        showToast(`「${data.company.name}」を登録しました`);
      }
      closeModal();
    } catch {
      setFormError("通信エラーが発生しました。");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    company: Company,
    newStatus: ApplicationStatus,
  ) {
    if (
      (newStatus === "offer" || newStatus === "rejected") &&
      !company.reflection.trim()
    ) {
      setEditingCompany(company);
      setForm({
        name: company.name,
        position: company.position,
        status: newStatus,
        priority: company.priority,
        nextActionDate: company.nextActionDate,
        url: company.url,
        memo: company.memo,
        hasReferenceCheck: company.hasReferenceCheck,
        interviewerImpression: company.interviewerImpression,
        reflection: company.reflection,
      });
      setFormError(
        "「内定」または「見送り」にするには、就活結果の所感の入力が必要です。",
      );
      setIsModalOpen(true);
      return;
    }

    if (
      newStatus === "offer" &&
      company.hasReferenceCheck &&
      company.mentorComments.length === 0
    ) {
      setOpenComments((prev) => ({ ...prev, [company.id]: true }));
      showToast(
        "リファレンスチェックありの企業を「内定」にするには、メンターコメントが1件以上必要です。",
      );
      return;
    }

    try {
      const res = await fetch(`/api/companies/${company.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "ステータスの更新に失敗しました");
        return;
      }
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? data.company : c)),
      );
      const label = getStatusMeta(newStatus).label;
      showToast(`「${company.name}」を「${label}」に変更しました`);
    } catch {
      showToast("通信エラーが発生しました");
    }
  }

  function openDeclineModal(company: Company) {
    setDecliningCompany(company);
    setDeclineReason("");
    setDeclineError("");
  }

  async function handleConfirmDecline(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!decliningCompany) return;
    if (!declineReason.trim()) {
      setDeclineError("辞退理由を入力してください。");
      return;
    }

    setDeclining(true);
    setDeclineError("");
    try {
      const nextReflection = decliningCompany.reflection.trim()
        ? `${decliningCompany.reflection.trim()}\n【内定辞退理由】${declineReason.trim()}`
        : `【内定辞退理由】${declineReason.trim()}`;

      const res = await fetch(`/api/companies/${decliningCompany.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "rejected",
          reflection: nextReflection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDeclineError(data.error ?? "内定辞退の更新に失敗しました。");
        return;
      }
      const companyName = decliningCompany.name;
      setCompanies((prev) =>
        prev.map((c) => (c.id === decliningCompany.id ? data.company : c)),
      );
      setDecliningCompany(null);
      setDeclineReason("");
      showToast(`「${companyName}」の内定を辞退しました（見送りへ変更）`);
    } catch {
      setDeclineError("通信エラーが発生しました。");
    } finally {
      setDeclining(false);
    }
  }

  async function handleImpressionChange(
    company: Company,
    newImpression: InterviewerImpression,
  ) {
    try {
      const res = await fetch(`/api/companies/${company.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewerImpression: newImpression }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "面接官の印象の更新に失敗しました");
        return;
      }
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? data.company : c)),
      );
      const label = getImpressionMeta(newImpression).shortLabel;
      showToast(`「${company.name}」の面接官の印象を「${label}」に更新しました`);
    } catch {
      showToast("通信エラーが発生しました");
    }
  }

  async function handleAddComment(
    e: FormEvent<HTMLFormElement>,
    company: Company,
  ) {
    e.preventDefault();
    const draft = commentDrafts[company.id] ?? { author: "", content: "" };
    if (!draft.author.trim()) {
      setCommentDrafts((prev) => ({
        ...prev,
        [company.id]: { ...draft, error: "メンター名を入力してください。" },
      }));
      return;
    }
    if (!draft.content.trim()) {
      setCommentDrafts((prev) => ({
        ...prev,
        [company.id]: { ...draft, error: "コメント内容を入力してください。" },
      }));
      return;
    }

    setCommentDrafts((prev) => ({
      ...prev,
      [company.id]: { ...draft, error: "", submitting: true },
    }));

    try {
      const res = await fetch(`/api/companies/${company.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: draft.author.trim(),
          content: draft.content.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentDrafts((prev) => ({
          ...prev,
          [company.id]: {
            ...draft,
            error: data.error ?? "コメントの投稿に失敗しました。",
            submitting: false,
          },
        }));
        return;
      }

      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? data.company : c)),
      );
      setCommentDrafts((prev) => ({
        ...prev,
        [company.id]: { author: draft.author, content: "", error: "" },
      }));
      showToast(`「${company.name}」にメンターコメントを追加しました`);
    } catch {
      setCommentDrafts((prev) => ({
        ...prev,
        [company.id]: {
          ...draft,
          error: "通信エラーが発生しました。",
          submitting: false,
        },
      }));
    }
  }

  async function handleDeleteComment(company: Company, commentId: string) {
    try {
      const res = await fetch(
        `/api/companies/${company.id}/comments/${commentId}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "コメントの削除に失敗しました");
        return;
      }
      setCompanies((prev) =>
        prev.map((c) => (c.id === company.id ? data.company : c)),
      );
      showToast("メンターコメントを削除しました");
    } catch {
      showToast("通信エラーが発生しました");
    }
  }

  async function handleConfirmDelete() {
    if (!deletingCompany) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/companies/${deletingCompany.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("削除に失敗しました");
        return;
      }
      const deletedName = deletingCompany.name;
      setCompanies((prev) => prev.filter((c) => c.id !== deletingCompany.id));
      setDeletingCompany(null);
      showToast(`「${deletedName}」を削除しました`);
    } catch {
      showToast("通信エラーが発生しました");
    } finally {
      setDeleting(false);
    }
  }

  async function handleResetData() {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        showToast("初期化に失敗しました");
        return;
      }
      setCompanies(data.companies);
      setSearchQuery("");
      setStatusFilter("all");
      setReferenceFilter("all");
      setSortBy("updatedAt");
      setCurrentPage(1);
      setOpenComments(
        Object.fromEntries(
          (data.companies as Company[])
            .filter((c) => c.mentorComments.length > 0)
            .map((c) => [c.id, true]),
        ),
      );
      showToast("デモデータを初期状態に戻しました");
    } catch {
      showToast("通信エラーが発生しました");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-900">
              Pray Happiness Working
            </h1>
            <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 border border-indigo-100">
              E2E Demo
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              data-testid="user-name"
              className="hidden sm:inline text-sm text-slate-600"
            >
              {userName} さん
            </span>
            <button
              type="button"
              onClick={handleResetData}
              data-testid="reset-data-button"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              デモデータ初期化
            </button>
            <button
              type="button"
              onClick={handleLogout}
              data-testid="logout-button"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ログアウト
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            data-testid="toast"
            className="rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-md flex items-center justify-between"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="通知を閉じる"
              className="text-slate-300 hover:text-white ml-4 text-xs cursor-pointer"
            >
              閉じる
            </button>
          </div>
        )}

        {/* Risky Offer Warning Banner */}
        {riskyOfferCompanies.length > 0 && (
          <div
            role="alert"
            data-testid="risky-offer-banner"
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="font-bold text-amber-900">
                要再検討オファーの警告（{riskyOfferCompanies.length}件）
              </p>
              <p className="text-xs sm:text-sm text-amber-800 mt-0.5">
                面接官の印象が低い（★2以下）内定先があります:{" "}
                <strong>
                  {riskyOfferCompanies.map((c) => c.name).join("、")}
                </strong>
                。承諾前に再検討または内定辞退をおすすめします。
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("offer");
                setCurrentPage(1);
              }}
              data-testid="filter-risky-offers"
              className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              内定一覧で確認
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section aria-label="選考ステータス集計">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              data-testid="summary-all"
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                statusFilter === "all"
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="text-xs font-medium text-slate-500">すべて</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {statusCounts.all}
              </div>
            </button>

            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setStatusFilter(option.value);
                  setCurrentPage(1);
                }}
                data-testid={`summary-${option.value}`}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  statusFilter === option.value
                    ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="text-xs font-medium text-slate-500">
                  {option.label}
                </div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {statusCounts[option.value] ?? 0}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Toolbar */}
        <section
          aria-label="検索と操作"
          className="rounded-xl bg-white p-4 border border-slate-200 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-end justify-between"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <div>
              <label
                htmlFor="search-input"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                キーワード検索
              </label>
              <input
                id="search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="企業名・職種・所感で検索"
                data-testid="search-input"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="status-filter"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                ステータス絞り込み
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                data-testid="status-filter"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">すべて表示</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="reference-filter"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                リファレンスチェック
              </label>
              <select
                id="reference-filter"
                value={referenceFilter}
                onChange={(e) => {
                  setReferenceFilter(e.target.value);
                  setCurrentPage(1);
                }}
                data-testid="reference-filter"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">すべて</option>
                <option value="yes">ありのみ</option>
                <option value="no">なしのみ</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sort-select"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                並び替え
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortKey);
                  setCurrentPage(1);
                }}
                data-testid="sort-select"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="updatedAt">更新が新しい順</option>
                <option value="impressionDesc">面接官の印象が良い順</option>
                <option value="impressionAsc">面接官の印象が低い順</option>
                <option value="nextActionDate">次回予定日が近い順</option>
                <option value="name">企業名順</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            data-testid="add-company-button"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 shrink-0 cursor-pointer"
          >
            ＋ 企業を登録
          </button>
        </section>

        {/* Company list */}
        <section aria-label="登録企業一覧" className="space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span data-testid="company-count">
              {filteredCompanies.length === 0 ? (
                <>
                  表示件数: <strong>0</strong> 件
                </>
              ) : (
                <>
                  全 <strong>{filteredCompanies.length}</strong> 件中{" "}
                  <strong>
                    {startIndex + 1}〜{startIndex + paginatedCompanies.length}
                  </strong>{" "}
                  件を表示（{safePage} / {totalPages} ページ）
                </>
              )}
            </span>
          </div>

          {filteredCompanies.length === 0 ? (
            <div
              data-testid="empty-state"
              className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center"
            >
              <p className="text-sm font-medium text-slate-700">
                条件に一致する企業がありません
              </p>
              <p className="mt-1 text-xs text-slate-500">
                検索条件を変更するか、「企業を登録」から新しい企業を追加してください。
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4">
                {paginatedCompanies.map((company) => {
                const statusMeta = getStatusMeta(company.status);
                const priorityMeta = getPriorityMeta(company.priority);
                const impressionMeta = getImpressionMeta(
                  company.interviewerImpression,
                );
                const isCommentsOpen = Boolean(openComments[company.id]);
                const draft = commentDrafts[company.id] ?? {
                  author: "",
                  content: "",
                };

                return (
                  <article
                    key={company.id}
                    data-testid="company-card"
                    data-company-id={company.id}
                    className="rounded-xl bg-white p-5 border border-slate-200 shadow-xs hover:border-slate-300 transition space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-slate-900">
                            {company.name}
                          </h2>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${priorityMeta.badgeClass}`}
                          >
                            {priorityMeta.label}
                          </span>
                          <span
                            data-testid="reference-check-badge"
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              company.hasReferenceCheck
                                ? "bg-violet-50 text-violet-700 border-violet-200"
                                : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            リファレンスチェック:{" "}
                            {company.hasReferenceCheck ? "あり" : "なし"}
                          </span>
                          <span
                            data-testid="impression-badge"
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              company.interviewerImpression > 0
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            面接官の印象: {impressionMeta.shortLabel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                          <span>職種: {company.position}</span>
                          {company.nextActionDate && (
                            <span>次回予定: {company.nextActionDate}</span>
                          )}
                          {company.url && (
                            <a
                              href={company.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 hover:underline"
                            >
                              採用ページを開く
                            </a>
                          )}
                        </div>

                        {company.memo && (
                          <div className="text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 whitespace-pre-wrap">
                            <span className="text-xs font-semibold text-slate-500 block mb-0.5">
                              メモ
                            </span>
                            {company.memo}
                          </div>
                        )}

                        {company.reflection && (
                          <div
                            data-testid="company-reflection"
                            className="text-sm text-emerald-950 bg-emerald-50/70 rounded-lg px-3 py-2 border border-emerald-200 whitespace-pre-wrap"
                          >
                            <span className="text-xs font-semibold text-emerald-700 block mb-0.5">
                              就活結果の所感
                            </span>
                            {company.reflection}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <label
                          htmlFor={`status-${company.id}`}
                          className="sr-only"
                        >
                          {company.name}のステータス
                        </label>
                        <select
                          id={`status-${company.id}`}
                          aria-label={`${company.name}のステータス`}
                          data-testid={`status-select-${company.id}`}
                          value={company.status}
                          onChange={(e) =>
                            handleStatusChange(
                              company,
                              e.target.value as ApplicationStatus,
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>

                        <label
                          htmlFor={`impression-${company.id}`}
                          className="sr-only"
                        >
                          {company.name}の面接官の印象
                        </label>
                        <select
                          id={`impression-${company.id}`}
                          aria-label={`${company.name}の面接官の印象`}
                          data-testid={`impression-select-${company.id}`}
                          value={company.interviewerImpression}
                          onChange={(e) =>
                            handleImpressionChange(
                              company,
                              Number(e.target.value) as InterviewerImpression,
                            )
                          }
                          className="rounded-lg border border-amber-300 bg-amber-50/50 px-2.5 py-1.5 text-xs font-medium text-amber-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                        >
                          {IMPRESSION_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              印象: {option.shortLabel}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => openEditModal(company)}
                          data-testid="edit-company-button"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          編集
                        </button>

                        {company.status === "offer" &&
                          company.interviewerImpression >= 1 &&
                          company.interviewerImpression <= 2 && (
                            <button
                              type="button"
                              onClick={() => openDeclineModal(company)}
                              data-testid="decline-offer-button"
                              className="rounded-lg border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-200 cursor-pointer"
                            >
                              内定を辞退する
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => setDeletingCompany(company)}
                          data-testid="delete-company-button"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          削除
                        </button>
                      </div>
                    </div>

                    {/* Mentor comments section */}
                    <div className="border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenComments((prev) => ({
                            ...prev,
                            [company.id]: !prev[company.id],
                          }))
                        }
                        data-testid={`toggle-comments-${company.id}`}
                        aria-expanded={isCommentsOpen}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{isCommentsOpen ? "▼" : "▶"}</span>
                        <span>
                          メンターコメント ({company.mentorComments.length}件)
                        </span>
                      </button>

                      {isCommentsOpen && (
                        <div
                          data-testid={`comments-panel-${company.id}`}
                          className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3.5 border border-slate-200"
                        >
                          {company.mentorComments.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              まだメンターからのコメントはありません。
                            </p>
                          ) : (
                            <ul className="space-y-2">
                              {company.mentorComments.map((comment) => (
                                <li
                                  key={comment.id}
                                  data-testid="mentor-comment-item"
                                  className="rounded-lg bg-white p-3 border border-slate-200 text-sm flex items-start justify-between gap-3"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 text-xs">
                                      <span className="font-semibold text-indigo-700">
                                        {comment.author}
                                      </span>
                                      <span className="text-slate-400">
                                        {new Date(
                                          comment.createdAt,
                                        ).toLocaleDateString("ja-JP")}
                                      </span>
                                    </div>
                                    <p className="text-slate-700 whitespace-pre-wrap">
                                      {comment.content}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteComment(company, comment.id)
                                    }
                                    data-testid={`delete-comment-${comment.id}`}
                                    aria-label="コメントを削除"
                                    className="text-xs text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                                  >
                                    削除
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}

                          <form
                            onSubmit={(e) => handleAddComment(e, company)}
                            data-testid={`mentor-comment-form-${company.id}`}
                            className="space-y-2 pt-1"
                            noValidate
                          >
                            {draft.error && (
                              <div
                                role="alert"
                                data-testid={`mentor-comment-error-${company.id}`}
                                className="rounded bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 border border-rose-200"
                              >
                                {draft.error}
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <input
                                type="text"
                                value={draft.author}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [company.id]: {
                                      ...draft,
                                      author: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="メンター名（例: 佐藤メンター）"
                                aria-label="メンター名"
                                data-testid={`mentor-author-input-${company.id}`}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                              />
                              <input
                                type="text"
                                value={draft.content}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [company.id]: {
                                      ...draft,
                                      content: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="メンターからのアドバイス・コメントを入力"
                                aria-label="メンターコメント内容"
                                data-testid={`mentor-content-input-${company.id}`}
                                className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                              />
                              <button
                                type="submit"
                                disabled={draft.submitting}
                                data-testid={`mentor-submit-${company.id}`}
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                              >
                                {draft.submitting ? "投稿中..." : "コメント投稿"}
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="ページネーション"
                  data-testid="pagination"
                  className="flex flex-wrap items-center justify-center gap-2 pt-2"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage(safePage - 1)}
                    data-testid="pagination-prev"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    前へ
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        aria-current={page === safePage ? "page" : undefined}
                        data-testid={`pagination-page-${page}`}
                        className={`min-w-9 rounded-lg border px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                          page === safePage
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {page}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage(safePage + 1)}
                    data-testid="pagination-next"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    次へ
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </main>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="company-modal-title"
          data-testid="company-modal"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="company-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {editingCompany ? "企業情報を編集" : "企業を新規登録"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="モーダルを閉じる"
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
              {formError && (
                <div
                  role="alert"
                  data-testid="form-error"
                  className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 border border-rose-200"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="company-name"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  企業名 <span className="text-rose-600">*</span>
                </label>
                <input
                  id="company-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="例: 株式会社サンプルテック"
                  data-testid="company-name-input"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="company-position"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  職種 <span className="text-rose-600">*</span>
                </label>
                <input
                  id="company-position"
                  type="text"
                  value={form.position}
                  onChange={(e) =>
                    setForm({ ...form, position: e.target.value })
                  }
                  placeholder="例: バックエンドエンジニア"
                  data-testid="company-position-input"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="company-status"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    選考ステータス
                  </label>
                  <select
                    id="company-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as ApplicationStatus,
                      })
                    }
                    data-testid="company-status-input"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="company-priority"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    志望度
                  </label>
                  <select
                    id="company-priority"
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value as Priority,
                      })
                    }
                    data-testid="company-priority-input"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {PRIORITY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="company-impression"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    面接官の印象
                  </label>
                  <select
                    id="company-impression"
                    value={form.interviewerImpression}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        interviewerImpression: Number(
                          e.target.value,
                        ) as InterviewerImpression,
                      })
                    }
                    data-testid="company-impression-input"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {IMPRESSION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 cursor-pointer hover:bg-slate-50">
                  <input
                    id="company-reference-check"
                    type="checkbox"
                    checked={form.hasReferenceCheck}
                    onChange={(e) =>
                      setForm({ ...form, hasReferenceCheck: e.target.checked })
                    }
                    data-testid="company-reference-check-input"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>リファレンスチェックあり</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="company-next-date"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    次回予定日
                  </label>
                  <input
                    id="company-next-date"
                    type="date"
                    value={form.nextActionDate}
                    onChange={(e) =>
                      setForm({ ...form, nextActionDate: e.target.value })
                    }
                    data-testid="company-date-input"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="company-url"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    採用ページURL
                  </label>
                  <input
                    id="company-url"
                    type="url"
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="https://example.com"
                    data-testid="company-url-input"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="company-memo"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  メモ
                </label>
                <textarea
                  id="company-memo"
                  rows={2}
                  value={form.memo}
                  onChange={(e) => setForm({ ...form, memo: e.target.value })}
                  placeholder="準備事項や連絡内容などを記録"
                  data-testid="company-memo-input"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="company-reflection"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  就活結果の所感・振り返り{" "}
                  {(form.status === "offer" || form.status === "rejected") && (
                    <span className="text-rose-600 text-xs font-semibold">
                      *（内定・見送り時は必須）
                    </span>
                  )}
                </label>
                <textarea
                  id="company-reflection"
                  rows={3}
                  value={form.reflection}
                  onChange={(e) =>
                    setForm({ ...form, reflection: e.target.value })
                  }
                  placeholder="面接の手応え、良かった点、反省点や結果の所感を記入"
                  data-testid="company-reflection-input"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  data-testid="cancel-company-button"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  data-testid="save-company-button"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? "保存中..."
                    : editingCompany
                      ? "更新する"
                      : "登録する"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Decline Offer Modal */}
      {decliningCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="decline-modal-title"
          data-testid="decline-offer-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h2
              id="decline-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              内定を辞退しますか？
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              「<strong>{decliningCompany.name}</strong>
              」の内定を辞退し、ステータスを「見送り」に変更します。辞退理由は所感欄に記録されます。
            </p>

            <form
              onSubmit={handleConfirmDecline}
              className="mt-4 space-y-4"
              noValidate
            >
              {declineError && (
                <div
                  role="alert"
                  data-testid="decline-error"
                  className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 border border-rose-200"
                >
                  {declineError}
                </div>
              )}

              <div>
                <label
                  htmlFor="decline-reason"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  辞退理由 <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="decline-reason"
                  rows={3}
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="例: 提示年収・業務内容のギャップと面接時の違和感のため"
                  data-testid="decline-reason-input"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDecliningCompany(null)}
                  data-testid="cancel-decline-button"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={declining}
                  data-testid="confirm-decline-button"
                  className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60 cursor-pointer"
                >
                  {declining ? "処理中..." : "内定を辞退する"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          data-testid="delete-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h2
              id="delete-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              企業を削除しますか？
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              「<strong>{deletingCompany.name}</strong>
              」の選考情報を削除します。この操作は取り消せません。
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingCompany(null)}
                data-testid="cancel-delete-button"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                data-testid="confirm-delete-button"
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? "削除中..." : "削除する"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
