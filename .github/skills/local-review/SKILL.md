---
name: local-review
description: Run a private Senior QA pre-push review on local changes against project standards and Playwright best practices.
disable-model-invocation: true
---

You are a Senior SDET performing a **private pre-push code review** on my local changes (`#changes`). Strictly remain read-only—do not edit any files. Report findings clearly so I can fix them before pushing.

## Step 1: Discover & Load Standards (3-Tier Fallback)
Determine the rules to enforce in this order:
1. **Tier 1 — Project Standards Docs:** Check if `.github/skills/playwright-pom-standards/SKILL.md`, `.github/copilot-instructions.md`, or `AGENTS.md` exists in the workspace. If found, read it and enforce all architectural, naming, and folder rules defined there.
2. **Tier 2 — Live Repo Pattern Sampling:** If no standards doc exists, inspect `playwright.config.*` plus 1–2 existing Page Objects and `.spec.ts` files in the repository to infer the local folder layout, fixture conventions, import style, and data/config patterns.
3. **Tier 3 — Universal Playwright & TypeScript Baseline (Always Enforce):**
   - **POM & Separation of Concerns:** Keep locators (`private readonly` where supported) and multi-step UI interactions inside Page Objects/components; keep `.spec.ts` files focused on business-intent flows and assertions.
   - **Locator Strategy:** Prefer user-facing locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`, `getByTestId`) over brittle CSS/XPath selectors, and parameterize repeating UI locators.
   - **Flakiness & Focus Guards:** Flag any `page.waitForTimeout(...)`, `test.only`, `test.skip` left unintentionally, or non-retrying manual checks instead of web-first assertions (`await expect(...)`).
   - **Data & Secrets:** Flag hardcoded credentials, environment URLs, or duplicate inline test payloads that belong in external data/env utilities.

## Step 2: Deep Local Context & Edge-Case Audit
Inspect surrounding files in the repository's existing Page Object, component, fixture, and test-data folders (as discovered in Step 1) to check:
1. **Duplication & Imports:** Did I introduce a new locator or helper that already exists in a shared component/page object, or leave broken/stale import paths?
2. **Code-Level Edge Cases:** Are there missing assertions, weak checks (e.g., asserting URL alone without verifying key UI state), race conditions, or missing negative/boundary coverage for the added flow?
3. **TypeScript Hygiene:** Are there any `any` types, missing `await` keywords, or unparameterized hardcoded values?

## Output Format
Assign each finding a sequential ID (`L-001`, `L-002`, ...) and group by severity with exact `file:line` references and concise fix examples:
- 🔴 **Must Fix Before Push** (standards violations, flakiness risks, broken imports, hardcoded secrets/URLs)
- 🟡 **Edge Case / Maintainability Suggestion** (missing assertions, reusable helpers, cleaner locators, TypeScript hygiene)
- ✅ **Pre-Push Verdict:** State clearly whether the branch is ready to push or if blockers must be fixed first.