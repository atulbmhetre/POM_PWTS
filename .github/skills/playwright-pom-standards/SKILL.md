---
name: playwright-pom-standards
description: Enforces Playwright TypeScript POM, Component, Fixture, Locator, and Test Data standards for POM_PWTS.
---

# Playwright TypeScript Framework Standards (POM_PWTS)

## 1. Repository Architecture
Maintain strict separation of responsibilities across these directories:

```text
├── auth/         # Authentication setup and saved storageState files
├── components/   # Reusable shared UI modules (HeaderComponent, modals, navbars)
├── data/         # Feature JSON data (checkoutData.json, productData.json) & env data (*.dev.json, *.qa.json)
├── env/          # Environment files (.env.dev, .env.qa)
├── fixtures/     # Custom test.extend<T>() dependency injection fixtures
├── pages/        # Screen-specific Page Object Model classes
├── tests/        # Test specs (*.spec.ts) containing flows and assertions only
└── utils/        # Framework helpers (EnvConfigUtil.ts, TestDataUtil.ts)
```

## 2. POM & Component Encapsulation
- **Private Locators**: Declare all locators as `private readonly` inside `pages/` and `components/`. Never expose raw `Locator` properties to `.spec.ts` files.
- **Business Methods Only in Specs**: Never call `.click()`, `.fill()`, `.type()`, `.check()`, or `page.locator()` inside `tests/*.spec.ts`. Specs must only call business-intent methods (e.g., `await productListPage.addItemToCart('Sauce Labs Backpack')`).
- **Complete User-Intent Actions**: Group form fields and their primary submit/continue click into a single business method (e.g., `submitShippingDetails(...)`), unless testing negative field-level validation.
- **Shared UI in Components**: Place global layout elements (headers, cart badges, navigation menus, shared modals) in `components/` rather than duplicating them inside `pages/`.
- **DRY Parameterized Locators**: Parameterize repeating UI patterns (product cards, cart rows, table items) into a single dynamic locator + method accepting an identifier (`addItemToCart(productName: string)`). Never create per-item locators like `addBackpackButton`.
- **Fixture Injection**: Inject all Page Objects and Components via custom `test.extend<MyFixtures>()` in `fixtures/` rather than instantiating `new SomePage(page)` in specs.

## 3. Locators, Waits & Assertions
- **Locator Priority**: Prefer user-facing locators in order: `getByRole()` -> `getByLabel()` / `getByPlaceholder()` -> `getByText()` -> `getByTestId()` -> `.filter({ hasText })`. Ban XPath (`//...`) and brittle CSS chains (`nth-child`, deep DOM paths).
- **Web-First Assertions**: Always use auto-retrying async assertions (`await expect(locator).toBeVisible()`) instead of static checks (`expect(await locator.isVisible()).toBe(true)`).
- **Zero Hard Sleeps**: Never use `page.waitForTimeout()`. Rely on Playwright auto-waiting, `expect()` assertions, or explicit network/URL waits.
- **No Debug Flags**: Never leave `test.only` or unexplained `test.skip` in committed code.
- **Soft Assertions**: Use `expect.soft()` when validating multiple independent UI fields in a single test.

## 4. Test Data, Environment & TypeScript Safety
- **No Hardcoded Inputs or Secrets**: Never hardcode credentials, URLs, or test payloads in `tests/*.spec.ts`.
- **Single-Source Domain Data**: Store general test inputs in feature-named JSON files (`data/checkoutData.json`, `data/productData.json`) loaded via `TestDataUtil`. Reserve `*.dev.json` / `*.qa.json` and `env/.env.*` (loaded via `EnvConfigUtil`) strictly for environment-specific URLs and credentials.
- **Auth Reuse**: Reuse authenticated state via `auth/` and `storageState` rather than logging in through the UI before every test (unless testing login itself).
- **Strict TypeScript**: Keep `"strict": true` in `tsconfig.json`, avoid `any`, and verify types with `npx tsc --noEmit`.