import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pray Happiness Working | E2E Demo",
  description:
    "Pray Happiness Working - 中途採用（転職活動）の企業・選考ステータスを管理するE2Eテストデモ用アプリ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
        {children}
      </body>
    </html>
  );
}
