import { execSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { cosineSimilarity, embedText } from '../ai-impact/embedder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_TRIAGE_STORE_PATH = path.join(__dirname, '.failure-store.json');

export type FailureCategory =
    | 'Selector Drift'
    | 'Flaky / Timeout'
    | 'Real App Bug (Assertion)'
    | 'Environment / Network'
    | 'Unknown';

export interface StoredFailure {
    id: string;
    signature: string;
    status: 'active' | 'resolved';
    category: FailureCategory;
    module: string;
    extractedLocator: string | null;
    pageObjectLocation: string | null;
    sampleErrorMessage: string;
    sampleStackTrace: string;
    firstSeen: string;
    lastSeen: string;
    occurrenceCount: number;
    consecutiveFailures: number;
    isFlaky: boolean;
    affectedTests: string[];
    affectedFiles: string[];
    browsers: string[];
    environments: string[];
    firstGitCommit: string;
    firstGitAuthor: string;
    lastGitCommit: string;
    embedding: number[];
}

export interface TriageStoreData {
    updatedAt: string;
    failures: StoredFailure[];
}

export interface ParsedAllureResult {
    testName: string;
    filePath: string;
    status: 'passed' | 'failed' | 'broken' | 'skipped';
    errorMessage: string;
    stackTrace: string;
    browser: string;
    environment: string;
    timestampIso: string;
}

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\u001b\[[0-9;]*m/g;

function stripAnsi(text: string): string {
    return text.replace(ANSI_REGEX, '').trim();
}

function hashSignature(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12);
}

export function extractLocatorFromError(errorMessage: string): string | null {
    const patterns = [
        /locator\((['"`])(.+?)\1\)/,
        /(getBy(?:Role|TestId|Text|Label|Placeholder|AltText|Title)\([^)]+\))/,
        /waiting for selector\s+(['"`])(.+?)\1/i,
    ];

    for (const regex of patterns) {
        const match = errorMessage.match(regex);
        if (match) {
            return match[2] ?? match[1] ?? null;
        }
    }
    return null;
}

export function extractPageObjectLocation(stackTrace: string): string | null {
    const lines = stackTrace.split('\n');
    for (const line of lines) {
        const match = line.match(/at\s+([^\s(]+)?\s*\(?.*((?:pages|components|utils|fixtures)[\\/][^\s):]+:\d+)/i);
        if (match) {
            const fn = match[1] ? `${match[1]} (` : '';
            const loc = match[2].replace(/\\/g, '/');
            return fn ? `${fn}${loc})` : loc;
        }
    }
    return null;
}

function inferModule(filePath: string): string {
    const base = path.basename(filePath).replace(/\.(spec|test|setup)\.ts$/i, '');
    return base || 'general';
}

export function classifyFailure(errorMessage: string, locator: string | null): FailureCategory {
    const lower = errorMessage.toLowerCase();

    if (lower.includes('expect(') || lower.includes('tohave') || lower.includes('tobe') || lower.includes('tocontain')) {
        return 'Real App Bug (Assertion)';
    }
    if (
        lower.includes('econnrefused') ||
        lower.includes('err_connection') ||
        lower.includes('net::err') ||
        lower.includes('502 bad gateway') ||
        lower.includes('503 service')
    ) {
        return 'Environment / Network';
    }
    if (
        locator &&
        (lower.includes('waiting for locator') ||
            lower.includes('waiting for selector') ||
            lower.includes('strict mode violation') ||
            lower.includes('element is not visible') ||
            lower.includes('element is not attached'))
    ) {
        return 'Selector Drift';
    }
    if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('target closed')) {
        return 'Flaky / Timeout';
    }
    return 'Unknown';
}

function getGitContext(repoRoot: string): { commit: string; author: string } {
    try {
        const commit = execSync('git rev-parse --short HEAD', { cwd: repoRoot, encoding: 'utf-8' }).trim();
        const author = execSync('git log -1 --pretty=format:%an', { cwd: repoRoot, encoding: 'utf-8' }).trim();
        return { commit: commit || 'unknown', author: author || 'unknown' };
    } catch {
        return { commit: 'unknown', author: 'unknown' };
    }
}

export function readAllureResults(repoRoot: string): ParsedAllureResult[] {
    const allureDir = path.join(repoRoot, 'allure-results');
    if (!fs.existsSync(allureDir)) return [];

    const resultFiles = fs.readdirSync(allureDir).filter((f) => f.endsWith('-result.json'));
    const results: ParsedAllureResult[] = [];

    for (const file of resultFiles) {
        try {
            const raw = JSON.parse(fs.readFileSync(path.join(allureDir, file), 'utf-8'));
            const status = raw.status as ParsedAllureResult['status'];
            if (!status) continue;

            const testName: string = raw.name || 'Unnamed test';
            const fullName: string = raw.fullName || '';
            const filePath = fullName.includes(':') ? fullName.split(':')[0] : fullName || 'unknown';
            const errorMessage = stripAnsi(raw.statusDetails?.message || '');
            const stackTrace = stripAnsi(raw.statusDetails?.trace || '');
            const timestampMs = typeof raw.stop === 'number' ? raw.stop : Date.now();

            const params: { name?: string; value?: string }[] = Array.isArray(raw.parameters) ? raw.parameters : [];
            const labels: { name?: string; value?: string }[] = Array.isArray(raw.labels) ? raw.labels : [];

            const browser =
                params.find((p) => p.name?.toLowerCase() === 'project')?.value ||
                labels.find((l) => l.name?.toLowerCase() === 'browser')?.value ||
                'default';

            const environment =
                labels.find((l) => l.name?.toLowerCase() === 'env' || l.name?.toLowerCase() === 'environment')?.value ||
                process.env.TEST_ENV ||
                'dev';

            results.push({
                testName,
                filePath,
                status,
                errorMessage,
                stackTrace,
                browser,
                environment,
                timestampIso: new Date(timestampMs).toISOString(),
            });
        } catch {
            // Skip malformed JSON
        }
    }

    return results;
}

export function loadTriageStore(storePath = DEFAULT_TRIAGE_STORE_PATH): TriageStoreData {
    if (!fs.existsSync(storePath)) {
        return { updatedAt: '', failures: [] };
    }
    return JSON.parse(fs.readFileSync(storePath, 'utf-8')) as TriageStoreData;
}

export async function ingestAllureRun(
    repoRoot: string,
    incoming: ParsedAllureResult[],
    storePath = DEFAULT_TRIAGE_STORE_PATH
): Promise<{
    totalResultsRead: number;
    failedCount: number;
    newSignatures: number;
    updatedSignatures: number;
    resolvedSignatures: number;
    totalStored: number;
}> {
    const store = loadTriageStore(storePath);
    const byId = new Map<string, StoredFailure>(store.failures.map((f) => [f.id, f]));
    const git = getGitContext(repoRoot);

    const passedTests = new Set(
        incoming.filter((r) => r.status === 'passed').map((r) => r.testName)
    );
    const failedItems = incoming.filter((r) => r.status === 'failed' || r.status === 'broken');

    let newSignatures = 0;
    let updatedSignatures = 0;
    let resolvedSignatures = 0;

    for (const failure of byId.values()) {
        const anyTestPassed = failure.affectedTests.some((t) => passedTests.has(t));
        const stillFailing = failedItems.some((f) => failure.affectedTests.includes(f.testName));

        if (anyTestPassed && !stillFailing && failure.status === 'active') {
            failure.status = 'resolved';
            failure.consecutiveFailures = 0;
            failure.isFlaky = true;
            resolvedSignatures++;
        }
    }

    for (const item of failedItems) {
        const locator = extractLocatorFromError(item.errorMessage);
        const pageObjectLocation = extractPageObjectLocation(item.stackTrace);
        const category = classifyFailure(item.errorMessage, locator);
        const normalizedFirstLine = (item.errorMessage || 'Unknown error').split('\n')[0].slice(0, 180);
        const signature = locator ? `LOCATOR::${locator}` : `ERROR::${normalizedFirstLine}`;
        const id = hashSignature(signature);

        const existing = byId.get(id);
        if (existing) {
            if (existing.status === 'resolved') {
                existing.isFlaky = true;
            }
            existing.status = 'active';
            existing.occurrenceCount += 1;
            existing.consecutiveFailures += 1;
            if (pageObjectLocation && !existing.pageObjectLocation) {
                existing.pageObjectLocation = pageObjectLocation;
            }
            if (item.timestampIso > existing.lastSeen) {
                existing.lastSeen = item.timestampIso;
                existing.lastGitCommit = git.commit;
            }
            if (item.timestampIso < existing.firstSeen) {
                existing.firstSeen = item.timestampIso;
                existing.firstGitCommit = git.commit;
                existing.firstGitAuthor = git.author;
            }
            if (!existing.affectedTests.includes(item.testName)) existing.affectedTests.push(item.testName);
            if (!existing.affectedFiles.includes(item.filePath)) existing.affectedFiles.push(item.filePath);
            if (!existing.browsers.includes(item.browser)) existing.browsers.push(item.browser);
            if (!existing.environments.includes(item.environment)) existing.environments.push(item.environment);
            updatedSignatures++;
        } else {
            const module = inferModule(item.filePath);
            const embeddingInput = [
                `Category: ${category} | Module: ${module}`,
                locator ? `Locator: ${locator}` : '',
                pageObjectLocation ? `PageObject: ${pageObjectLocation}` : '',
                `Test: ${item.testName}`,
                `Error: ${item.errorMessage.slice(0, 1000)}`,
            ]
                .filter(Boolean)
                .join('\n');

            const embedding = await embedText(embeddingInput);

            byId.set(id, {
                id,
                signature,
                status: 'active',
                category,
                module,
                extractedLocator: locator,
                pageObjectLocation,
                sampleErrorMessage: item.errorMessage.slice(0, 1000),
                sampleStackTrace: item.stackTrace.slice(0, 1500),
                firstSeen: item.timestampIso,
                lastSeen: item.timestampIso,
                occurrenceCount: 1,
                consecutiveFailures: 1,
                isFlaky: false,
                affectedTests: [item.testName],
                affectedFiles: [item.filePath],
                browsers: [item.browser],
                environments: [item.environment],
                firstGitCommit: git.commit,
                firstGitAuthor: git.author,
                lastGitCommit: git.commit,
                embedding,
            });
            newSignatures++;
        }
    }
    const nextStore: TriageStoreData = {
        updatedAt: new Date().toISOString(),
        failures: Array.from(byId.values()),
    };
    fs.writeFileSync(storePath, JSON.stringify(nextStore, null, 2), 'utf-8');
    return {
        totalResultsRead: incoming.length,
        failedCount: failedItems.length,
        newSignatures,
        updatedSignatures,
        resolvedSignatures,
        totalStored: nextStore.failures.length,
    };
}
export interface TriageMatch {
    score: number;
    daysFailing: number;
    failure: Omit<StoredFailure, 'embedding'>;
}
export async function searchFailures(
    queryText: string,
    minScore = 0.50,
    storePath = DEFAULT_TRIAGE_STORE_PATH
): Promise<TriageMatch[]> {
    const store = loadTriageStore(storePath);
    if (store.failures.length === 0) return [];
    const queryEmbedding = await embedText(queryText);
    const nowMs = Date.now();
    const matches: TriageMatch[] = [];
    for (const item of store.failures) {
        const score = cosineSimilarity(queryEmbedding, item.embedding);
        const locatorBoost =
            item.extractedLocator && queryText.toLowerCase().includes(item.extractedLocator.toLowerCase())
                ? 0.15
                : 0;
        const finalScore = Math.min(1, Number((score + locatorBoost).toFixed(4)));
        if (finalScore >= minScore) {
            const firstMs = Date.parse(item.firstSeen) || nowMs;
            const daysFailing = Math.max(0, Math.round((nowMs - firstMs) / (1000 * 60 * 60 * 24)));
            const { embedding: _ignored, ...rest } = item;
            matches.push({ score: finalScore, daysFailing, failure: rest });
        }
    }
    matches.sort((a, b) => b.score - a.score);
    return matches.slice(0, 10);
}