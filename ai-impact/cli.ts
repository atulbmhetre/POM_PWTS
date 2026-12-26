import { execSync } from 'child_process';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { buildOrUpdateStore, searchStore } from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function getGitDiff(baseBranch?: string): string {
  try {
    const cmd = baseBranch
      ? `git diff ${baseBranch}...HEAD`
      : 'git diff HEAD';
    const diff = execSync(cmd, { cwd: REPO_ROOT, encoding: 'utf-8' }).trim();
    if (diff) return diff;

    return execSync('git diff --cached', { cwd: REPO_ROOT, encoding: 'utf-8' }).trim();
  } catch {
    return '';
  }
}

async function runIndex() {
  console.log('Indexing repository with AST chunker + local embeddings...');
  const start = Date.now();
  const stats = await buildOrUpdateStore(REPO_ROOT);
  const seconds = ((Date.now() - start) / 1000).toFixed(2);

  console.log(
    JSON.stringify(
      {
        status: 'indexed',
        durationSeconds: Number(seconds),
        ...stats,
      },
      null,
      2
    )
  );
}

async function runAnalyze(args: string[]) {
  const useDiff = args.includes('--diff');
  const baseIdx = args.indexOf('--base');
  const baseBranch = baseIdx !== -1 ? args[baseIdx + 1] : undefined;

  let queryText = '';
  let source = 'query';

  if (useDiff) {
    source = baseBranch ? `git diff ${baseBranch}...HEAD` : 'git diff HEAD';
    queryText = getGitDiff(baseBranch);
    if (!queryText) {
      console.error('No git diff changes found. Pass a text query instead, e.g. npm run ai:analyze -- "checkout postal code"');
      process.exit(1);
    }
  } else {
    queryText = args.filter((a) => !a.startsWith('--')).join(' ').trim();
    if (!queryText) {
      console.error('Usage: npm run ai:analyze -- "<requirement or change>" OR npm run ai:analyze -- --diff');
      process.exit(1);
    }
  }

  const normalizedQuery = queryText.slice(0, 2500);

  const impactedTests = await searchStore(normalizedQuery, {
    layers: ['test'],
    minScore: 0.55,
    maxResults: 10,
  });

  const impactedArtifacts = await searchStore(normalizedQuery, {
    layers: ['page', 'component', 'util', 'fixture', 'data', 'config'],
    minScore: 0.55,
    maxResults: 10,
  });

  const report = {
    source,
    summary: {
      impactedTestCount: impactedTests.length,
      impactedArtifactCount: impactedArtifacts.length,
      recommendation:
        impactedTests.length > 0
          ? `Run ${impactedTests.length} impacted test(s) first before full regression.`
          : 'No existing tests matched above 0.55 threshold; review impacted artifacts for potential new test coverage.',
    },
    impactedTests: impactedTests.map((m) => ({
      score: m.score,
      filePath: m.chunk.filePath,
      testName: m.chunk.symbolName,
    })),
    impactedArtifacts: impactedArtifacts.map((m) => ({
      score: m.score,
      filePath: m.chunk.filePath,
      symbol: m.chunk.symbolName,
      layer: m.chunk.layer,
    })),
  };

  console.log(JSON.stringify(report, null, 2));
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);

  if (command === 'index') {
    await runIndex();
  } else if (command === 'analyze') {
    await runAnalyze(rest);
  } else {
    console.error('Unknown command. Use: index | analyze');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});