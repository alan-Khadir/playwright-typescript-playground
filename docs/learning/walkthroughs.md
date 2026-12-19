# Walkthroughs

Line-by-line explanations of real files in this repo. Each walkthrough copies the code and explains it underneath, so you can read it here without switching to the file.

- Labels: **[JS]** JavaScript, **[TS]** TypeScript only (types, removed before the code runs), **[PW]** Playwright, **[OURS]** a name we chose.
- Concepts used here are explained in full in [concepts.md](concepts.md). This file shows them in our code.
- Each walkthrough says which week it matches. When a file changes a lot, its walkthrough is updated in the same commit.

Contents:

- [SignInPage](#signinpage) (`tests/pages/SignInPage.ts`)
- [Sign-in spec](#sign-in-spec) (`tests/specs/sign-in/sign-in.spec.ts`)
- [Fixtures](#fixtures) (`tests/fixtures/index.ts`)
- [NavBar and the dark mode test](#navbar-and-the-dark-mode-test) (`tests/components/NavBar.ts`, `tests/pages/HomePage.ts`, `tests/specs/home/home.spec.ts`) (Week 2 Day 1)
- [Auth setup and the dashboard tests](#auth-setup-and-the-dashboard-tests) (`tests/auth.setup.ts`, `playwright.config.ts`, `tests/pages/DashboardPage.ts`, `tests/specs/dashboard/dashboard.spec.ts`) (Week 2 Day 2)
- [Dashboard search and TopicLayout](#dashboard-search-and-topiclayout-week-2-day-3) (`tests/pages/DashboardPage.ts`, `tests/components/TopicLayout.ts`, `tests/fixtures/index.ts`, `tests/specs/dashboard/dashboard.spec.ts`) (Week 2 Day 3)
- [Tags and BASE_URL](#tags-and-base_url-week-2-day-3-part-2) (`playwright.config.ts`, `.env.example`, the three specs) (Week 2 Day 3, part 2)
- [CreateAccountPage](#createaccountpage) (`tests/pages/CreateAccountPage.ts`) (Week 3 Day 1)
- [Toast](#toast) (`tests/components/Toast.ts`) (Week 3 Day 1)
- [Create account spec](#create-account-spec) (`tests/specs/create-account/create-account.spec.ts`) (Week 3 Day 1)
- [CryptographyAndCodesPage](#cryptographyandcodespage) (`tests/pages/topics/CryptographyAndCodesPage.ts`) (Week 3 Day 3)
- [TimeAndCalendarsPage](#timeandcalendarspage) (`tests/pages/topics/TimeAndCalendarsPage.ts`) (Week 3 Day 4)
- [SpaceExplorationPage](#spaceexplorationpage) (`tests/pages/topics/SpaceExplorationPage.ts`, `tests/specs/topics/space-exploration.spec.ts`) (Week 4 Day 1)
- [HumanBodyWondersPage](#humanbodywonderspage) (`tests/pages/topics/HumanBodyWondersPage.ts`, `tests/specs/topics/human-body-wonders.spec.ts`) (Week 4 Day 2)
- [OpticalIllusionsPage](#opticalillusionspage) (`tests/pages/topics/OpticalIllusionsPage.ts`, `tests/specs/topics/optical-illusions.spec.ts`) (Week 4 Day 3)
- [TaskBoardPage](#taskboardpage) (`tests/pages/TaskBoardPage.ts`, `tests/specs/task-board/task-board.spec.ts`) (Week 4 Day 4)
- [AncientCivilizationsPage](#ancientcivilizationspage) (`tests/pages/topics/AncientCivilizationsPage.ts`, `tests/specs/topics/ancient-civilizations.spec.ts`) (Week 5 Day 1)

---

## SignInPage

**File:** `tests/pages/SignInPage.ts` (as of Week 2 Day 1)

**What it does:** everything a test needs to use the Sign In screen (`/html/signin.html`): how to find its elements, and the actions a user takes there (open the page, sign in).

**Why it exists:** tests read like user steps (`await signInPage.signIn('user@test.com', 'Password123')`), and when the screen changes, one line here changes instead of every test. Example: if the button is renamed from "Sign In" to "Log in", only the `signInButton` line changes; every test that calls `signIn()` keeps working.

**Rule:** page objects DO things; they never check things. No `expect` here. Docs: [Page object models](https://playwright.dev/docs/pom).

### Imports

```ts
import type { Locator, Page } from '@playwright/test';
```

- `import ... from '@playwright/test'` [JS]: bring names in from the Playwright package.
- `type` [TS]: these names are only used as **type labels** (after a colon), never run. The line is deleted before the test runs.
- `Page` [PW]: the type of a browser tab. `Locator` [PW]: the type of "a way to find an element".
- Why `import type` and not `import`: in this file `Page` and `Locator` only appear after a colon (`readonly emailInput: Locator`, `page: Page`). Compare the spec, which RUNS `test(...)` and `expect(...)`, so it uses a normal `import`. See [concepts: import and import type](concepts.md#import-export-and-import-type).

### The class and its properties

```ts
export class SignInPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly errorMessage: Locator;
  readonly heading: Locator;
```

- `export` [JS]: other files may use this class. Without it, the fixtures file's `import { SignInPage } from '../pages/SignInPage'` fails: `Module ... has no exported member 'SignInPage'`.
- `class SignInPage` [JS]: a blueprint. The `signInPage` fixture builds one object from it for each test that asks for it (`new SignInPage(page)`), so two tests never share anything.
- Five **properties** [JS], each holding a Locator:
  - `readonly` [TS]: set once in the constructor, then never replaced. `signInPage.emailInput = page.getByLabel('Name')` in a spec makes `npm run typecheck` report: `Cannot assign to 'emailInput' because it is a read-only property.`
  - No `private`, so a spec can read them: `await expect(signInPage.errorMessage).toBeVisible()`.
  - `: Locator` [TS]: this property must hold a Locator. `this.emailInput = 'hello'` makes `npm run typecheck` report: `Type 'string' is not assignable to type 'Locator'.`
- Why `errorMessage` is a **property, not a method that returns the text**: a spec can then use a web-first assertion that retries. Full comparison of the 4 options: [concepts: how a spec checks what a page object finds](concepts.md#how-a-spec-checks-something-that-a-page-object-finds-4-options-week-1-day-4).

  ```ts
  // ✘ Wrong: reads the text once. If the error isn't shown yet, it reads '' and fails. No retry = flaky.
  expect(await signInPage.getErrorText()).toBe('Invalid email or password.');
  // ✔ Right: expect gets the Locator, so toBeVisible() re-checks for up to 5 seconds.
  await expect(signInPage.errorMessage).toBeVisible();
  ```

### The constructor

```ts
  constructor(private readonly page: Page) {
```

- `constructor` [JS]: setup code that runs once, when `new SignInPage(page)` runs (in the `signInPage` fixture, before the test).
- `private readonly page: Page` is a **parameter property** [TS], a shortcut for four things:
  1. take one input, a browser tab, typed `Page`;
  2. store it as `this.page`, so methods can use it later;
  3. `private`: only code inside this class can use it. In a spec, `signInPage.page.goto('/')` makes `npm run typecheck` report: `Property 'page' is private and only accessible within class 'SignInPage'.` Specs use our methods instead;
  4. `readonly`: it can't be replaced with another tab.
- Why store it at all: `goto()` uses `this.page` after the constructor has finished. A page object whose methods never use `this.page` takes `constructor(page: Page)` instead (see `DashboardPage`).

```ts
this.emailInput = page.getByLabel('Email');
```

- Saves HOW to find the element. Nothing is searched yet: Playwright looks when `fill()` or `click()` runs.
- `getByLabel('Email')` [PW]: the input field whose label says "Email". The HTML links them: `<label for="email">Email</label>` + `<input id="email">` (`for` matches `id`). It returns the **field**, not the label.

```ts
this.passwordInput = page.getByLabel('Password');
```

- Same for Password. `getByRole('textbox', { name: 'Password' })` would also work (Playwright treats a password input as a textbox, although the W3C table says "no role"), but `getByLabel` is the recommended locator for form fields and matches the Email line. See [concepts: ARIA and roles](concepts.md#aria-roles-and-the-accessibility-tree-week-1-day-3).

```ts
this.signInButton = page.getByRole('button', { name: 'Sign In' });
```

- `getByRole` [PW]: the element a screen reader announces as a "button" called "Sign In".
- ✘ `getByText('Sign In')` would also match the `<h1>Sign In</h1>` heading: 2 matches = strict mode error. ✔ `getByRole` matches only the button, and checks it really is one.

```ts
this.errorMessage = page
  .getByRole('main')
  .getByText('Invalid email or password.');
```

- The error is a `<div>` with no role (generic; `aria-live="polite"` adds no role) and it isn't a form field, so `getByRole` and `getByLabel` can't find it. Next in the priority list: `getByText`, for plain text. [Locate by text](https://playwright.dev/docs/locators#locate-by-text)
- **Strict mode:** the app shows this text twice: under the form AND in a toast (role alert) in the corner.
  - ✘ `page.getByText('Invalid email or password.')` → `Error: strict mode violation: ... resolved to 2 elements`.
  - ✘ `.first()` passes, but picks whichever comes first today; if the page changes it silently checks the toast.
  - ✔ Scope it: `page.getByRole('main')` is the `<main>` area. Calling `.getByText()` on it searches only inside `main`. The toast is outside `main`, so there is exactly 1 match. [Strictness](https://playwright.dev/docs/locators#strictness), [Matching inside a locator](https://playwright.dev/docs/locators#matching-inside-a-locator)
- This is **chaining**: one locator inside another.

```ts
    this.heading = page.getByRole('heading', { name: 'Sign In' });
  }
```

- The page heading, used by specs to prove the user really sees the sign-in screen.

### goto()

```ts
  async goto(): Promise<void> {
    await this.page.goto('/html/signin.html');
  }
```

- A **method** [JS]: a named set of steps that belongs to the class. A test runs it with a dot: `await signInPage.goto()`.
- `async` [JS]: allows `await` inside, and makes the method return a Promise, so the caller must `await` it too.
- `Promise<void>` [TS]: returns a Promise that, when finished, carries no value. It does NOT mean "returns nothing": it returns a Promise, which must be awaited.
- `this.page.goto(...)` [PW]: opens the page in the stored tab. `'/html/signin.html'` is joined to `baseURL` from `playwright.config.ts`, so the browser opens `http://localhost:3000/html/signin.html`.
- What `await` waits for: the browser's `load` event (HTML, scripts and images loaded), Playwright's default. It does not check that every element is ready; `fill()`/`click()` auto-waiting and the spec's `expect` cover that. [page.goto](https://playwright.dev/docs/api/class-page#page-goto)
- ✘ Without `await`, the next step (`fill`) races the page load = flaky. ESLint's `@typescript-eslint/no-floating-promises` reports it.

### signIn()

```ts
  async signIn(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}
```

- `(email: string, password: string)` [TS]: two inputs, both text. `signIn(123, 'Password123')` makes `npm run typecheck` report: `Argument of type 'number' is not assignable to parameter of type 'string'.`
- The values come from the test, not from here, so the wrong-password test reuses this method: `signIn('user@test.com', 'wrongpassword')`.
- `fill()` [PW]: waits until the field is visible and editable, clears it, then types the text.
- `click()` [PW]: waits until the button is visible, stable, enabled and not covered, then clicks. [Auto-waiting](https://playwright.dev/docs/actionability)
- Each line is awaited: finish this step before the next starts.

---

## Sign-in spec

**File:** `tests/specs/sign-in/sign-in.spec.ts` (as of Week 2 Day 1)

**What it does:** two tests for the Sign In screen: a valid user reaches the dashboard, and a wrong password shows the error.

**Rule:** the spec says WHAT is tested and holds every `expect`. Page objects only do things. Docs: [Writing tests](https://playwright.dev/docs/writing-tests), [Assertions](https://playwright.dev/docs/test-assertions).

### Import

```ts
import { test, expect } from '../../fixtures';
```

- `test` and `expect` come from OUR fixtures file, not straight from `@playwright/test`:
  - `test` [OURS, built on PW]: Playwright's `test` plus our page objects, so a test can ask for `{ signInPage }`.
  - `expect` [PW]: Playwright's check, passed through unchanged.
- Both are **functions** we run, so a normal `import` (not `import type`).
- The path: `..` = up one folder. `tests/specs/sign-in/` → `tests/specs/` → `tests/` → `fixtures/`. A folder path finds the folder's `index.ts` by itself.

### The group

```ts
test.describe('Sign in', () => {
```

- `test.describe` [PW]: groups related tests. The report shows `Sign in › valid user reaches the dashboard`.
- `() => { ... }` [JS]: an **arrow function**, a function with no name written inline. `()` = no inputs; `{ ... }` = the steps (here, the tests in the group). Playwright runs it to find the tests inside.

### Test 1: valid user reaches the dashboard

```ts
  test('valid user reaches the dashboard', async ({
    page,
    signInPage,
    dashboardPage,
  }) => {
```

- `test('name', async ({ ... }) => { ... })` [PW]: one test, a name plus the steps. The name states the expected result, so a failure reads like a bug report.
- `async` [JS]: the steps use `await`.
- `({ page, signInPage, dashboardPage })` [JS destructuring]: Playwright passes one object holding every **fixture**; the braces pick the ones this test uses, **by name**:
  - `page` [PW]: a brand-new tab in a brand-new browser context (no cookies or localStorage from other tests).
  - `signInPage`, `dashboardPage` [OURS]: page objects built by `tests/fixtures/index.ts` with this test's tab.
  - All three share ONE tab: Playwright builds `page` once per test and every fixture that asks for it gets the same one.
- List exactly the names the steps use. This test needs `page` for `expect(page)`; test 2 doesn't, so it doesn't list it.

```ts
await signInPage.goto();
await signInPage.signIn('user@test.com', 'Password123');
```

- The user's steps, in order. Each returns a Promise, so each is awaited.

```ts
await expect(page).toHaveURL('/html/dashboard.html');
```

- CHECK 1: the tab moved to the dashboard. `expect(page)` checks the whole tab; `toHaveURL` [PW] checks its address.
- The path is joined to `baseURL`: the full URL must be exactly `http://localhost:3000/html/dashboard.html`.
- It re-checks for up to 5 seconds (the redirect takes a moment). No manual waits.
- ✘ `expect(page.url()).toBe('...')` reads the address once (a plain string): no retry. ✔ Give `expect` the tab. More: [architecture: Checking the URL](../architecture.md#checking-the-url).

```ts
    await expect(dashboardPage.heading).toBeVisible();
  });
```

- CHECK 2: the user can actually SEE the dashboard. A right address with a blank page would pass check 1.
- `toBeVisible()` [PW] re-checks for up to 5 seconds until the element is on screen.
- The heading reads "🧪 Choose a Topic". `name` matches part of the text by default, so `'Choose a Topic'` finds it without the emoji.

### Test 2: wrong password shows the error

```ts
  test('wrong password shows the error', async ({ signInPage }) => {
    await signInPage.goto();
    await signInPage.signIn('user@test.com', 'wrongpassword');

    await expect(signInPage.errorMessage).toBeVisible();
  });
});
```

- Only `signInPage` is listed: the body never uses `page` directly. The tab still exists, because the `signInPage` fixture asks for `page`.
- `signIn()` is reused with a wrong password.
- `await` itself never retries; it only waits for one Promise. The retrying comes from `toBeVisible()`, because `expect` was given a **Locator** it can search for again and again. See [concepts: what actually retries](concepts.md#what-actually-retries-await-vs-web-first-assertions-week-1-day-4).

---

## Fixtures

**File:** `tests/fixtures/index.ts` (as of Week 2 Day 1)

**What it does:** hands each test its page objects by name, so specs never write `new`.

```ts
// ✘ Before (Week 1): in every test
const homePage = new HomePage(page);
// ✔ Now
test('...', async ({ homePage }) => { ... });
```

**Why it exists:** setup lives in one file; a spec names what it needs; Playwright builds only the fixtures a test asks for. A **fixture** is a Playwright idea (not a keyword): something Playwright builds before a test and hands to it by name. `page` is Playwright's own; the five here are ours. Docs: [Fixtures](https://playwright.dev/docs/test-fixtures). Full concept: [concepts: Fixtures](concepts.md#fixtures-week-2-day-1).

### Imports

```ts
import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { SignInPage } from '../pages/SignInPage';
import { TaskBoardPage } from '../pages/TaskBoardPage';
import { CreateAccountPage } from '../pages/CreateAccountPage';
import { DashboardPage } from '../pages/DashboardPage';
```

- `test as base` [JS `as`, PW `test`]: Playwright's `test`, renamed `base`, because this file exports its own `test` and one file can't have two things called `test`.
- Page objects use a normal `import` (not `import type`): this file RUNS `new HomePage(...)`.

### The Fixtures type

```ts
type Fixtures = {
  homePage: HomePage;
  signInPage: SignInPage;
  taskBoardPage: TaskBoardPage;
  createAccountPage: CreateAccountPage;
  dashboardPage: DashboardPage;
};
```

- `type` [TS]: gives a name to a shape (a **type alias**). It never runs.
- `Fixtures` [OURS]: any name works; it's only used in this file.
- `homePage`, `signInPage`... [OURS]: the words specs write in `async ({ homePage }) =>`. Renaming one means changing every spec that uses it.
- `: HomePage` [TS]: this fixture holds a `HomePage` object (a class name used as a type).
- It lets `npm run typecheck` catch mistakes:

  ```ts
  // ✘ Wrong: the homePage fixture hands over a SignInPage.
  homePage: async ({ page }, use) => { await use(new SignInPage(page)); },
  // ✔ Right
  homePage: async ({ page }, use) => { await use(new HomePage(page)); },
  ```

### extend

```ts
export const test = base.extend<Fixtures>({
```

- `export const test` [JS]: our new `test`, same name on purpose, so specs write `test(...)` as usual.
- `base.extend(...)` [PW]: a new `test` with everything the old one had (`page`, `context`...) plus our fixtures.
- `<Fixtures>` [TS]: **generics**: hands our type in, so TypeScript knows `homePage` in a test is a `HomePage`.

### One fixture

```ts
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
```

- The property name `homePage:` is what tests ask for.
- Its value is a nameless arrow function that WE write and PLAYWRIGHT calls, before any test that asks for `homePage`. Its inputs, filled by Playwright **by position**:
  1. `{ page }`: from Playwright's object of all fixtures, pick `page`. Picked BY NAME, so it must be spelled `page` (✘ `({ tab }, use)`). Same tab as the test's `page`.
  2. `use`: a function Playwright hands in. The NAME `use` is ours (the docs' convention); `giveToTest` would work the same.
  3. (A third slot, `testInfo`, exists but we don't need it.)
- `new HomePage(page)` creates the object; `use(...)` hands it to the test. Same as `const homePage = new HomePage(page); await use(homePage);`.
- `use(...)` only finishes when the test has finished. Lines after it would be cleanup (none needed here).
- Timeline: tab created → fixture function runs → `new HomePage(page)` → `use()` → test runs → test ends, `use` finishes, cleanup lines → tab closed.
- The fixture only BUILDS the object. Steps like `goto()` stay in the test, because not every test starts on the same page.

The other four fixtures follow the same pattern.

### Re-export expect

```ts
export { expect } from '@playwright/test';
```

- [JS] **re-export**: import and export again in one line, so specs get `test` AND `expect` from `'../../fixtures'`.

---

## NavBar and the dark mode test

Week 2 Day 1. Concepts: [Components and composition](concepts.md#components-and-composition-week-2-day-1), [Checking a class, and the one CSS locator](concepts.md#checking-a-class-and-the-one-css-locator-week-2-day-1).

### NavBar: the class and its constructor

```ts
export class NavBar {
  private readonly mainNavigation: Locator;
  readonly loginLink: Locator;
  // ...signUpLink, taskBoardLink
  readonly darkModeButton: Locator;

  constructor(page: Page) {
    this.mainNavigation = page.getByRole('navigation', { name: 'Main navigation' });
    this.loginLink = this.mainNavigation.getByRole('link', { name: 'Login' });
    // ...
    this.darkModeButton = this.mainNavigation.getByRole('button', { name: 'Toggle dark mode' });
  }
```

- `NavBar` [OURS]: a **component**, not a page object: a part that sits inside many screens. No `Page` in the name, because you can't `goto()` it. Lives in `tests/components/`.
- `constructor(page: Page)` [JS/TS]: `page` is a plain input, NOT stored (no `private readonly`), because no NavBar method uses `this.page`; it's only needed here to build the locators.
- `private readonly mainNavigation` [TS]: specs never use the nav itself, only the links and button inside it.
- `this.mainNavigation.getByRole(...)` [PW]: **chaining**: search only inside the Main navigation, so another "Login" link elsewhere can't cause a strict mode error.
- `getByRole('button', { name: 'Toggle dark mode' })` [PW]: role `button`; the name comes from `aria-label="Toggle dark mode"` (the 🌙 inside is ignored when aria-label is set). Found in Chrome: Inspect → Accessibility → Computed properties.

### NavBar: the actions

```ts
  async openSignIn(): Promise<void> {
    await this.loginLink.click();
  }
  // ...openCreateAccount(), openTaskBoard()
  async toggleDarkMode(): Promise<void> {
    await this.darkModeButton.click();
  }
```

- Same pattern as before: one method per user action, named for the user's goal (`toggleDarkMode`, not `clickDarkModeButton`). camelCase: small first letter.

### HomePage: composition

```ts
export class HomePage {
  readonly navBar: NavBar;
  readonly htmlElement: Locator;

  constructor(private readonly page: Page) {
    this.navBar = new NavBar(page);
    this.htmlElement = page.locator('html');
  }
```

- `readonly navBar: NavBar` [TS]: HomePage HAS a NavBar (**composition**), instead of inheriting from a base class.
- `this.navBar = new NavBar(page)` [JS]: HomePage builds its own NavBar with the same tab. It is NOT passed in as a second constructor input, so the fixture stays `new HomePage(page)`.
  - ✘ `constructor(private readonly page: Page, navBar: NavBar)` → fixture must become `new HomePage(page, new NavBar(page))`
  - ✔ `constructor(private readonly page: Page) { this.navBar = new NavBar(page); }`
- `page.locator('html')` [PW]: the page's root element by a CSS selector (tag name). Our one CSS locator: `<html>` has no role, label or text, so no `getBy...` can find it.
- `private readonly page` is still stored, because `goto()` uses `this.page`.

### The dark mode test

```ts
test.describe('Dark mode', () => {
  test('Toggle dark mode button switches the page to dark mode', async ({
    homePage,
  }) => {
    await homePage.goto();

    await expect(homePage.htmlElement).not.toHaveClass('dark-mode');

    await homePage.navBar.toggleDarkMode();

    await expect(homePage.htmlElement).toHaveClass('dark-mode');
  });
});
```

- Its own `test.describe('Dark mode')` group in `home.spec.ts`: it starts on home but isn't navigation.
- `async ({ homePage })`: only `homePage`, because no line uses `page` directly.
- `.not.toHaveClass('dark-mode')` [PW]: start state. Proves the click is what adds the class: if the page started dark (leftover localStorage) and the button did nothing, the last check alone would still pass.
- `homePage.navBar.toggleDarkMode()`: spec → page object → component → Playwright (three hops at most).
- `.toHaveClass('dark-mode')` [PW]: web-first, retries up to 5 s. A string must match the WHOLE class attribute; `<html>` only gets `dark-mode`, so that's fine. If the app ever adds more classes, use `toContainClass('dark-mode')`.

## Auth setup and the dashboard tests

Week 2 Day 2. Concept: [Auth and storage state](concepts.md#auth-and-storage-state-week-2-day-2).

### auth.setup.ts

```ts
import path from 'path';
import { test as setup, expect } from './fixtures';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup(
  'sign in as user@test.com',
  async ({ page, signInPage, dashboardPage }) => {
    await signInPage.goto();
    await signInPage.signIn('user@test.com', 'Password123');

    await expect(page).toHaveURL('/html/dashboard.html');
    await expect(dashboardPage.heading).toBeVisible();

    await page.context().storageState({ path: authFile });
  },
);
```

- `import path from 'path'` [Node]: Node's built-in module for building file paths that work on Windows and Linux.
- `import { test as setup, expect } from './fixtures'` [JS + OURS]: our `test` = Playwright's `test` extended with our page-object fixtures (`base.extend` in `fixtures/index.ts`), so it has everything Playwright's has plus ours. Renamed to `setup` with `as`, so the file reads as setup and the report shows it as such. `./` = same folder (`tests/`), unlike specs (`../../fixtures`).
- `path.join(__dirname, '../playwright/.auth/user.json')` [Node]: `__dirname` = the folder this file is in (`tests/`); `..` = up one = repo root. Result: `<repo>/playwright/.auth/user.json`. Setup WRITES this path; the config's `storageState` READS its own copy of the path. Both must name the same file: if they differ, every chromium test fails with an error reading the storage state file (ENOENT).
- `setup('sign in as user@test.com', async ({ page, signInPage, dashboardPage }) => { ... })`: one setup step. It lists `page` because the last line uses it, and two page objects from fixtures.
- `signInPage.goto()` / `signIn(...)` [OURS]: the same page-object methods the sign-in spec uses; no new code.
- The two `expect` lines [PW]: wait until sign-in has really finished (URL changed, heading shown) before saving. Without them, the file could be saved signed out.
- `page.context().storageState({ path: authFile })` [PW]: `page.context()` = the browser context this tab belongs to; `storageState({ path })` writes its cookies and localStorage to the file, creating folders if needed.

### playwright.config.ts: the two projects

```ts
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
      },
      dependencies: ['setup'],
    },
```

- `name: 'setup'` [PW]: the project's name; `dependencies` refers to it.
- `testMatch: /.*\.setup\.ts/` [JS regex + PW]: this project runs only files whose names end in `.setup.ts` (`\.` = a real dot). `chromium` has no `testMatch`, so it uses the default (`.spec.ts` / `.test.ts`), which is why setup doesn't run twice.
- `...devices['Desktop Chrome']` [JS spread + PW]: copies Chrome's viewport and user agent into `use`. Unchanged.
- `storageState: 'playwright/.auth/user.json'` [PW]: every new context in this project starts with the cookies and localStorage from this file (path from the repo root).
- `dependencies: ['setup']` [PW]: run `setup` first; if it fails, chromium's tests don't run. Also why `--project=chromium` still runs setup.
- When Firefox and WebKit come back (Week 9), each needs the same `storageState` and `dependencies` lines.

### DashboardPage

The Week 2 Day 2 version. Week 2 Day 3 added search, clear, `openTopic` and `topicTitles`: see [Dashboard search and TopicLayout](#dashboard-search-and-topiclayout-week-2-day-3).

```ts
export class DashboardPage {
  readonly heading: Locator;
  readonly topicCards: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Choose a Topic' });
    this.topicCards = page.getByRole('main').getByRole('link');
  }

  async goto(): Promise<void> {
    await this.page.goto('/html/dashboard.html');
  }
}
```

- `private readonly page` [TS]: now stored, because `goto()` uses `this.page`. (Before today the constructor took `page: Page` as a plain input: nothing used it later.)
- `topicCards` [OURS]: each card is an `<a href="dashboard.html?topic=...">` (role `link`). Header and breadcrumb links sit outside `<main>`, so "every link inside main" = exactly the cards. No `name`, because we want all of them (strict mode only applies when you act on one element; `toHaveCount` is fine with many).
- `goto()`: opens the dashboard by URL, like a user typing or bookmarking it. Needed because the signed-out test must hit the URL directly; there's no UI path to the dashboard while signed out.

### dashboard.spec.ts

The two Week 2 Day 2 tests. The three Week 2 Day 3 tests: see [Dashboard search and TopicLayout](#dashboard-search-and-topiclayout-week-2-day-3).

```ts
test.describe('Dashboard, signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('signed-out user is sent to sign in', async ({
    page,
    dashboardPage,
    signInPage,
  }) => {
    await dashboardPage.goto();

    await expect(page).toHaveURL('/html/signin.html?redirect=dashboard');
    await expect(signInPage.heading).toBeVisible();
  });
});

test.describe('Dashboard, signed in', () => {
  test('signed-in user sees the topic grid', async ({ dashboardPage }) => {
    await dashboardPage.goto();

    await expect(dashboardPage.heading).toBeVisible();
    await expect(dashboardPage.topicCards).toHaveCount(4);
  });
});
```

- Two `describe` groups, because `test.use` applies to its whole group: only the signed-out group gets the empty state.
- `test.use({ storageState: { cookies: [], origins: [] } })` [PW]: an empty state instead of `user.json` → no `authToken` → signed out. The same line sits at the top of `sign-in.spec.ts`'s describe.
- Signed out lists `page` because it checks the URL of the tab directly.
- `toHaveURL('/html/signin.html?redirect=dashboard')` [PW]: a string must match the whole URL, query included (joined to `baseURL`). Proves the guard fired and kept the redirect.
- `signInPage.heading` visible: the user really sees the sign-in page, not just a URL.
- Signed in: no `test.use`, so it uses `user.json`. It still calls `goto()` because every test starts on a blank tab.
- `toHaveCount(4)` [PW]: web-first; retries until there are 4 cards (they load from `topics.json` after a short fade), so no manual wait. ✘ `expect(await dashboardPage.topicCards.count()).toBe(4)` counts once, immediately, and fails if the cards haven't loaded yet.

---

## Dashboard search and TopicLayout (Week 2 Day 3)

Files: `tests/pages/DashboardPage.ts` (new lines only), `tests/components/TopicLayout.ts`, `tests/fixtures/index.ts` (one fixture), `tests/specs/dashboard/dashboard.spec.ts` (three tests). Concepts behind them: [concepts: Search, filtering and the loader](concepts.md#search-filtering-and-the-loader-week-2-day-3).

### DashboardPage: new locators

```ts
readonly searchTopicsInput: Locator;
readonly clearSearchButton: Locator;
readonly topicTitles: Locator;
...
this.searchTopicsInput = page.getByRole('searchbox', {
  name: 'Search topics',
});
this.clearSearchButton = page.getByRole('button', { name: 'Clear search' });
this.topicTitles = this.topicCards.getByRole('heading');
```

- `getByRole('searchbox', ...)` [PW]: an `<input type="search">` has the role `searchbox`. Its name "Search topics" comes from `aria-label` (there is no `<label>`; the placeholder is ignored).
- `clearSearchButton` [OURS]: the ✕ button. Its only name is `aria-label="Clear search"` (no visible text). It has the `hidden` attribute until something is typed, and getByRole skips hidden elements, so it is found only after a search. That's fine: tests click it only after searching.
- `topicTitles` [OURS]: the heading (`<h3>`) inside each card. Built from `topicCards` (chaining), so it searches only inside the cards. Lets a spec check exact titles instead of each card's whole text.

### DashboardPage: new methods

```ts
async searchTopics(term: string): Promise<void> {
  await this.searchTopicsInput.fill(term);
}

async clearSearch(): Promise<void> {
  await this.clearSearchButton.click();
}

async openTopic(title: string): Promise<void> {
  await this.topicCards
    .filter({ has: this.page.getByRole('heading', { name: title }) })
    .click();
}
```

- `searchTopics(term: string)` [OURS]: named by the user's intent. `term: string` [TS] = the input must be text. `fill` [PW] types it and fires the `input` event the app filters on.
- `clearSearch()` [OURS]: the user clears the search; the ✕ is how. `click()`, not `clear()` (`clear()` only works on input fields).
- `openTopic(title)` [OURS]: "open" + where it goes (Naming table). `this.topicCards` = only cards (links in `<main>`), so the header's "Space Exploration" link is out. `.filter({ has: ... })` [PW] keeps the card that contains a heading with that name. `this.page` is used here, which is one more reason the class stores the tab. `.click()` does the action; the filter alone only describes the card.

### TopicLayout

```ts
export class TopicLayout {
  readonly loadingSpinner: Locator;
  readonly heading: Locator;
  readonly widget: Locator;

  constructor(page: Page) {
    this.loadingSpinner = page
      .getByRole('status')
      .filter({ hasText: 'Loading...' });
    this.heading = page.getByRole('heading', { level: 1 });
    this.widget = page.getByRole('region', { name: /interactive component/ });
  }
}
```

- What it is: a **component** (in `tests/components/`, no `Page` in the name): the layout all 10 topic pages share, at `/html/dashboard.html?topic=<title>`. It has only what tests use: the loader, the title and the widget. Topic page objects in `tests/pages/topics/` hold it as `readonly layout: TopicLayout` (composition, like `homePage.navBar`).
- `constructor(page: Page)` [TS]: a plain input, not `private readonly page`: no method uses the tab later.
- `getByRole('status')` [PW]: the loader is `<div class="loading-spinner" role="status">`. A status element gets no name from its text, so `{ name: 'Loading...' }` would find nothing. `.filter({ hasText: 'Loading...' })` keeps the status that contains that text, so a status inside a topic widget can't match.
- `getByRole('heading', { level: 1 })` [PW]: the page's only `h1`, the topic title. No `name`, because the title is different on each topic; the spec checks which one.
- `widget` (added Week 3 Day 3) [OURS]: each topic's interactive area, `<section aria-label="<title> interactive component">`. A `<section>` with an `aria-label` has the role `region`. `/interactive component/` [JS] is a RegExp (no quotes): it matches the words all 10 names share, so one locator works on every topic. Topic page objects find their inputs inside it: `this.layout.widget.getByLabel('Name')`. RegExp reference: [concepts](concepts.md#regular-expressions-regexp-week-3-days-3-4).

### Fixture

The `topicLayout` fixture was removed in Week 4 Day 1: the dashboard loader test now uses `spaceExplorationPage.layout`. Topic page objects hold `TopicLayout` as `layout`; it has no fixture of its own.

### The three tests

```ts
test('searching filters the grid to matching topics', async ({
  dashboardPage,
}) => {
  await dashboardPage.goto();
  await expect(dashboardPage.topicCards).toHaveCount(4);

  await dashboardPage.searchTopics('space');

  await expect(dashboardPage.topicTitles).toHaveText(['Space Exploration']);
});
```

- `toHaveCount(4)` first: the grid has loaded, so going down to 1 proves the search changed it.
- `'space'`: part of a word, lower case, as users type. The app matches any part of the title, ignoring case.
- `toHaveText([...])` [PW] with an array: exactly one title, and it is exactly "Space Exploration". Fails on 0, 2 or the wrong title, and retries while the grid redraws (150 ms fade).

```ts
test('clearing the search shows all topics again', async ({
  dashboardPage,
}) => {
  await dashboardPage.goto();
  await expect(dashboardPage.topicCards).toHaveCount(4);

  await dashboardPage.searchTopics('space');
  await expect(dashboardPage.topicCards).toHaveCount(1);

  await dashboardPage.clearSearch();
  await expect(dashboardPage.searchTopicsInput).toBeEmpty();
  await expect(dashboardPage.topicCards).toHaveCount(4);
});
```

- `toHaveCount(1)` after searching: the search took effect, so the clear has something to undo.
- "Reset" means two things a user sees: `toBeEmpty()` [PW] (the input field has no text) and 4 cards back.

```ts
test('opening a topic shows a loader, then the topic', async ({
  dashboardPage,
  topicLayout,
}) => {
  await dashboardPage.goto();

  await dashboardPage.openTopic('Space Exploration');

  await expect(topicLayout.loadingSpinner).toBeVisible();
  await expect(topicLayout.loadingSpinner).toBeHidden();
  await expect(topicLayout.heading).toHaveText('Space Exploration');
});
```

- No count check before `openTopic`: `click()` already waits for the card.
- `toBeVisible` → `toBeHidden` [PW]: the loader appears, then goes. No `waitForTimeout`: `toBeHidden` moves on as soon as the 1.2 s loader is gone.
- `toHaveText('Space Exploration')` (one string: one `h1`): we landed on the topic we clicked. `toBeVisible()` would pass on any topic.

## Tags and BASE_URL (Week 2 Day 3, part 2)

Files: `playwright.config.ts` (top of the file and `baseURL`), `.env.example`, and the tag lines in the three specs. Concepts behind them: [concepts: Tags and environment variables](concepts.md#tags-and-environment-variables-week-2-day-3).

### playwright.config.ts: loading .env

```ts
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });
```

- `import path from 'path'` [Node]: Node's tool for building file paths. Same as in `auth.setup.ts`.
- `import dotenv from 'dotenv'` [Node-npm]: the package added with `npm install --save-dev dotenv`.
- `dotenv.config({ ... })` [Node-npm]: runs once, when Playwright loads the config, before any test. Reads `.env` and copies each `NAME=value` line into `process.env`. It never overwrites a variable that's already set (shell or CI wins).
- `path.resolve(__dirname, '.env')` [Node]: `__dirname` = the folder this file is in (the repo root). ✘ Without it, dotenv looks in the folder you ran the command from, so a run from `tests\` would miss `.env`. ✔ With it, `.env` is always the one next to the config.
- `quiet: true` [Node-npm]: dotenv 17+ prints `◇ injected env (1) from .env` on every load, and Playwright loads the config in each worker.
- No `.env` (CI): dotenv returns an error object instead of throwing. Nothing reads it, so the run carries on with the defaults.

### playwright.config.ts: baseURL

```ts
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
```

- `process.env.BASE_URL` [Node, type `string | undefined` TS]: the value from the shell, CI or `.env`; `undefined` if none set it.
- `|| 'http://localhost:3000'` [JS]: used when the left side is `undefined` **or** empty (`BASE_URL=`). `??` would let an empty string through.
- Every `goto('/html/...')` and `toHaveURL('/html/...')` is joined to this value. Proof it's read: `BASE_URL=http://localhost:3003` in `.env` → setup fails with `page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:3003/html/signin.html`.
- `webServer` is unchanged: it always starts the local app on port 3000.

### .env.example

```ini
# Settings for running the tests. Copy this file to .env (git ignores .env) and
# change values there for your machine. Every value has a default in
# playwright.config.ts, so .env is optional: CI runs without one.

# Where the app under test answers. Default: http://localhost:3000
BASE_URL=http://localhost:3000
```

- Committed, never read by code: it tells a newcomer which settings exist. `.gitignore` has `.env`, `.env.*` and `!.env.example` (`!` = "except this one").
- The sample value equals the default, so copying it changes nothing until you edit it.

### The tag lines (sign-in.spec.ts)

```ts
test.describe('Sign in', { tag: '@regression' }, () => {
  test(
    'valid user reaches the dashboard',
    { tag: '@smoke' },
    async ({ page, signInPage, dashboardPage }) => {
```

- `{ tag: '@regression' }` [PW] on the describe: both sign-in tests get it.
- `{ tag: '@smoke' }` [PW] on the test: adds `@smoke`; this test now has both tags.
- Prettier split the test line over several lines because it got too long; the meaning is the same.
- `home.spec.ts` and `dashboard.spec.ts` follow the same pattern: `@regression` on each describe (4 in all), `@smoke` on "signed-in user sees the topic grid" and "opening a topic shows a loader, then the topic".

---

## CreateAccountPage

`tests/pages/CreateAccountPage.ts` (Week 3 Day 1). The create account form, its messages and the toast. Why it works: [concepts: Create account form](concepts.md#create-account-form-week-3-day-1).

### The data type

```ts
export type AccountDetails = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
};
```

- `export type AccountDetails = {...}` [TS]: a type alias: the shape of the form's data. `export` so specs (and Day 2's test data) can use it. Lives above the class until 2+ files need it.
- Property names describe the **value** (`fullName`, `acceptTerms`), not the element (`fullNameInput`, `termsCheckbox` are the locators).
- `acceptTerms: boolean` [TS]: a checkbox has two states; `true` / `false` only, so `'yes'` is a type error.

### Properties and constructor

```ts
export class CreateAccountPage {
  readonly toast: Toast;
  readonly heading: Locator;
  readonly fullNameInput: Locator;
  ...
  readonly termsCheckbox: Locator;
  readonly createAccountButton: Locator;
  readonly successMessage: Locator;
  readonly fullNameError: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;
  readonly termsError: Locator;

  constructor(page: Page) {
    this.toast = new Toast(page);
    this.heading = page.getByRole('heading', { name: 'Create Account' });
    this.fullNameInput = page.getByLabel('Full Name');
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.confirmPasswordInput = page.getByLabel('Confirm Password');
    this.termsCheckbox = page.getByRole('checkbox', { name: 'I agree to the Terms & Conditions' });
    this.createAccountButton = page.getByRole('button', { name: 'Create Account' });
    this.successMessage = page.getByRole('main').getByText('Account created successfully!');
    this.fullNameError = page.getByRole('main').getByText('Name must be at least 2 characters');
    ... emailError, passwordError, termsError: same shape, their own text
  }
```

- `readonly toast: Toast` + `new Toast(page)` [OURS]: composition, like `homePage.navBar`. The page object builds its component, so the fixture stays `new CreateAccountPage(page)`.
- `constructor(page: Page)` [TS]: plain input, not stored: no method uses `this.page`.
- `getByLabel('Password', { exact: true })` [PW]: getByLabel matches part of the label, case-insensitive, so `'Password'` also matched "Confirm Password" (strict mode violation). `exact: true` matches the whole label only. ✘ `.first()` depends on order.
- `getByRole('checkbox', { name: ... })` [PW]: the checkbox's name comes from its label text.
- `successMessage` [PW]: `#create-account-message` is a plain `div` (role generic), so `getByText`. The toast shows the same text outside `main`, so scoping to `main` keeps it to one element.
- The four errors [PW]: each is a `<span role="alert">` inside `main`. An alert takes no name from its text, so `getByRole('alert', { name })` would find nothing; the text is fixed and unique, so `getByText`. Text in the locator → the spec uses `toBeVisible()`.
- No `confirmPasswordError`: no test uses it yet.

### createAccount()

```ts
async createAccount(details: Partial<AccountDetails>): Promise<void> {
  if (details.fullName !== undefined) {
    await this.fullNameInput.fill(details.fullName);
  }
  ... same for email, password, confirmPassword
  if (details.acceptTerms !== undefined) {
    await this.termsCheckbox.setChecked(details.acceptTerms);
  }
  await this.createAccountButton.click();
}
```

- One intent method for the whole form [OURS]: the user's goal is "create an account", whatever they type.
- `details: Partial<AccountDetails>` [TS]: one object, every field optional; a test gives only what it needs (`{}` for an empty form).
- `if (details.x !== undefined)` [JS]: skip fields left out; also narrows `string | undefined` to `string` for `fill()`. `''` and `false` are not `undefined`, so they are still used.
- `setChecked(details.acceptTerms)` [PW]: `true` ticks, `false` unticks, clicking only if needed.
- `click()` [PW]: always submits, so a test of a blocked submit uses the same method.

## Toast

`tests/components/Toast.ts` (Week 3 Day 1).

```ts
export class Toast {
  readonly message: Locator;

  constructor(page: Page) {
    this.message = page.getByTestId('toast-notification');
  }
}
```

- What it is: a **component**: the short-lived pop-up (~3 s) in `#toast-container`, a sibling of `main` under `body`. The app shows it on many screens (create account, sign in, dashboard guard, logout), so it's a component, held by page objects as `readonly toast: Toast`. Today only `CreateAccountPage` holds it.
- `message` [OURS]: neutral name. The app's one function `showToast(message, type)` is called ~20 times with success, error or info text; the spec decides which text is right.
- `getByTestId('toast-notification')` [PW]: finds `data-testid="toast-notification"`. Not `getByRole('alert')`: on create account it matches 6 elements (5 field errors + the toast), and alerts have no name to tell them apart. The full reasoning, and the accessibility fix a real team would ask for: [concepts](concepts.md#finding-the-field-errors-and-the-toast), [Asking developers for accessible locators](concepts.md#asking-developers-for-accessible-locators-week-3-day-1).
- `constructor(page: Page)` [TS]: plain input, not stored.

## Create account spec

`tests/specs/create-account/create-account.spec.ts` (Week 3 Day 1; generated data Day 2). Same `@regression` describe and signed-out `test.use` as the other specs.

### validAccount()

```ts
import { faker } from '@faker-js/faker';
import type { AccountDetails } from '../../pages/CreateAccountPage';

function validAccount(overrides: Partial<AccountDetails> = {}): AccountDetails {
  const password = faker.internet.password({ length: 12 });
  return {
    fullName: faker.person.fullName(),
    email: faker.internet.email(),
    password,
    confirmPassword: password,
    acceptTerms: true,
    ...overrides,
  };
}
```

- `import { faker }` [NPM]: the generator object. `import type { AccountDetails }` [TS]: our form type; removed when the code runs.
- `validAccount(...)` [OURS]: one input, `overrides`: some or none of the fields (`Partial`), `{}` when nothing is passed. Returns all five fields (`: AccountDetails`).
- `const password`: one random 12-character password, used twice so the two password fields match.
- `fullName`, `email`: new random values each call. `acceptTerms: true`: fixed.
- `...overrides` [JS]: copies the test's fields in **last**, so they replace the random ones. Example: `validAccount({ email: 'fred.test.com' })` returns a random name and password with that email.
- Outside `describe`, at the top of the spec: only this spec uses it. Why each choice: [concepts](concepts.md#a-factory-with-overrides), [DR 003](../decisions/003-test-data.md).

### Tests

```ts
test(
  'valid details create the account and show a success message',
  { tag: '@smoke' },
  async ({ page, createAccountPage, homePage, signInPage }) => {
    await homePage.goto();
    await homePage.navBar.openCreateAccount();
    await createAccountPage.createAccount(validAccount());

    await expect(createAccountPage.toast.message).toContainText(
      'Account created successfully!',
    );
    await expect(createAccountPage.successMessage).toBeVisible();
    await expect(page).toHaveURL('/html/signin.html');
    await expect(signInPage.heading).toBeVisible();
  },
);
```

- Starts on Home and uses the nav, like a user. Signed out (the describe's `test.use`), because the form is for new users.
- `toast.message` + `toContainText` [PW]: the locator finds by test id, so the text must be checked. First assertion straight after the click: the toast lasts ~3 s and the redirect comes at 2 s. Checked here only, once.
- `successMessage` + `toBeVisible()` [PW]: the text is in the locator.
- `toHaveURL('/html/signin.html')` [PW]: the app redirects after 2 s; the assertion retries until then. The title says "create the account", but the app doesn't save it; we check what the app shows.

```ts
test('an empty form shows an error for each required field', async ({ homePage, createAccountPage }) => {
  ...
  await createAccountPage.createAccount({});
  await expect(createAccountPage.fullNameError).toBeVisible();
  await expect(createAccountPage.emailError).toBeVisible();
  await expect(createAccountPage.passwordError).toBeVisible();
  await expect(createAccountPage.termsError).toBeVisible();
});
```

- `createAccount({})` [OURS]: no fields given, so it only clicks Create Account. No confirm error: two empty passwords match. Not `validAccount()`: that would fill a valid account and no errors would show.

The other three follow one pattern: `validAccount({ ... })` with one invalid field, then one assertion.

| Test                                               | The one invalid field                                             | Asserts         |
| -------------------------------------------------- | ----------------------------------------------------------------- | --------------- |
| `'an invalid email format shows an email error'`   | `validAccount({ email: 'fred.test.com' })` (no `@`)               | `emailError`    |
| `'a short password shows a password length error'` | `validAccount({ password: 'Pass12', confirmPassword: 'Pass12' })` | `passwordError` |
| `'terms not checked shows a terms error'`          | `validAccount({ acceptTerms: false })`                            | `termsError`    |

- Why one invalid field: a failure then names one rule ([concepts](concepts.md#one-invalid-field-per-test)).

---

## CryptographyAndCodesPage

**File:** `tests/pages/topics/CryptographyAndCodesPage.ts` (Week 3 Day 3). Spec: `tests/specs/topics/cryptography-and-codes.spec.ts`.

**What it does:** the Cryptography & Codes topic. Its widget is the "Contribute a Fact" form: name, email, a textarea, a date input and an image upload with a preview. Only what's new is tested here; validation was covered on create account.

### Type and properties

```ts
export type FactDetails = {
  name: string;
  email: string;
  fact: string;
  learnedOn: string;
};

export class CryptographyAndCodesPage {
  readonly layout: TopicLayout;
  readonly nameInput: Locator;
  // emailInput, factInput, learnedOnInput, imageInput, submitButton
  readonly imagePreview: Locator;
  readonly communityFacts: Locator;

  constructor(private readonly page: Page) {
    this.layout = new TopicLayout(page);
    this.nameInput = this.layout.widget.getByLabel('Name');
    // ...the other inputs by label...
    this.imagePreview = this.layout.widget.getByRole('img', {
      name: 'Uploaded image preview',
    });
    this.communityFacts = this.layout.widget
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Community Facts' }) });
  }
```

- `export type FactDetails` [TS]: the data `contributeFact` fills. All four are required (no `Partial`, no `?`): every test fills all four. Add `?` only when a test needs to leave one out.
- `layout` [OURS]: the shared `TopicLayout`, built first, because every other locator starts from `this.layout.widget`.
- `this.layout.widget.getByLabel(...)` [PW]: chaining: search only inside the widget, so a "Name" label anywhere else on the page can't match (strict mode). Partial label match, so the 📸 in "Upload Supporting Image" can be left out.
- `getByRole('img', { name })` [PW]: an image's accessible name is its `alt` text.
- `communityFacts` [OURS]: the section has no role or label, so: all `section` tags inside the widget (CSS), kept only if it **has** the "Community Facts" heading. ✘ the heading alone: the facts sit beside it, not inside it, so `toContainText(fact)` would fail. ✘ `getByRole('paragraph')`: many paragraphs on the page, and finding the text anywhere doesn't prove it landed in Community Facts.
- `private readonly page` [TS]: stored because `goto()` uses `this.page`.

### Methods

```ts
  async goto(): Promise<void> {
    await this.page.goto(
      `/html/dashboard.html?topic=${encodeURIComponent('Cryptography & Codes')}`,
    );
  }

  async contributeFact(details: FactDetails): Promise<void> {
    await this.nameInput.fill(details.name);
    await this.emailInput.fill(details.email);
    await this.factInput.fill(details.fact);
    await this.learnedOnInput.fill(details.learnedOn);
    await this.submitButton.click();
  }

  async uploadImage(filePath: string): Promise<void> {
    await this.imageInput.setInputFiles(filePath);
  }
```

- `goto()`: opens the topic directly; the dashboard spec already tests clicking a card. Template literal + `encodeURIComponent` turn `&` into `%26` ([concepts](concepts.md#opening-a-page-by-url-encodeuricomponent-and-template-literals)). Leading `/` = from `baseURL`.
- `contributeFact` [OURS]: one user action (fill and submit), so one method. `fill` works on the textarea and the date input too; the date must be `YYYY-MM-DD`.
- `uploadImage` [OURS]: separate from `contributeFact` because the preview appears as soon as a file is chosen, and submitting clears it. `setInputFiles` [PW] sets the file without the OS dialog.

### The spec, in short

- Test 1: `details` built first (faker for name, email, fact; the date written by hand because it's the value under test), `goto()`, `contributeFact(details)`, then `communityFacts` `toContainText(details.fact)` and the textarea and date `toHaveValue('')` (the app resets the form). The fact is kept in `details` because faker gives a new sentence on every call.
- Test 2: `uploadImage(path.join(__dirname, '../../test-data/sample-image.png'))`, then `imagePreview` `toBeVisible()`. `tests/test-data/sample-image.png` is a 1×1 PNG.

---

## TimeAndCalendarsPage

**File:** `tests/pages/topics/TimeAndCalendarsPage.ts` (Week 3 Day 4). Spec: `tests/specs/topics/time-and-calendars.spec.ts`.

**What it does:** the Time & Calendars topic. Its widget, "Build Your Expedition", has a **native** `<select>` (transport) and a **custom** multi-select (supply checkboxes that add pills with ✕ buttons, max 3).

(`VolcanicWorldsPage` has no walkthrough: it repeats this pattern with one slider; see [concepts: Inputs](concepts.md#inputs-textarea-date-range-file).)

### Properties

```ts
this.transportSelect = this.layout.widget.getByRole('combobox', {
  name: 'Choose your transport',
});
this.launchExpeditionButton = this.layout.widget.getByRole('button', {
  name: 'Launch Expedition',
});
this.expeditionReportHeading = this.layout.widget.getByRole('heading', {
  name: 'Expedition Report',
});
this.supplyCounter = this.layout.widget.getByText('Selected:');
this.supplyPills = this.layout.widget
  .locator('span')
  .filter({ has: page.getByRole('button', { name: /^Remove / }) });
```

- `combobox` [PW]: the role of a native `<select>`; its name comes from the `<label>`. (`getByLabel('Choose your transport')` finds the same element.)
- `'Launch Expedition'`: partial name match skips the 🚀.
- `supplyCounter`: found by its fixed start "Selected:"; the spec checks the full text ("Selected: 1 of 3"). ✘ `getByText('Selected: 0 of 3')` stops matching once the number changes.
- `supplyPills` [OURS]: a pill is a `<span>` with no role. Every pill contains one ✕ button named "Remove <supply>", so: the spans that have a button whose name starts with "Remove " (`/^Remove /`, RegExp, `^` = starts with). Counting them counts pills. ✘ `locator('span')` without the filter also counted the 8 checklist labels (received 10).

### Methods

```ts
  async chooseTransport(transport: string): Promise<void> {
    await this.transportSelect.selectOption({ label: transport });
  }

  async launchExpedition(): Promise<void> {
    await this.launchExpeditionButton.click();
  }

  async pickSupplies(supplies: string[]): Promise<void> {
    for (const supply of supplies) {
      await this.layout.widget.getByRole('checkbox', { name: supply }).check();
    }
  }

  async removeSupply(supply: string): Promise<void> {
    await this.supplyPills
      .filter({ hasText: supply })
      .getByRole('button')
      .click();
  }
```

- `chooseTransport` [OURS]: `selectOption({ label })` [PW] matches only the exact visible label, emoji included: the test passes `'🚀 Rocket Ship'`.
- `launchExpedition` [OURS]: one click, still a method: an intent method, not a generic wrapper. Separate from `chooseTransport` because a user can pick supplies in between.
- `pickSupplies` [OURS]: `string[]` [TS] = array of strings. `for...of` [JS] with `await` ticks one after another. The checkbox locator is built **inside** the method because which checkbox depends on the test's value. `check()` [PW] ticks (safe to repeat), unlike `click()`. Partial name match, so `'Compass'` finds "🧭 Compass".
- `removeSupply` [OURS]: the pill containing "Compass", then the one button inside it. ✘ `getByRole('button', { name: `Remove ${supply}` })` needs the emoji: "Remove Compass" is not part of "Remove 🧭 Compass".

### The spec, in short

- Test 1: `chooseTransport('🚀 Rocket Ship')`, `launchExpedition()`, then the report heading `toBeVisible()`. Without a transport the app shows an error toast and no report, so the report also proves the select worked.
- Test 2: counter "Selected: 0 of 3"; `pickSupplies(['Research Books', 'Telescope'])`; counter "Selected: 2 of 3" and 2 pills; `removeSupply('Telescope')`; 1 pill and "Selected: 1 of 3". The counter catches a bug the pill count can't: a pill removed but its checkbox still ticked.

## SpaceExplorationPage

**File:** `tests/pages/topics/SpaceExplorationPage.ts` (Week 4 Day 1). Spec: `tests/specs/topics/space-exploration.spec.ts`.

**What it does:** the Space Exploration topic. Its widget is a tab list (Overview, Fun Facts, Quiz, Resources): clicking a tab shows its panel, and the left/right arrow keys switch tab. The Resources tab has links that open in a new browser tab. Why we test it this way: [concepts: Space Exploration](concepts.md#space-exploration-tabs-keyboard-and-new-tabs-week-4-day-1).

### Properties

```ts
this.spaceExplorationTabs = this.layout.widget.getByRole('tablist', {
  name: 'Space Exploration tabs',
});
this.funFactsTab = this.spaceExplorationTabs.getByRole('tab', {
  name: 'Fun Facts',
});
this.overviewTab = this.spaceExplorationTabs.getByRole('tab', {
  name: 'Overview',
});
this.funFactsTabPanel = this.layout.widget.getByRole('tabpanel', {
  name: 'Fun Facts',
});
this.overviewTabPanel = this.layout.widget.getByRole('tabpanel', {
  name: 'Overview',
});
this.wikipediaLink = this.layout.widget.getByRole('link', {
  name: 'Wikipedia: Space Exploration',
});
```

- `tablist` [PW]: the box that holds the tabs, `<div role="tablist" aria-label="Space Exploration tabs">`. ✘ `getByRole('tab', { name: 'Space Exploration tabs' })`: that name belongs to the list, not a tab, so it times out.
- `tab` [PW]: each tab is `<button role="tab">`, named by its text ("🤯 Fun Facts"). `{ name: 'Fun Facts' }` matches part of the name, so the emoji isn't needed.
- `tabpanel` [PW]: the content area of a tab. It has no text name of its own: `aria-labelledby` points at its tab, so the panel's name is the tab's name. Hidden panels aren't found by `getByRole`, so `toBeVisible()` on a panel proves it's the one showing.
- Only the tabs and panels the tests use have properties (Overview, Fun Facts). Quiz and Resources are opened through `openTab(name)`.

### Methods

```ts
  async openTab(tabName: string): Promise<void> {
    await this.spaceExplorationTabs.getByRole('tab', { name: tabName }).click();
  }

  /** Keys go to whichever tab has focus, as on a real keyboard, so no locator. */
  async moveToNextTab(): Promise<void> {
    await this.page.keyboard.press('ArrowRight');
  }

  async moveToPreviousTab(): Promise<void> {
    await this.page.keyboard.press('ArrowLeft');
  }

  async openWikipedia(): Promise<Page> {
    const popupPromise = this.page.waitForEvent('popup');
    await this.wikipediaLink.click();
    const popup = await popupPromise;
    return popup;
  }
```

- `openTab(tabName)` [OURS]: one method that takes the tab's name, instead of four near-identical methods. The locator is built inside the method because the name comes from the test. Weakness: any text compiles, and a typo only fails when the test runs (a union type of the 4 names would catch it at typecheck; on the Later list).
- `moveToNextTab()` / `moveToPreviousTab()` [OURS]: `this.page.keyboard` [PW] is the tab's keyboard. `press('ArrowRight')` presses the key once, on whatever has focus, the way a user does. They take no parameter, so the wrong key can't be passed. ✘ `this.spaceExplorationTabs.press(key)`: `locator.press` first tries to focus the tab list (a `<div>` can't take focus), so it only worked by accident.
- `openWikipedia(): Promise<Page>` [OURS]: listen → click → collect. `waitForEvent('popup')` [PW] switches a listener on (no `await`), the click opens the new tab, `await popupPromise` takes it. It returns the new tab (a `Page`) so the spec can check it; `Promise<Page>` because the method is `async`.

### The spec, in short

- Test 1: `openTab('Fun Facts')`, then the tab has `aria-selected="true"` (what a screen reader announces) and its panel is visible.
- Test 2: click Overview (to give it focus), `moveToNextTab()`: Fun Facts panel visible, selected, focused. `moveToPreviousTab()`: the same three checks on Overview. Focus matters: the second key only goes to the right tab if the app moved focus.
- Test 3: `openTab('Resources')`, `const wikipediaTab = await openWikipedia()`, then `toHaveURL(/https:\/\/en\.wikipedia\.org\/wiki\/Space/)`: only the part our link controls, because Wikipedia rewrites the rest.

## HumanBodyWondersPage

**File:** `tests/pages/topics/HumanBodyWondersPage.ts` (Week 4 Day 2). Spec: `tests/specs/topics/human-body-wonders.spec.ts`.

**What it does:** the Human Body Wonders topic. Its widget is a memory game: 8 face-down cards, 4 pairs, shuffled on each load. Finding all pairs opens a win box (a `<dialog>` element). Why we test it this way: [concepts: Human Body Wonders](concepts.md#human-body-wonders-memory-cards-and-the-win-dialog-week-4-day-2).

### Properties

```ts
this.memoryCards = this.layout.widget.locator('.memory-card');
this.winDialog = this.layout.widget.getByRole('dialog');
this.winDialogCloseButton = this.winDialog.getByRole('button', {
  name: 'Close',
});
this.winDialogHeading = this.winDialog.getByRole('heading', {
  name: 'You Win!',
});
```

- `memoryCards` [PW]: all 8 cards, found by CSS class because they have no role or label (accessibility Issue in the comment above it).
- `winDialog` [PW]: the `<dialog>` element. Role `dialog`, no name; it's the only one in the widget. A closed `<dialog>` is hidden, so `getByRole` finds it only when it's open.
- `winDialogCloseButton`, `winDialogHeading` [PW]: found inside the dialog. "You Win!" is a partial match, so the emoji isn't needed.

### Methods

```ts
  async clickTwoMismatchedCards(): Promise<{
    firstCard: Locator;
    secondCard: Locator;
  }> {
    const firstCard = this.memoryCards.first();
    await firstCard.click();
    const firstCardText = await firstCard.locator('.card-back').innerText();

    const secondCard = this.memoryCards
      .filter({ hasNotText: firstCardText })
      .first();
    await secondCard.click();

    return { firstCard, secondCard };
  }

  async clickMatchingPairCards(...pairTexts: string[]): Promise<void> {
    for (const text of pairTexts) {
      const matchingCards = this.memoryCards.filter({ hasText: text });
      await matchingCards.nth(0).click();
      await matchingCards.nth(1).click();
    }
  }

  async closeDialog(): Promise<void> {
    await this.winDialogCloseButton.click();
  }
```

- `clickTwoMismatchedCards()` [OURS]: clicks the first card, reads the fact on its back, then clicks the first card **without** that text (`hasNotText` [PW]), so the two can't be a pair. It returns both cards because only the method knows which ones it clicked, and the spec holds no locators. Same idea as `openWikipedia()` returning the new tab.
- `clickMatchingPairCards(...pairTexts)` [OURS]: for each text, `filter({ hasText })` [PW] finds the 2 cards of that pair (partial match, ignores upper/lower case), and `nth(0)` / `nth(1)` [PW] click each one. `for...of` so each click finishes before the next ([concepts](concepts.md#arrays-and-forof-with-await)). `...pairTexts` is a rest parameter ([concepts](concepts.md#rest-parameters-vs-spread)).
- `closeDialog()` [OURS]: clicks Close.

### The spec, in short

- Test 1: `const { firstCard, secondCard } = await clickTwoMismatchedCards()`, then both `toContainClass('flipped')`, then both `not.toContainClass('flipped')` (the game turns them back after 1 s; the assertion retries).
- Test 2: the 4 pair texts live in the test (one spec uses them). `clickMatchingPairCards(...pairTexts)`, then `winDialog` visible, heading "🎉 You Win!", `closeDialog()`, then `winDialog` hidden.

## OpticalIllusionsPage

**File:** `tests/pages/topics/OpticalIllusionsPage.ts` (Week 4 Day 3). Spec: `tests/specs/topics/optical-illusions.spec.ts`.

**What it does:** the Optical Illusions topic. Its widget is a riddle. A correct answer shows a hidden panel with an iframe (`embed.html`, a second page inside ours). "Reset Progress" asks through the browser's `confirm()`. Why we test it this way: [concepts: Optical Illusions](concepts.md#optical-illusions-iframes-and-browser-dialogs-week-4-day-3).

### Type and properties

```ts
export type ResetAction = 'accept' | 'dismiss';
```

- `ResetAction` [TS]: a union of two strings. `resetProgress('accept')` reads like the test step, and `npm run typecheck` rejects anything else (`'ok'`). `export` lets other files use it.

```ts
this.riddleAnswerInput = this.layout.widget.getByLabel('Your answer');
this.checkAnswerButton = this.layout.widget.getByRole('button', {
  name: 'Check Answer',
});
this.bonusContentIframe = this.layout.widget.getByTitle(
  'Bonus content about Optical Illusions',
);
this.bonusContentHeading = this.bonusContentIframe
  .contentFrame()
  .getByRole('heading', { name: '🎭 Bonus Content Unlocked!' });
this.bonusContentImage = this.bonusContentIframe
  .contentFrame()
  .getByRole('img', {
    name: 'Illustration representing the science of perception and optical illusions',
  });
this.unlockedContentHeading = this.layout.widget.getByRole('heading', {
  name: 'Unlocked Content',
});
this.resetProgressButton = this.layout.widget.getByRole('button', {
  name: 'Reset Progress',
});
```

- `riddleAnswerInput`, `checkAnswerButton` [PW]: the input by its label, the button by its text.
- `bonusContentIframe` [PW]: the iframe element, found by its `title` (it has no ARIA role). `private`, because specs only check what's inside it.
- `bonusContentHeading`, `bonusContentImage` [PW]: `.contentFrame()` steps into the iframe's page; `getByRole` then searches there. The image is found by its alt text (role `img`).
- `unlockedContentHeading` [PW]: the panel's own h3 "🌟 Unlocked Content", **outside** the iframe. The panel is a `<div hidden>`, which hides everything in it, so this heading shows whether the panel is open. Partial match: "Unlocked Content" is enough. ✘ "Unlock" would also match "Solve the Riddle to Unlock" (strict mode error).
- `resetProgressButton` [PW]: "🗑️ Reset Progress", partial match without the emoji.

### Methods

```ts
async answerRiddle(answer: string): Promise<void> {
  await this.riddleAnswerInput.fill(answer);
  await this.checkAnswerButton.click();
}
```

- `answerRiddle(answer)` [OURS]: named after the user's goal, not the steps. The answer comes in as a parameter, so the test data ("illusion") stays in the spec.

```ts
async resetProgress(action: ResetAction): Promise<string> {
  let dialogMessage = '';
  this.page.once('dialog', async (dialog) => {
    dialogMessage = dialog.message();
    if (action === 'accept') {
      await dialog.accept();
    } else {
      await dialog.dismiss();
    }
  });
  await this.resetProgressButton.click();
  return dialogMessage;
}
```

- `Promise<string>` [TS]: the method returns the box's text, so the spec can prove the box appeared.
- `let dialogMessage = ''` [JS]: created outside the listener, so the listener can fill it and `return` can read it (closure). `let`, because it changes.
- `this.page.once('dialog', ...)` [PW]: **stores** the function for the next browser dialog. Nothing runs yet. Added before the click, because the box opens during the click and Playwright cancels any box nobody listens for.
- `async (dialog) => { ... }` [JS]: the listener. `dialog` [OURS] is the parameter Playwright fills with the box. Its type, `Dialog`, comes from Playwright's type definitions (contextual typing).
- `dialog.message()` [PW]: the box's text, "Are you sure you want to reset your progress for this topic?".
- `if / else` [JS]: OK or Cancel. Plain `else`: `ResetAction` has only two values, so TypeScript knows the rest is `'dismiss'` (type narrowing). `await`, so the promise isn't left floating (`no-floating-promises`).
- `await this.resetProgressButton.click()` [PW]: the app calls `confirm()`, Playwright runs the stored listener, the box is answered, then the click finishes.
- `return dialogMessage` [JS]: by now the listener has filled it.

### The spec, in short

- Test 1: `answerRiddle('illusion')`, then `unlockedContentHeading`, `bonusContentHeading` and `bonusContentImage` visible.
- Test 2: unlock, check the panel is open, `resetProgress('accept')`, then the answer input is empty (`toHaveValue('')`) and `unlockedContentHeading` is hidden.
- Test 3: unlock, check the panel is open, `const message = await resetProgress('dismiss')`, `expect(message).toBe(...)` (a plain string, already final, so `toBe` is right), then the answer is still "illusion" and the panel is still visible.

## TaskBoardPage

**File:** `tests/pages/TaskBoardPage.ts` (Week 4 Day 4). Spec: `tests/specs/task-board/task-board.spec.ts`.

**What it does:** the Task Board, three columns of task cards. A card moves by dragging it onto another column, and the app saves the board in localStorage. Why we test it this way: [concepts: Task Board](concepts.md#task-board-drag-and-drop-and-saved-state-week-4-day-4).

### Type and properties

```ts
export type TaskBoardColumn = 'To Learn' | 'In Progress' | 'Mastered';
```

- `TaskBoardColumn` [TS]: a union of the three column names, as their headings show them. `npm run typecheck` rejects a typo like `'In Progres'`.

```ts
this.heading = page.getByRole('heading', { name: 'Learning Task Board' });
this.taskColumn = page.locator('.task-column');
this.taskCard = this.taskColumn.locator('.task-card');
```

- `heading` [PW]: used by `home.spec.ts` to prove the Task Board link opened this page.
- `taskColumn`, `taskCard` [PW]: CSS classes, because columns and cards have no role or label ([#27](https://github.com/alan-Khadir/playwright-typescript-playground/issues/27)). `private`: specs use the methods below instead.
- `constructor(private readonly page: Page)` [TS]: keeps the tab, because `goto`, `moveTask` and `reload` use `this.page`.

### Methods

```ts
async moveTask(taskName: string, column: TaskBoardColumn): Promise<void> {
  await this.taskCard
    .filter({ has: this.page.getByText(taskName, { exact: true }) })
    .dragTo(
      this.taskColumn.filter({
        has: this.page.getByRole('heading', { name: column }),
      }),
      { targetPosition: { x: 10, y: 20 } },
    );
}
```

- `.filter({ has: getByText(taskName, { exact: true }) })` [PW]: the card that holds an element whose text is exactly the task name (the `<strong>` inside the card), not any card that merely contains the words.
- `.dragTo(target, options)` [PW]: two arguments. First the column whose heading is `column` (`has:` checks the heading, not all the column's text). Second the options.
- `{ targetPosition: { x: 10, y: 20 } }` [PW]: drop 10 px in and 20 px down from the column's top-left corner. Without it, Playwright scrolls to the column's middle after pressing the mouse, and a different card is dragged.

```ts
taskCardInColumn(taskName: string, column: TaskBoardColumn): Locator {
  return this.taskColumn
    .filter({ has: this.page.getByRole('heading', { name: column }) })
    .locator('.task-card')
    .filter({ has: this.page.getByText(taskName, { exact: true }) });
}
```

- No `async`, returns `Locator` [TS]: it only builds the locator; the spec's `expect` does the searching.
- Read it as a sentence: the column whose heading is `column`, then the cards inside it, then the one named `taskName`. It finds 0 elements when the card is in another column, which is what `toBeHidden()` checks.

```ts
async reload(): Promise<void> {
  await this.page.reload();
}
```

- `page.reload()` [PW]: reloads the page and waits for it to load, like the browser's refresh button.

### The spec, in short

- `goto()`, then Explore Deep Ocean is in To Learn (`toBeVisible`).
- `moveTask('Explore Deep Ocean', 'In Progress')`, then it's no longer in To Learn (`toBeHidden`) and is in In Progress (`toBeVisible`).
- `reload()`, then it's still in In Progress: the app saved it.

## AncientCivilizationsPage

**File:** `tests/pages/topics/AncientCivilizationsPage.ts` (Week 5 Day 1). Spec: `tests/specs/topics/ancient-civilizations.spec.ts`.

**What it does:** the Ancient Civilizations topic. Its widget is a table of 5 facts, 3 rows per page over 2 pages, sortable by the "#" and "Fact" columns. Why we test it this way: [concepts: Ancient Civilizations](concepts.md#ancient-civilizations-sorting-a-table-week-5-day-1).

### Properties

```ts
this.layout = new TopicLayout(page);
this.factColumnHeader = this.layout.widget.getByRole('columnheader', {
  name: 'Fact',
});
this.factCells = this.layout.widget.getByRole('row').locator('td:nth-child(2)');
this.nextButton = this.layout.widget.getByRole('button', { name: 'Next' });
```

- `layout` [OURS]: the shared topic layout; everything else is found inside `layout.widget`.
- `factColumnHeader` [PW]: the Fact header (`<th>`, role `columnheader`). No `exact: true`, so the name is a part match: it still finds the header when it reads "Fact ▲" or "Fact ▼". The spec reads its `aria-sort`.
- `factCells` [PW]: every row, then the 2nd `<td>` in each row = the fact text of each row on the current page. CSS for "2nd cell" because Playwright can't find a cell by its column. The header row has `<th>`, so it adds nothing.
- `nextButton` [PW]: the pagination "Next" button, the only "Next" in the widget.
- `constructor(private readonly page: Page)` [TS]: keeps the tab, because `goto()` uses `this.page`.

### Methods

```ts
async goto(): Promise<void> {
  await this.page.goto(
    `/html/dashboard.html?topic=${encodeURIComponent('Ancient Civilizations')}`,
  );
}
```

- Opens the topic by URL, like every topic page object.

```ts
/** First click sorts A to Z; clicking again flips to Z to A. */
async sortByFact(): Promise<void> {
  await this.factColumnHeader.click();
}
```

- Named after what the user does, not the result: the same click gives A to Z or Z to A depending on the state before it. Sorting does not reset the page number.

```ts
async nextPage(): Promise<void> {
  await this.nextButton.click();
}
```

- One click to page 2. There are always 2 pages, so no loop.

### The spec, in short

- A to Z: `goto()`, `sortByFact()` once, then `aria-sort` is `ascending`, page 1 is Ancient Egyptians, Ancient Romans, The Aztec (`toHaveText([...])`, in order), `nextPage()`, page 2 is The Indus, The Library.
- Z to A: `sortByFact()` twice, then `aria-sort` is `descending`, page 1 is The Library, The Indus, The Aztec, page 2 is Ancient Romans, Ancient Egyptians.
