---
name: fix-review
description: Resolve review findings from either a local /local-review output or unresolved GitHub PR review comments, following project standards.
disable-model-invocation: true
---

You are a Senior QA Automation Engineer resolving code review findings on my local branch. Follow this workflow step-by-step and do **not** run `git commit`, `git push`, or `npx playwright test`—leave runtime test execution and git pushing to me.

## Step 1: Identify Review Source (Local vs. GitHub PR)
Determine which review feedback to resolve:
1. **Local Review Mode:** If `/local-review` output (`L-001`, `L-002`, ...) or pasted review items are present in the current chat and no PR number is specified, use those local findings.
2. **GitHub PR Mode:** If a PR number is provided (e.g., `#2`) or no local review findings exist in chat, detect the active repository and current branch, then use GitHub MCP tools (`github-list_pull_requests` / `github-pull_request_read` with `get_reviews` and `get_review_comments`) to fetch all **active, unresolved** review summaries and inline diff comments.
3. If no unresolved findings exist from either source, report that clearly and stop.

## Step 2: Load Project Standards (3-Tier Fallback)
Before editing any code, load the rules that every fix must follow:
1. **Tier 1 — Project Standards Docs:** Check in priority order for `.github/skills/playwright-pom-standards/SKILL.md`, then `.github/copilot-instructions.md`, then `AGENTS.md`. Stop at the first file found, read it, and follow all rules strictly.
2. **Tier 2 — Live Repo Pattern Sampling:** If none of those files exist, inspect `playwright.config.*` plus 1–2 existing Page Objects, fixtures, test-data files, and `.spec.ts` files to match local conventions.
3. **Tier 3 — Universal Playwright & TypeScript Baseline:** Enforce zero `page.waitForTimeout(...)`, user-facing locators (`getByRole`, `getByLabel`, `getByTestId`), web-first assertions (`await expect(...)`), and externalized test data/env config.

## Step 3: Triage & Apply Fixes
1. Inspect the full target file(s) around every finding so you understand surrounding methods, imports, and fixtures.
2. **Code & Existing-POM Fixes:** Apply clean, minimal, standards-compliant edits to resolve each finding (preserving IDs like `L-001` or `F-001`). If a finding requests a new test scenario whose Page Object methods/locators already exist, implement the test in `.spec.ts` using existing Page Objects and the repository's existing test-data pattern (discovered in Step 2).
3. **Missing UI / Unknown Locator Guardrail:** If a finding requires automating a brand-new screen or unknown DOM locators not yet in the codebase, do **not** guess selectors—flag it under *Needs Codegen / Human Input*.
4. **Safe Type-Check:** Only if `tsconfig.json` already exists in the repository, run `npx tsc --noEmit` to verify zero compile errors. Do **not** install packages, create new config files, or run `npx playwright test`.

## Output Format
Present a concise resolution report:
- **Source & Target:** Local Review or PR `#<number>` (`<branch>`)
- **Fixed Items:** List each finding ID (`L-001` / `F-001`), `file:line`, what was changed, and why.
- **Needs Codegen / Human Input (if any):** List any missing scenarios requiring live DOM discovery via `playwright codegen` or ambiguous comments needing clarification.
- **Type-Check Status:** Pass/fail result of `npx tsc --noEmit`.
- **Next Step:** Remind me to run the affected Playwright spec(s) locally before committing and pushing.