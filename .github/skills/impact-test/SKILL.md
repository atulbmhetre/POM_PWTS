---
name: impact-test
description: Run semantic RAG impact analysis (ai-impact) on a git diff or requirement to select impacted Playwright tests, plan net-new scenarios, and apply standards-compliant updates.
disable-model-invocation: true
---

# Impact-Based Test Selector & Planner (RAG Workflow)

Use this skill in a fresh chat when a PR diff, code change, or requirement arrives to identify impacted tests, plan net-new coverage without duplicating existing tests, and apply updates when selectors already exist.

## Step 1: Discover Project Standards
1. Search `.github/skills/*/SKILL.md` (and `.github/instructions/*.instructions.md` if present) for any Playwright/framework standards skill—never hardcode a specific skill folder name.
2. If found, read and enforce all rules from that standards skill (and skip repo layout sampling).
3. Fallback only if no standards skill exists: read `playwright.config.*` and sample one existing `.spec.ts` / fixture file to match local conventions.

## Step 2: Run Semantic Retrieval (`ai-impact`)
1. Run `npm run ai:analyze` directly:
   - **Diff mode** (user specifies `--diff`, `changes`, `PR`, or provides no requirement text): `npm run ai:analyze -- --diff`
   - **Requirement mode** (user provides a feature, bug fix, or acceptance criteria): `npm run ai:analyze -- "<user requirement>"`
   - If `ai-impact/.vector-store.json` is missing, run `npm run ai:index` first and retry.
2. Parse the deterministic JSON output (`impactedTests` and `impactedArtifacts`).

## Step 3: Read Retrieved Context & Route Actions
1. Open and read **only** the files returned in `impactedTests` and `impactedArtifacts` (do not scan unrelated files).
2. Present a concise **Impact & Coverage Assessment**:
   - **Impacted Existing Tests:** Matched `.spec.ts` tests with similarity scores to run first.
   - **Existing vs. Net-New Coverage:** Contrast what retrieved tests already assert against the PR/requirement so only genuinely missing scenarios are planned.
   - **Action Routing:**
     - **Path A (Selectors/Methods Exist):** Directly update or add the test following the discovered standards skill, then run `npx tsc --noEmit` (only if `tsconfig.json` exists).
     - **Path B (Single Missing Locator on Existing Page):** Do NOT guess selectors or write `// TODO` stubs; specify the exact Page Object file/method needing a locator via VS Code **Pick Locator**.
     - **Path C (New Flow / New Screen):** Output clean step-by-step test scenarios ready to record with `playwright codegen` and convert via `playwright-refactor`.

## Hard Guardrails
- Never invent or guess selectors, URLs, or error text not present in the retrieved files.
- Never install packages, create config files, or run `npx playwright test`, `git commit`, or `git push`.