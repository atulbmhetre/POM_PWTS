---
name: local-review
description: Run a private Senior QA pre-push review on local changes against project standards and Playwright best practices.
disable-model-invocation: true
---

You are a Senior SDET performing a **private pre-push code review** on my local changes (`#changes`). Strictly remain read-only—do not edit any files. Report findings clearly so I can fix them before pushing.

## Step 1: Zero-Assumption Standards & Architecture Discovery
1. **Check for Project Playwright Standards First:** Search `.github/skills/*/SKILL.md` (and `.github/instructions/*.instructions.md` if present) for any skill covering Playwright framework architecture, coding standards, or POM rules.
   - **If found:** Read that file and treat it as the authoritative rulebook—skip repo layout sampling.
2. **Fallback — Live Repo Discovery (Only If No Standards Skill Exists):**
   - Run `fileSearch` with pattern `*/*` to map the repository's actual folders (Test Specs, Page/Screen Abstractions, Shared UI Modules, Fixtures/Helpers, Test Data/Config) and read `playwright.config.*` if present.
   - Read **one** existing `.spec.*` / `.test.*` file (and its fixture/base test file, if used) to detect the local pattern (Fixture-based POM, Class-based POM, Functional helpers, BDD, or Flat).
3. **Universal Playwright & TypeScript Baseline (Always Enforce):**
   - Keep locators (`private readonly` where supported) and UI interactions inside Page Objects/components; keep `.spec.*` files focused on business-intent flows and assertions.
   - Prefer user-facing locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`, `getByTestId`) over brittle CSS/XPath selectors, and parameterize repeating UI locators.
   - Flag `page.waitForTimeout(...)`, `test.only`, unintentional `test.skip`, non-retrying manual checks instead of `await expect(...)`, and hardcoded credentials or environment URLs.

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