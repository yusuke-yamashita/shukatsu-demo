"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("メールアドレスとパスワードを入力してください。");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ログインに失敗しました。");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("通信エラーが発生しました。もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail("demo@example.com");
    setPassword("password123");
    setError("");
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 border border-indigo-100">
          E2Eテスト用デモサイト
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Pray Happiness Working
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          アカウントにログインして選考状況を管理します
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            data-testid="login-error"
            className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 border border-rose-200"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            メールアドレス
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="demo@example.com"
            data-testid="login-email"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            パスワード
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            data-testid="login-password"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          data-testid="login-submit"
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? "ログイン中..." : "ログイン"}
        </button>
      </form>

      <div className="mt-6 rounded-xl bg-slate-50 p-4 border border-slate-200 text-xs text-slate-600">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-semibold text-slate-700">
            デモ用アカウント情報
          </span>
          <button
            type="button"
            onClick={fillDemoCredentials}
            data-testid="fill-demo-credentials"
            className="text-indigo-600 hover:text-indigo-800 font-medium underline cursor-pointer"
          >
            自動入力する
          </button>
        </div>
        <p>
          メール: <code className="font-mono text-slate-800">demo@example.com</code>
        </p>
        <p>
          パスワード: <code className="font-mono text-slate-800">password123</code>
        </p>
      </div>
    </div>
  );
}
