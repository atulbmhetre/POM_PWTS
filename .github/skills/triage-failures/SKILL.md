---
name: triage-failures
description: Ingest Allure test results into the hybrid failure RAG store (ai-triage) and answer natural-language defect triage questions with root-cause classification and action routing.
disable-model-invocation: true
---

# Allure Failure Triage & Historical Bug Matcher (RAG Workflow)

Use this skill in a fresh chat to ingest recent Allure execution results, query historical failure patterns, and route root causes cleanly.

## Step 1: Discover Project Standards
1. Search `.github/skills/*/SKILL.md` (and `.github/instructions/*.instructions.md` if present) for any Playwright/framework standards skill—never hardcode a specific skill folder name.
2. If found, read and follow its architectural boundaries when inspecting Page Objects or suggesting fixes.

## Step 2: Run Hybrid RAG Retrieval (`ai-triage`)
1. Determine the user's intent:
   - **Post-Run Triage** (user asks to triage recent failures or gives no specific question):
     1. Run `npm run ai:triage:ingest` to archive new `allure-results/` and auto-resolve passing tests.
     2. Run `npm run ai:triage:summary` to retrieve active failure signatures, counts, timelines, and git blame metadata.
   - **Natural-Language Question / Specific Error** (user asks about a locator, error message, module, duration, or blast radius):
     1. Run `npm run ai:triage:query -- "<user question or error>"` (and `npm run ai:triage:summary` if aggregate counts across all failures are needed).
2. Read **only** the Page Object or spec files referenced in `pageObjectLocation` / `affectedFiles` when root-cause context is needed.

## Step 3: Present Triage Report & Route Next Actions
1. Summarize findings clearly using the retrieved metadata (`category`, `daysFailing`, `occurrenceCount`, `affectedTests`, `browsers`, `environments`, `firstGitCommit`, `firstGitAuthor`, `isFlaky`).
2. Route each failure category cleanly:
   - **Selector Drift:** Identify the exact Page Object file/line (`pageObjectLocation`) needing locator inspection via VS Code **Pick Locator** or `pom-healer`—never guess selectors.
   - **Real App Bug (Assertion):** Draft a concise bug summary with expected vs. actual values, commit/author traceability, and affected tests.
   - **Flaky / Timeout or Environment / Network:** Flag intermittent behavior (`isFlaky`, `consecutiveFailures`) and suggest targeted retry/wait hardening rather than `waitForTimeout()`.

## Hard Guardrails
- Never invent or guess selectors or stack-trace facts not present in the retrieved JSON or files.
- Never install packages, create config files, or run `npx playwright test`, `git commit`, or `git push`.