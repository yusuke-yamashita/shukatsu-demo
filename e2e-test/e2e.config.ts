import fs from 'node:fs';
import path from 'node:path';
import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { htmlReporter } from '@e2e-dev/html-reporter';
import { structuredQaReporter } from './reporters/structured-qa-reporter.ts';
import {
  PRAY_HAPPINESS_ERROR_PATTERN,
  PRAY_HAPPINESS_FEATURES,
} from './feature-catalog.ts';

const docsDir = path.resolve(import.meta.dirname, '../docs');
const externalSpec = fs.readFileSync(
  path.join(docsDir, 'external-spec.md'),
  'utf8',
);
const userPersona = fs.readFileSync(
  path.join(docsDir, 'user-persona.md'),
  'utf8',
);

const google = createGoogleGenerativeAI({
  apiKey: process.env.LLM_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

function createGeminiModel() {
  return google('gemini-2.5-flash');
}

export default {
  reporters: [
    'list',
    htmlReporter(),
    structuredQaReporter({
      features: PRAY_HAPPINESS_FEATURES,
      errorOutputPattern: PRAY_HAPPINESS_ERROR_PATTERN,
    }),
  ],
  agents: {
    default: {
      model: createGeminiModel(),
      system: 'You are a thorough QA agent. Verify every outcome.',
    },
    spec: {
      model: createGeminiModel(),
      context: externalSpec,
      maxContextBytes: 32768,
      system:
        '提供された外部仕様書と実際のアプリの挙動にズレがないか丁寧に検証し、不具合や仕様との差異があれば明確な再現手順とともに報告してください。',
    },
    persona: {
      model: createGeminiModel(),
      context: userPersona,
      maxContextBytes: 32768,
      system:
        'コンテキストに記載された人物になりきって操作してください。彼にとって価値のあるテストや、実際に使いながら思いついたアイデア・試したくなったことを自由に探索し、見つけた不具合や違和感・問題点を報告してください。',
    },
  },
  targets: [
    {
      engine: web(),
      app: {
        url: process.env.APP_URL ?? 'http://localhost:3000',
        // Or let the runner start the dev server:
        // command: { executable: 'npm', args: ['run', 'dev'] },
      },
    },
  ],
} satisfies E2EConfig;
