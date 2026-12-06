# Pray Happiness Working（E2Eテスト用デモサイト）

Next.js（App Router）+ TypeScript + Tailwind CSS で作成した、ローカル動作用の中途採用（転職活動）管理サイトです。
外部仕様書は `docs/external-spec.md` にまとめています。
複数のE2Eテストツールで共通して使いやすいように、セマンティックなHTML・`aria` 属性・`data-testid`・データ初期化APIを備えています。

## 起動方法

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開きます（未ログイン時は `/login` にリダイレクトされます）。

## デモ用アカウント

- **メールアドレス**: `demo@example.com`
- **パスワード**: `password123`

※ ログイン画面の「自動入力する」ボタンでも入力できます。

## 主な機能（E2Eテストシナリオ例）

- **ログイン / ログアウト**: バリデーションエラー、誤った認証情報でのエラー表示、セッション維持
- **ステータス集計カード**: クリックでステータス絞り込み
- **検索・絞り込み・並び替え**:
  - 企業名 / 職種 / メモ / 所感のキーワード検索
  - ステータス絞り込み、**リファレンスチェック（あり/なし）絞り込み**
  - **面接官の印象が良い順 / 低い順**、更新日順、次回予定日順、企業名順ソート
- **企業の新規登録・編集**: モーダルフォーム入力（リファレンスチェック有無、面接官の印象1〜5、就活結果の所感・振り返り含む）
- **ステータス・面接官の印象の即時更新**: 一覧カード上のプルダウンから更新
- **メンターコメント**: 企業ごとのコメント一覧表示、新規投稿（メンター名・コメント内容）、削除
- **条件付きビジネスルール（探索的テスト向け）**:
  - `内定` / `見送り` への変更時は「就活結果の所感」が必須
  - `リファレンスチェックあり` の企業を `内定` にするにはメンターコメントが1件以上必須
- **要再検討オファー警告 ＆ 内定辞退フロー**:
  - `内定` かつ `面接官の印象が★2以下` の企業があると警告バナーと「内定を辞退する」ボタンが出現し、辞退理由を入力して `見送り` へ遷移可能
- **企業削除**: 確認モーダル経由での削除
- **ページネーション**: 1ページあたり5件表示（前へ / ページ番号 / 次へ、条件変更時は1ページ目へリセット）
- **データ初期化**: ヘッダーの「デモデータ初期化」ボタン、または `POST /api/reset`

## テスト前のデータ初期化API

ローカルデータは `data/companies.json` に保存されます。E2Eテスト実行前に初期状態（12社登録済み・3ページ分）へ戻したい場合は以下を呼び出せます（認証不要）。

```bash
curl -X POST http://localhost:3000/api/reset
```

## 主な `data-testid` 一覧

| 画面 / 要素 | `data-testid` |
| --- | --- |
| メール入力 | `login-email` |
| パスワード入力 | `login-password` |
| ログインボタン | `login-submit` |
| ログインエラー | `login-error` |
| 企業を登録ボタン | `add-company-button` |
| 検索入力 | `search-input` |
| ステータス絞り込み | `status-filter` |
| リファレンスチェック絞り込み | `reference-filter` |
| 並び替え（印象順含む） | `sort-select` |
| 企業カード | `company-card` |
| リファレンスチェックバッジ | `reference-check-badge` |
| 面接官の印象バッジ | `impression-badge` |
| 就活結果の所感 | `company-reflection` |
| ステータス変更（各企業） | `status-select-<id>` |
| 面接官の印象変更（各企業） | `impression-select-<id>` |
| メンターコメント開閉 | `toggle-comments-<id>` |
| メンター名入力 | `mentor-author-input-<id>` |
| メンターコメント入力 | `mentor-content-input-<id>` |
| メンターコメント投稿 | `mentor-submit-<id>` |
| メンターコメント削除 | `delete-comment-<commentId>` |
| 登録・編集モーダル | `company-modal` |
| リファレンスチェック入力 | `company-reference-check-input` |
| 面接官の印象入力 | `company-impression-input` |
| 就活結果の所感入力 | `company-reflection-input` |
| 削除確認モーダル | `delete-modal` |
| 削除確定ボタン | `confirm-delete-button` |
| デモデータ初期化ボタン | `reset-data-button` |
| ログアウトボタン | `logout-button` |
| トースト通知 | `toast` |
