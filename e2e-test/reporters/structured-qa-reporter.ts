import path from 'node:path';
import type { FinishedRun, Reporter } from 'e2e';
import { generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

interface FeatureDefinition {
  id: string;
  name: string;
  scopeDescription: string;
  matchers: RegExp[];
}

const FEATURE_CATALOG: FeatureDefinition[] = [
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
    matchers: [/summary-(all|interested|applied|screening|interview|offer|rejected)/i],
  },
  {
    id: 'F-05',
    name: 'キーワード検索・絞り込み',
    scopeDescription: 'キーワード検索・ステータス絞り込み・リファレンスチェック絞り込み',
    matchers: [
      /search-input|キーワード検索|status-filter|ステータス絞り込み|reference-filter|リファレンスチェック/i,
    ],
  },
  {
    id: 'F-06',
    name: '並び替え（ソート）',
    scopeDescription: '更新日順・面接官の印象順・次回予定日順・企業名順の並び替え',
    matchers: [/sort-select|並び替え|面接官の印象が良い順|面接官の印象が低い順/i],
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
    matchers: [/delete-company-button|delete-modal|confirm-delete-button|企業を削除しますか/i],
  },
  {
    id: 'F-10',
    name: '即時更新 ＆ 条件付きビジネスルール',
    scopeDescription: '一覧上のステータス/印象変更、終了時所感必須・リファレンス内定制約',
    matchers: [
      /status-select-|impression-select-|就活結果の所感の入力が必要|メンターコメントが1件以上必要/i,
    ],
  },
  {
    id: 'F-11',
    name: '要再検討オファー警告 ＆ 内定辞退フロー',
    scopeDescription: '低評価内定の警告バナー表示・内定一覧確認・辞退理由入力と辞退処理',
    matchers: [
      /risky-offer-banner|filter-risky-offers|内定一覧で確認|内定を辞退する|decline-offer/i,
    ],
  },
  {
    id: 'F-12',
    name: 'メンターコメント機能',
    scopeDescription: 'コメントパネル開閉・メンターコメント投稿・バリデーション・削除',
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

interface ExtractedCase {
  id: string;
  anchor: string;
  title: string;
  features: string[];
  scope: string;
  status: string;
  durationMs: number;
  location: string;
  inputs: string[];
  outputs: string[];
  errors: string[];
  findings: Array<{
    title: string;
    kind: string;
    severity: number;
    expected: string;
    actual: string;
    reproduction: string[];
  }>;
  summary: string;
}

interface RawEvent {
  kind?: string;
  name?: string;
  detail?: string;
  status?: string;
  code?: string;
}

interface RawStep {
  index?: number;
  kind?: string;
  api?: string;
  label?: string;
  status?: string;
  durationMs?: number;
  error?: { code?: string; message?: string };
  screen?: {
    location?: string;
    nodes?: number;
    changes?: string[];
  };
  events?: RawEvent[];
}

interface RawExploreStep {
  index: number;
  title: string;
  instruction: string;
  status: string;
  summary?: string;
  durationMs?: number;
}

interface RawFinding {
  step?: number;
  kind?: string;
  severity?: number;
  title?: string;
  expected?: string;
  actual?: string;
  reproduction?: string[];
  path?: string;
}

function classifyFeatures(corpus: string): string[] {
  const matched = FEATURE_CATALOG.filter((f) =>
    f.matchers.some((rx) => rx.test(corpus)),
  ).map((f) => `${f.id} ${f.name}`);
  return matched.length > 0 ? matched : ['その他 / 画面全般'];
}

function extractInputsFromStep(step: RawStep | undefined): string[] {
  if (!step?.events) return [];
  const inputs: string[] = [];
  for (const ev of step.events) {
    if (ev.kind === 'engine' && ev.detail) {
      inputs.push(ev.detail);
    }
  }
  return inputs;
}

function extractOutputsFromStep(step: RawStep | undefined): string[] {
  if (!step) return [];
  const outputs: string[] = [];
  for (const ev of step.events ?? []) {
    if (ev.kind === 'navigation' && ev.detail) {
      outputs.push(`[遷移] ${ev.detail}`);
    }
  }
  if (step.screen?.location) {
    outputs.push(`[到達URL] ${step.screen.location}`);
  }
  const meaningfulChanges = (step.screen?.changes ?? [])
    .filter((c) => /alert|status|dialog|toast|added button|added text|removed|changed/i.test(c))
    .slice(0, 8);
  for (const ch of meaningfulChanges) {
    outputs.push(`[画面変化] ${ch}`);
  }
  if (step.error?.message) {
    outputs.push(`[エラー] ${step.error.code ?? 'ERROR'}: ${step.error.message}`);
  }
  return outputs;
}

function extractCases(run: FinishedRun): {
  cases: ExtractedCase[];
  visitedUrls: string[];
  endedReason: string;
  agentName: string;
  modelName: string;
  goal: string;
  allFindings: RawFinding[];
  appErrors: string[];
} {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reportRun = run.report.run as any;
  const results = Array.isArray(reportRun.results) ? reportRun.results : [];
  const firstResult = results[0];
  const attempt = firstResult?.attempts?.[firstResult.attempts.length - 1];
  const attemptSteps: RawStep[] = Array.isArray(attempt?.steps) ? attempt.steps : [];
  const explore = reportRun.explore as
    | {
        goal?: string;
        ended?: string;
        summary?: string;
        steps?: RawExploreStep[];
        findings?: RawFinding[];
      }
    | undefined;

  const visitedSet = new Set<string>();
  for (const s of attemptSteps) {
    if (s.screen?.location) visitedSet.add(s.screen.location);
    for (const ev of s.events ?? []) {
      if (ev.kind === 'navigation' && ev.detail) {
        const m = ev.detail.match(/https?:\/\/\S+/);
        if (m) visitedSet.add(m[0]);
      }
    }
  }

  const appErrors: string[] = [];
  for (const log of attempt?.appLog ?? []) {
    if (log.level === 'error' || log.level === 'warn') {
      appErrors.push(`[${log.source ?? 'app'}:${log.level}] ${log.text ?? ''}`);
    }
  }

  const allFindings: RawFinding[] = Array.isArray(explore?.findings)
    ? explore.findings
    : [];

  const cases: ExtractedCase[] = [];

  if (explore && Array.isArray(explore.steps) && explore.steps.length > 0) {
    const actSteps = attemptSteps.filter((s) => s.api === 'agent.act');
    explore.steps.forEach((es, idx) => {
      const matchedAct = actSteps[idx];
      const inputs = extractInputsFromStep(matchedAct);
      const outputs = extractOutputsFromStep(matchedAct);
      const stepFindings = allFindings
        .filter((f) => f.step === es.index)
        .map((f) => ({
          title: f.title ?? '名称未設定の不具合',
          kind: f.kind ?? 'issue',
          severity: f.severity ?? 3,
          expected: f.expected ?? '',
          actual: f.actual ?? '',
          reproduction: f.reproduction ?? [],
        }));

      const corpus = [
        es.title,
        es.instruction,
        es.summary ?? '',
        ...inputs,
        ...outputs,
      ].join('\n');

      const idNum = String(idx + 1).padStart(2, '0');
      cases.push({
        id: `TC-${idNum}`,
        anchor: `tc-${idNum}`,
        title: es.title,
        features: classifyFeatures(corpus),
        scope: es.instruction,
        status: stepFindings.length > 0 ? 'finding' : es.status,
        durationMs: es.durationMs ?? matchedAct?.durationMs ?? 0,
        location: matchedAct?.screen?.location ?? '',
        inputs,
        outputs,
        errors: matchedAct?.error?.message ? [matchedAct.error.message] : [],
        findings: stepFindings,
        summary: es.summary ?? '',
      });
    });
  } else {
    results.forEach((res: Record<string, unknown>, idx: number) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const att = (res.attempts as any[])?.[(res.attempts as any[]).length - 1];
      const steps: RawStep[] = Array.isArray(att?.steps) ? att.steps : [];
      const inputs = steps.flatMap((s) => extractInputsFromStep(s));
      const outputs = steps.flatMap((s) => extractOutputsFromStep(s));
      const titlePath = Array.isArray(res.titlePath)
        ? (res.titlePath as string[]).join(' > ')
        : String(res.testId ?? `Test ${idx + 1}`);
      const corpus = [titlePath, ...inputs, ...outputs].join('\n');
      const idNum = String(idx + 1).padStart(2, '0');
      cases.push({
        id: `TC-${idNum}`,
        anchor: `tc-${idNum}`,
        title: titlePath,
        features: classifyFeatures(corpus),
        scope: `スクリプトテスト: ${String(res.file ?? '')}`,
        status: String(res.status ?? 'unknown'),
        durationMs: Number(att?.durationMs ?? 0),
        location: steps[steps.length - 1]?.screen?.location ?? '',
        inputs,
        outputs,
        errors: att?.error?.message ? [String(att.error.message)] : [],
        findings: [],
        summary: '',
      });
    });
  }

  const endedReason =
    explore?.ended ?? (run.status === 'passed' ? 'finished' : run.status);
  const agentName = String(firstResult?.agent ?? 'default');
  const modelName = String(
    reportRun.agents?.[agentName]?.model ??
      reportRun.model ??
      'google.generative-ai/gemini-2.5-flash',
  );
  const goal = explore?.goal ?? '(スクリプトテスト実行)';

  return {
    cases,
    visitedUrls: [...visitedSet],
    endedReason,
    agentName,
    modelName,
    goal,
    allFindings,
    appErrors,
  };
}

function buildFeatureCoverage(cases: ExtractedCase[]) {
  return FEATURE_CATALOG.map((feature) => {
    const matchedCases: ExtractedCase[] = [];
    const matchedEvidence: string[] = [];

    for (const tc of cases) {
      // Input（実際のブラウザ操作）と、エラー/アラート系のOutputのみを証拠として厳密判定する
      const actionLines = tc.inputs;
      const errorOrAlertOutputs = tc.outputs.filter((o) =>
        /\[エラー\]|alert|login-error|所感の入力が必要|メンターコメントが1件以上必要/i.test(
          o,
        ),
      );
      const candidates = [...actionLines, ...errorOrAlertOutputs];
      const hits = candidates.filter((line) =>
        feature.matchers.some((rx) => rx.test(line)),
      );

      if (hits.length > 0) {
        matchedCases.push(tc);
        matchedEvidence.push(...hits);
      }
    }

    const hasFinding = matchedCases.some(
      (tc) =>
        tc.findings.length > 0 ||
        tc.status === 'failed' ||
        tc.status === 'finding',
    );
    const status =
      matchedCases.length === 0
        ? 'unverified'
        : hasFinding
          ? 'issue'
          : 'verified';

    const evidenceSnippets = [...new Set(matchedEvidence)].slice(0, 3);

    return {
      feature,
      status,
      matchedCases,
      evidenceSnippets,
    };
  });
}

async function synthesizeInsightsWithLLM(
  payload: {
    goal: string;
    agentName: string;
    endedReason: string;
    verifiedFeatures: string[];
    unverifiedFeatures: string[];
    cases: Array<{
      id: string;
      title: string;
      status: string;
      inputs: string[];
      outputs: string[];
      findings: ExtractedCase['findings'];
      summary: string;
    }>;
  },
  signal: AbortSignal,
): Promise<string | null> {
  const apiKey =
    process.env.LLM_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey || signal.aborted) return null;

  try {
    const google = createGoogleGenerativeAI({ apiKey });
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), 25_000);
    const onAbort = () => timeoutController.abort();
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      const { text } = await generateText({
        model: google('gemini-2.5-flash'),
        abortSignal: timeoutController.signal,
        system:
          'あなたはシニアQAエンジニアです。与えられたテスト実行の事実ログのみを根拠に、推測や捏造をせず日本語のMarkdownで要約してください。各記述では必ず [TC-01](#tc-01) のようにケースIDを参照してください。',
        prompt: [
          '以下のテスト実行結果（事実データ）をもとに、次の2つの見出しだけをMarkdownで出力してください。',
          '',
          '### 抽象化サマリー（何が事実として検証できたか / できていないか）',
          '- 3〜5行の箇条書き。実際に確認できた範囲と、今回未検証のまま残った重要領域をケースID参照付きで明確に分けて書く。',
          '',
          '### 新たに学習できたこと・テストエンジニアが把握すべきこと',
          '- **新たに学習できたこと（挙動・仕様の知見）**: 今回の実行から判明したアプリの振る舞い・制約・強み/弱み',
          '- **テストエンジニアが把握すべきリスク・注意点**: バグ・途中中断・未検証領域に潜むリスク',
          '- **次に優先して検証すべきアイデア**: 今回の未検証領域や発見を踏まえた具体的な次アクション（2〜3点）',
          '',
          '事実データ(JSON):',
          JSON.stringify(payload, null, 2),
        ].join('\n'),
      });
      return text.trim() || null;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    }
  } catch {
    return null;
  }
}

function buildFallbackInsights(
  coverage: ReturnType<typeof buildFeatureCoverage>,
  cases: ExtractedCase[],
  endedReason: string,
): string {
  const verified = coverage.filter((c) => c.status === 'verified');
  const issues = coverage.filter((c) => c.status === 'issue');
  const unverified = coverage.filter((c) => c.status === 'unverified');

  const lines: string[] = [
    '### 抽象化サマリー（何が事実として検証できたか / できていないか）',
    `- 全 ${coverage.length} 機能区分のうち、**${verified.length} 機能で正常動作の証跡を確認**、**${issues.length} 機能で不具合/異常を検出**、**${unverified.length} 機能は未検証**です。`,
    `- 実行ステータス: \`${endedReason}\`（実行ケース数: ${cases.length}件）。`,
  ];
  if (verified.length > 0) {
    lines.push(
      `- 検証できた主な領域: ${verified
        .map(
          (v) =>
            `${v.feature.name}（${v.matchedCases
              .map((tc) => `[${tc.id}](#${tc.anchor})`)
              .join(', ')}）`,
        )
        .join(' / ')}`,
    );
  }
  if (unverified.length > 0) {
    lines.push(
      `- 未検証のまま残った領域: ${unverified.map((u) => u.feature.name).join('、')}`,
    );
  }

  lines.push(
    '',
    '### 新たに学習できたこと・テストエンジニアが把握すべきこと',
    `- **テストエンジニアが把握すべきこと**: 「バグ0件」であっても未検証の ${unverified.length} 機能は品質が保証されていません。特に条件付きビジネスルールや異常系は明示的に狙う必要があります。`,
  );
  if (endedReason !== 'finished') {
    lines.push(
      `- **実行中断への注意**: 今回の探索は \`${endedReason}\` で終了しているため、計画された全ステップが回りきっていません。`,
    );
  }
  if (unverified.length > 0) {
    lines.push(
      `- **次に優先すべき検証**: ${unverified
        .slice(0, 3)
        .map((u) => `${u.feature.id} ${u.feature.name}`)
        .join(' / ')}`,
    );
  }

  return lines.join('\n');
}

export function structuredQaReporter(options?: {
  outputFile?: string;
}): Reporter {
  return {
    name: 'structured-qa',
    async reportFiles(run, signal) {
      const {
        cases,
        visitedUrls,
        endedReason,
        agentName,
        modelName,
        goal,
        allFindings,
        appErrors,
      } = extractCases(run);

      const coverage = buildFeatureCoverage(cases);
      const verifiedCount = coverage.filter(
        (c) => c.status === 'verified' || c.status === 'issue',
      ).length;

      const llmInsights = await synthesizeInsightsWithLLM(
        {
          goal,
          agentName,
          endedReason,
          verifiedFeatures: coverage
            .filter((c) => c.status !== 'unverified')
            .map(
              (c) =>
                `${c.feature.id} ${c.feature.name} [${c.status}] (${c.matchedCases.map((tc) => tc.id).join(', ')})`,
            ),
          unverifiedFeatures: coverage
            .filter((c) => c.status === 'unverified')
            .map((c) => `${c.feature.id} ${c.feature.name}`),
          cases: cases.map((tc) => ({
            id: tc.id,
            title: tc.title,
            status: tc.status,
            inputs: tc.inputs.slice(0, 12),
            outputs: tc.outputs.slice(0, 8),
            findings: tc.findings,
            summary: tc.summary,
          })),
        },
        signal,
      );

      const insightsSection =
        llmInsights ?? buildFallbackInsights(coverage, cases, endedReason);

      const lines: string[] = [
        '# 構造化QA検証レポート（事実ベース）',
        '',
        '## 1. 実行概要（Fact Summary）',
        '',
        '| 項目 | 値 |',
        '| --- | --- |',
        `| 実行日時 | ${run.report.run.startedAt} |`,
        `| エージェント | \`${agentName}\` |`,
        `| モデル | \`${modelName}\` |`,
        `| 探索ゴール / 対象 | ${goal} |`,
        `| 全体ステータス | \`${run.status}\`（終了理由: \`${endedReason}\`） |`,
        `| 実行ケース数 | ${cases.length} 件 |`,
        `| 機能カバレッジ（事実ベース） | **${verifiedCount} / ${coverage.length} 機能** |`,
        `| 発見された不具合（Findings） | ${allFindings.length} 件 |`,
        `| 実際に到達したURL | ${visitedUrls.length > 0 ? visitedUrls.map((u) => `\`${u}\``).join(', ') : 'なし'} |`,
        '',
        '---',
        '',
        '## 2. 抽象化サマリー ＆ テストエンジニア向け知見',
        '',
        insightsSection,
        '',
        '---',
        '',
        '## 3. 機能別カバレッジ表（検証できたこと / できていないこと）',
        '',
        '> 判定はAIの自己申告ではなく、ブラウザ上で実際に記録された操作（Input）および画面変化（Output）のログを根拠としています。',
        '',
        '| 機能ID | フィーチャー | 判定 | 参照ケース | 実行ログ上の事実（抜粋） |',
        '| --- | --- | --- | --- | --- |',
      ];

      for (const row of coverage) {
        const badge =
          row.status === 'verified'
            ? '✅ 検証済み'
            : row.status === 'issue'
              ? '⚠️ 不具合検出'
              : '⬜ 未検証';
        const refs =
          row.matchedCases.length > 0
            ? row.matchedCases
                .map((tc) => `[${tc.id}](#${tc.anchor})`)
                .join(', ')
            : '-';
        const evidence =
          row.evidenceSnippets.length > 0
            ? row.evidenceSnippets
                .map((s) => s.replace(/\|/g, '\\|').slice(0, 60))
                .join(' / ')
            : '（今回の実行ログに該当操作なし）';
        lines.push(
          `| ${row.feature.id} | ${row.feature.name} | ${badge} | ${refs} | ${evidence} |`,
        );
      }

      if (allFindings.length > 0) {
        lines.push('', '---', '', '## 4. 発見された不具合一覧（Findings）', '');
        allFindings.forEach((f, idx) => {
          const stepRef = f.step
            ? `[TC-${String(f.step).padStart(2, '0')}](#tc-${String(f.step).padStart(2, '0')})`
            : '-';
          lines.push(
            `### Finding #${idx + 1}: ${f.title ?? '不具合'}（重要度: ${f.severity ?? '-'} / 種別: ${f.kind ?? 'issue'}）`,
            `- **該当ケース**: ${stepRef}`,
            `- **発生パス**: \`${f.path ?? '-'}\``,
            `- **期待動作**: ${f.expected ?? '-'}`,
            `- **実際の動作**: ${f.actual ?? '-'}`,
            `- **再現手順**:`,
            ...(f.reproduction ?? []).map((step, i) => `  ${i + 1}. ${step}`),
            '',
          );
        });
      }

      lines.push(
        '',
        '---',
        '',
        `## ${allFindings.length > 0 ? '5' : '4'}. テストケース詳細（具体：Input / Output / 証跡）`,
        '',
      );

      if (cases.length === 0) {
        lines.push('実行されたテストケースはありません。');
      } else {
        for (const tc of cases) {
          const statusLabel =
            tc.status === 'passed'
              ? '✅ PASS'
              : tc.status === 'finding'
                ? '⚠️ FINDING'
                : `❌ ${tc.status.toUpperCase()}`;

          lines.push(
            `<a id="${tc.anchor}"></a>`,
            `### ${tc.id}: ${tc.title}（${statusLabel} / ${(tc.durationMs / 1000).toFixed(2)}s）`,
            '',
            `- **対象フィーチャー**: ${tc.features.join(' / ')}`,
            `- **狙い・カバレッジ範囲**: ${tc.scope}`,
            `- **最終到達URL**: ${tc.location ? `\`${tc.location}\`` : '-'}`,
            '',
            '#### Input（実際に実行した操作・入力値）',
          );

          if (tc.inputs.length === 0) {
            lines.push('- （記録されたブラウザ操作なし）');
          } else {
            tc.inputs.forEach((inp, i) => {
              lines.push(`${i + 1}. \`${inp}\``);
            });
          }

          lines.push('', '#### Output（返ってきた結果・画面変化・エラー）');
          if (tc.outputs.length === 0) {
            lines.push('- （記録された画面変化・遷移なし）');
          } else {
            tc.outputs.forEach((out) => {
              lines.push(`- ${out}`);
            });
          }

          if (tc.findings.length > 0) {
            lines.push('', '#### このケースで検出された不具合');
            tc.findings.forEach((f) => {
              lines.push(
                `- **[Severity ${f.severity}] ${f.title}**: 期待「${f.expected}」 / 実際「${f.actual}」`,
              );
            });
          }

          if (tc.summary) {
            lines.push('', '#### 実行メモ（エージェント要約）', `> ${tc.summary}`);
          }
          lines.push('');
        }
      }

      if (appErrors.length > 0) {
        lines.push(
          '---',
          '',
          '## 付録：アプリ側コンソールエラー / 警告ログ',
          '',
          ...appErrors.slice(0, 20).map((e) => `- \`${e}\``),
          '',
        );
      }

      const targetPath =
        options?.outputFile ??
        path.join(run.outputDir, 'structured-qa-report.md');

      return [
        {
          path: targetPath,
          content: lines.join('\n'),
          label: 'QA Report',
          note: `(${verifiedCount}/${coverage.length} features covered)`,
        },
      ];
    },
  };
}
