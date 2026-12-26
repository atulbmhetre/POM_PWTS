import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  ingestAllureRun,
  loadTriageStore,
  ParsedAllureResult,
  readAllureResults,
  searchFailures,
} from './triageStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function buildDemoAllureResults(): ParsedAllureResult[] {
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  return [
    {
      testName: 'Checkout recorded cart flow',
      filePath: 'tests/cart.spec.ts',
      status: 'failed',
      errorMessage:
        "TimeoutError: locator.fill: Timeout 5000ms exceeded.\nCall log:\n  - waiting for locator('[data-test=\"postalCode\"]')",
      stackTrace:
        'TimeoutError: locator.fill: Timeout 5000ms exceeded.\n    at CheckoutPage.submitShippingDetails (D:/PLAYWRIGHT/POM_PWTS/pages/CheckoutPage.ts:28:31)\n    at D:/PLAYWRIGHT/POM_PWTS/tests/cart.spec.ts:42:22',
      browser: 'chromium',
      environment: 'dev',
      timestampIso: threeDaysAgo,
    },
    {
      testName: 'Validate empty postal code error',
      filePath: 'tests/cart.spec.ts',
      status: 'failed',
      errorMessage:
        "TimeoutError: locator.fill: Timeout 5000ms exceeded.\nCall log:\n  - waiting for locator('[data-test=\"postalCode\"]')",
      stackTrace:
        'TimeoutError: locator.fill: Timeout 5000ms exceeded.\n    at CheckoutPage.submitShippingDetails (D:/PLAYWRIGHT/POM_PWTS/pages/CheckoutPage.ts:28:31)\n    at D:/PLAYWRIGHT/POM_PWTS/tests/cart.spec.ts:58:22',
      browser: 'firefox',
      environment: 'qa',
      timestampIso: now,
    },
    {
      testName: 'Valid login',
      filePath: 'tests/login.spec.ts',
      status: 'failed',
      errorMessage:
        'Error: expect(page).toHaveURL(expected) failed\nExpected: "https://saucedemo.com"\nReceived: "https://saucedemo.com"',
      stackTrace:
        'Error: expect(page).toHaveURL(expected) failed\n    at LoginPage.verifyLoginSuccess (D:/PLAYWRIGHT/POM_PWTS/pages/LoginPage.ts:24:29)\n    at D:/PLAYWRIGHT/POM_PWTS/tests/login.spec.ts:15:21',
      browser: 'chromium',
      environment: 'dev',
      timestampIso: now,
    },
  ];
}

async function runIngest(args: string[]) {
  const useDemo = args.includes('--demo');
  const results = useDemo ? buildDemoAllureResults() : readAllureResults(REPO_ROOT);

  if (results.length === 0) {
    console.log(
      JSON.stringify(
        {
          status: 'no_results',
          message:
            'No allure-results/*-result.json files found. Run `npx playwright test` first or test with `npm run ai:triage:ingest -- --demo`.',
        },
        null,
        2
      )
    );
    return;
  }

  const stats = await ingestAllureRun(REPO_ROOT, results);
  console.log(
    JSON.stringify(
      {
        status: 'ingested',
        source: useDemo ? 'demo-sample' : 'allure-results',
        ...stats,
      },
      null,
      2
    )
  );
}

async function runQuery(args: string[]) {
  const queryText = args.join(' ').trim();
  if (!queryText) {
    console.error('Usage: npm run ai:triage:query -- "<error message, locator, or question>"');
    process.exit(1);
  }

  const matches = await searchFailures(queryText, 0.45);
  console.log(
    JSON.stringify(
      {
        query: queryText,
        matchCount: matches.length,
        matches,
      },
      null,
      2
    )
  );
}

function runSummary() {
  const store = loadTriageStore();
  const active = store.failures.filter((f) => f.status === 'active');
  const resolved = store.failures.filter((f) => f.status === 'resolved');

  const byCategory: Record<string, number> = {};
  for (const f of active) {
    byCategory[f.category] = (byCategory[f.category] || 0) + 1;
  }

  console.log(
    JSON.stringify(
      {
        updatedAt: store.updatedAt || null,
        totalUniqueSignatures: store.failures.length,
        activeCount: active.length,
        resolvedCount: resolved.length,
        activeByCategory: byCategory,
        topActiveFailures: active
          .sort((a, b) => b.occurrenceCount - a.occurrenceCount)
          .slice(0, 5)
          .map((f) => ({
            id: f.id,
            category: f.category,
            module: f.module,
            locator: f.extractedLocator,
            pageObjectLocation: f.pageObjectLocation,
            occurrenceCount: f.occurrenceCount,
            affectedTestCount: f.affectedTests.length,
            affectedTests: f.affectedTests,
            browsers: f.browsers,
            environments: f.environments,
            firstSeen: f.firstSeen,
            lastSeen: f.lastSeen,
            firstGitCommit: f.firstGitCommit,
            firstGitAuthor: f.firstGitAuthor,
          })),
      },
      null,
      2
    )
  );
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);

  if (command === 'ingest') {
    await runIngest(rest);
  } else if (command === 'query') {
    await runQuery(rest);
  } else if (command === 'summary') {
    runSummary();
  } else {
    console.error('Unknown command. Use: ingest | query | summary');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
