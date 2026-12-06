import type { FeatureDefinition } from './reporters/structured-qa-reporter.ts';

export const PRAY_HAPPINESS_ERROR_PATTERN =
  /\[エラー\]|alert|login-error|所感の入力が必要|メンターコメントが1件以上必要/i;

export const PRAY_HAPPINESS_FEATURES: readonly FeatureDefinition[] = [
  {
    id: 'F-01',
    name: '認証・ログイン（正常系）',
    scopeDescription: 'デモ認証情報によるログインとダッシュボード遷移',
    matchers: [
      /自動入力する|login-submit|ログイン.*button|navigated to http:\/\/[^/]+\/$/i,
    ],
  },
  {
    id: 'F-02',
    name: '認証・ログイン（異常系・バリデーション）',
    scopeDescription: '未入力や誤った認証情報でのエラー表示',
    matchers: [
      /login-error|メールアドレスとパスワードを入力|正しくありません|invalid.*credential/i,
    ],
  },
  {
    id: 'F-03',
    name: 'ログアウト・セッション解除',
    scopeDescription: 'ログアウト操作とログイン画面へのリダイレクト',
    matchers: [/ログアウト|logout-button/i],
  },
  {
    id: 'F-04',
    name: '選考ステータス集計カード',
    scopeDescription: 'ステータス別件数表示とカードクリックによる絞り込み',
    matchers: [
      /summary-(all|interested|applied|screening|interview|offer|rejected)/i,
    ],
  },
  {
    id: 'F-05',
    name: 'キーワード検索・絞り込み',
    scopeDescription:
      'キーワード検索・ステータス絞り込み・リファレンスチェック絞り込み',
    matchers: [
      /search-input|キーワード検索|status-filter|ステータス絞り込み|reference-filter|リファレンスチェック/i,
    ],
  },
  {
    id: 'F-06',
    name: '並び替え（ソート）',
    scopeDescription:
      '更新日順・面接官の印象順・次回予定日順・企業名順の並び替え',
    matchers: [
      /sort-select|並び替え|面接官の印象が良い順|面接官の印象が低い順/i,
    ],
  },
  {
    id: 'F-07',
    name: 'ページネーション（5件表示）',
    scopeDescription: 'ページ番号・前へ/次へによるページ切り替え',
    matchers: [/pagination|前へ|次へ|ページ/i],
  },
  {
    id: 'F-08',
    name: '企業の新規登録・編集',
    scopeDescription: '登録/編集モーダルの入力・必須バリデーション・保存',
    matchers: [
      /企業を登録|add-company-button|company-modal|edit-company-button|企業情報を編集|企業を新規登録|save-company-button/i,
    ],
  },
  {
    id: 'F-09',
    name: '企業の削除（確認モーダル）',
    scopeDescription: '削除確認モーダルの表示・キャンセル・削除確定',
    matchers: [
      /delete-company-button|delete-modal|confirm-delete-button|企業を削除しますか/i,
    ],
  },
  {
    id: 'F-10',
    name: '即時更新 ＆ 条件付きビジネスルール',
    scopeDescription:
      '一覧上のステータス/印象変更、終了時所感必須・リファレンス内定制約',
    matchers: [
      /status-select-|impression-select-|就活結果の所感の入力が必要|メンターコメントが1件以上必要/i,
    ],
  },
  {
    id: 'F-11',
    name: '要再検討オファー警告 ＆ 内定辞退フロー',
    scopeDescription:
      '低評価内定の警告バナー表示・内定一覧確認・辞退理由入力と辞退処理',
    matchers: [
      /risky-offer-banner|filter-risky-offers|内定一覧で確認|内定を辞退する|decline-offer/i,
    ],
  },
  {
    id: 'F-12',
    name: 'メンターコメント機能',
    scopeDescription:
      'コメントパネル開閉・メンターコメント投稿・バリデーション・削除',
    matchers: [
      /メンターコメント|toggle-comments-|mentor-author|mentor-content|mentor-submit|delete-comment-/i,
    ],
  },
  {
    id: 'F-13',
    name: 'デモデータ初期化',
    scopeDescription: 'ヘッダーの「デモデータ初期化」ボタンによる初期状態復元',
    matchers: [/デモデータ初期化|reset-data-button/i],
  },
];
