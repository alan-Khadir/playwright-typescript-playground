# Concepts

Reference notes for every TypeScript, JavaScript and Playwright concept used in this repo, in plain English, organised by topic. Each heading says when it was first learned. New concepts are added in the session they come up.

- Line-by-line explanations of our actual files: [walkthroughs.md](walkthroughs.md).
- Framework rules (what we do, not why it works): [../architecture.md](../architecture.md).
- Labels used below: **[JS]** JavaScript, **[TS]** TypeScript only, **[PW]** Playwright, **[OURS]** a name we chose.

## Coming from C# and Selenium

Quick map from what you know. "Watch out" marks things that look the same but behave differently.

| Here                                      | Closest in C# / Selenium / SpecFlow        | Watch out                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `const` / `let`                           | `readonly` local / `var`                   | `const` stops reassigning the name, not changing what's inside (a `const` array can still be pushed to). Never use JS `var`.                          |
| `string`, `number`, `boolean`             | `string`, `int`/`double`/`decimal`, `bool` | Only one `number` type. Use lowercase types, never `String`/`Number`.                                                                                 |
| Types and interfaces                      | Types and interfaces                       | Types are **removed before the code runs**: no runtime type checks. An object fits an interface if it has the right shape, even without `implements`. |
| `class`, constructor, properties, methods | Same idea                                  | `this.` is required inside a class. Parameter properties (`constructor(private readonly page: Page)`) declare and store in one line.                  |
| `async` / `await`, `Promise<T>`           | `async` / `await`, `Task<T>`               | A forgotten `await` fails **silently** and makes tests flaky. ESLint `no-floating-promises` catches it.                                               |
| `===`                                     | `==`                                       | Always `===`; JS `==` converts types first.                                                                                                           |
| `null` and `undefined`                    | `null`                                     | Two "empty" values.                                                                                                                                   |
| `import` / `export`                       | `using` / `public`                         | Each file is a module: names are private unless exported.                                                                                             |
| Locator (`page.getByRole(...)`)           | `By` + `FindElement`                       | Not searched until used, re-searched every time, and **waits automatically**. No `WebDriverWait`.                                                     |
| `await expect(locator).toBeVisible()`     | NUnit `Assert`                             | **Retries** until it passes or 5 s pass. `Assert` checks once.                                                                                        |
| Fixtures (`{ page }`, `{ signInPage }`)   | SpecFlow hooks + context injection         | Built only for tests that ask for them, cleaned up after each test.                                                                                   |
| Browser context                           | New `IWebDriver` session                   | Cheap: every test gets a fresh one (no cookies or storage from others).                                                                               |
| `test.describe` / `test`                  | `[TestFixture]` / `[Test]`                 |                                                                                                                                                       |

---

---

## Locators (Week 1 Day 3)

Sources: [Locators](https://playwright.dev/docs/locators), [Best practices](https://playwright.dev/docs/best-practices#use-locators)

**1. What it is.** A locator is a description of how to find an element. It isn't the element itself. Playwright looks the element up fresh every time you use it, so the locator still works after the page re-renders.

**2. How it works on our page.** The sign-in HTML has a label with `for="email"` and the text "Email", then an input field with `id="email"`. The `for` and `id` match, so the browser links the label to the field, and the field's name becomes "Email". (Try it: click the word "Email" and the cursor jumps into the field.)

```ts
page.getByLabel('Email'); // returns the INPUT FIELD the label points to, not the label
```

Nothing is searched yet. The search happens when you act on it (`await ... .fill('user@test.com')`), and Playwright waits until the element is ready.

**3. Recommended order:** `getByRole` → `getByLabel` → `getByText` → `getByPlaceholder` / `getByAltText` / `getByTitle` → `getByTestId` last.

- The user-facing ones find things the way a user does, by what's on screen. If the label breaks, the test fails, and that's a real bug a user would hit.
- They check accessibility for free: an input field with no label has no `getByLabel`.
- Playwright's docs: role locators for interactive elements (button, link, input); text locators for plain text (div, span, p).
- `getByPlaceholder` is weaker than `getByLabel`: placeholder text disappears as soon as you type.

**4. Other ways, and why not:**

- ✘ `page.locator('#email')` (CSS id): breaks if a developer renames the id; users never see ids.
  ✔ `page.getByLabel('Email')`
- ✘ `page.locator('//form/input[1]')` (XPath by position): breaks if anything is added above it.
  ✔ `page.getByLabel('Email')`
- `getByTestId('signin-email-input')`: not wrong, just second best. Docs call test IDs "the most resilient" but "not user facing". It never breaks on text changes, but it also passes when the label is missing or wrong, so it hides a bug a user would notice.
- Pick locator / codegen suggest test IDs when the page has `data-testid`. That's the tool's preference, not our rule. Always review what they generate.

**5. When a test ID is fine:** no stable user-facing handle, e.g. an icon with no text, a chart, or text that changes every time.

**6. Interview answer:** "I use user-facing locators first, getByRole and getByLabel, because they find elements the way a user does and fail when something a user relies on breaks. I fall back to test IDs only when there's no stable visible text or role, and I avoid CSS and XPath tied to page structure."

**C# / Selenium:** like `By` + `FindElement`, but nothing is searched until you act, it re-searches every time, and it waits automatically.

**Advanced, later:** filtering (`locator.filter()`). Chaining (one locator inside another) is already used: `page.getByRole('main').getByText(...)`.

### The locators we chose for sign-in, and why

| Element        | ✔ We use                                        | Why not the others                                                                                                                                                                          |
| -------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email field    | `page.getByLabel('Email')`                      | `getByRole('textbox', { name: 'Email' })` also works, but we use getByLabel for both fields so they read the same. Test ID: not user-facing.                                                |
| Password field | `page.getByLabel('Password')`                   | Playwright also finds it as `getByRole('textbox', { name: 'Password' })` (see the role table). We use `getByLabel` for every form field: the Locators page recommends it for form controls. |
| Sign In button | `page.getByRole('button', { name: 'Sign In' })` | `getByText('Sign In')` matches the heading AND the button: 2 matches, so the test fails (strict mode). getByRole also checks it really is a button.                                         |

### Why not data-testid? Worked examples (Week 2 Day 2)

The question every team asks: "Test ids never break on a text change. Why not use them everywhere?" Short answer: **a test id checks an attribute users never see; a user-facing locator checks what the user actually gets.** The examples below show the difference on real HTML. Where our app has the element, the HTML is copied from `webapp/`; where it doesn't, the example is marked _(made up)_.

Each example: the HTML today → a realistic bad change (✘) → what each locator does.

**1. `getByRole`: a button becomes a clickable div** (`webapp/html/signin.html`, line 42)

```html
<!-- Today -->
<button type="submit" data-testid="signin-submit-button">Sign In</button>
<!-- ✘ After a "restyle" -->
<div class="btn" data-testid="signin-submit-button" onclick="submitForm()">
  Sign In
</div>
```

A `<button>` comes with role `button` (screen readers say "Sign In, button"), a Tab stop, Enter/Space to press, and form submit. A `<div>` has none of these: it still works with a mouse, but a keyboard or screen reader user can't use it.

| Locator                                           | On the ✘ HTML                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| ✔ `page.getByRole('button', { name: 'Sign In' })` | finds nothing (no role) → `click()` times out → **test fails, bug caught** |
| ✘ `page.getByTestId('signin-submit-button')`      | finds the div, click works → **test passes, bug ships**                    |

Same the other way: the text changes to "Log in" → ✔ fails (a user sees the change too), ✘ passes.

**2. `getByLabel`: the label is unlinked from its input field** (`webapp/html/signin.html`, lines 38–39)

```html
<!-- Today: for="email" matches id="email", so the field's name is "Email" -->
<label for="email">Email</label>
<input type="email" id="email" required data-testid="signin-email-input" />
<!-- ✘ Someone renames the id; the label now points at nothing -->
<label for="email">Email</label>
<input type="email" id="user-email" required data-testid="signin-email-input" />
```

Screen readers now announce "edit text" with no name, and clicking the word "Email" no longer puts the cursor in the field.
✔ `getByLabel('Email')` finds nothing → fails, bug caught. ✘ `getByTestId('signin-email-input')` → passes.

**3. `getByText`: wrong message shown** (`#signin-error` on the sign-in page)

```html
<!-- Today, after a wrong password -->
<div id="signin-error" ... data-testid="signin-error">
  Invalid email or password.
</div>
<!-- ✘ A bug shows the wrong text (or an empty box) -->
<div id="signin-error" ... data-testid="signin-error">undefined</div>
```

✔ `getByRole('main').getByText('Invalid email or password.')` → fails. ✘ `getByTestId('signin-error')` + `toBeVisible()` → passes (the box is there, the message is wrong).

**4. `getByPlaceholder`: the hint disappears** (`webapp/html/create-account.html`, line 40)

```html
<!-- Today -->
<input
  type="text"
  id="full-name"
  placeholder="Enter your full name"
  required
  data-testid="signup-fullname-input"
/>
<!-- ✘ Placeholder removed in a redesign; the user no longer sees what to type -->
<input
  type="text"
  id="full-name"
  required
  data-testid="signup-fullname-input"
/>
```

✔ `getByPlaceholder('Enter your full name')` → fails. ✘ test id → passes. (Prefer `getByLabel` when the field has a label: a placeholder disappears as soon as you type, so it's a weaker name.)

**5. `getByAltText`: an image loses its text alternative** (footer logo, built in `webapp/js/app.js`)

```html
<!-- Today -->
<img src="..." alt="Testing Playground logo" class="footer-logo" />
<!-- ✘ alt removed: screen readers read the file name, or nothing -->
<img src="..." class="footer-logo" data-testid="footer-logo" />
```

✔ `getByAltText('Testing Playground logo')` → fails. ✘ test id → passes.

**6. `getByTitle`: an icon's tooltip is lost** _(made up: our app has no `title` attributes)_

```html
<!-- Today -->
<span title="Topics explored" data-testid="explored-count">7</span>
<!-- ✘ title removed: hovering shows nothing, the number has no meaning -->
<span data-testid="explored-count">7</span>
```

✔ `getByTitle('Topics explored')` → fails. ✘ test id → passes.

**The pattern:** in every example the user-facing locator fails exactly when a real user would be hurt, and the test id passes. A test id only fails when someone deletes the test id.

#### What an accessible app gives the tests, and the team

- **Free accessibility checks.** Every passing `getByRole` / `getByLabel` / `getByAltText` proves something a screen reader or keyboard user relies on: the button is a real button, the field has a name, the image has a text alternative. A test id proves none of this.
- **No extra attributes to maintain.** If the app uses proper HTML (labels, buttons, headings, alt text), the locators already exist. Nobody adds, names, documents or keeps `data-testid` attributes in sync with the tests.
- **Tests read like the user's steps.** `getByRole('button', { name: 'Sign In' })` is what a manual tester writes in a test case. Easier to review, easier for a new person to read.
- **The same names serve everyone.** Screen readers, voice control ("click Sign In") and Playwright all use the accessible name. One correct name serves all three.
- **Legal duty.** UK service providers must make reasonable adjustments for disabled people under the [Equality Act 2010](https://www.gov.uk/guidance/meet-the-requirements-of-equality-and-accessibility-regulations); public sector websites must also meet WCAG 2.2 AA under the [Public Sector Bodies Accessibility Regulations 2018](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps). Companies selling into the EU also fall under the European Accessibility Act (applies from 28 June 2025). Tests that use the accessibility tree catch some of these failures early. (Checked 2026-11-17; not legal advice.)
- **The limit.** Role locators only check what a test touches. A full check of a page (contrast, missing labels on fields no test uses) needs an accessibility scanner: `@axe-core/playwright`, Week 10.

#### The honest counter-case: when a test id is the right choice

- **Text that changes on purpose:** an app translated into several languages, or copy the marketing team rewrites often. A text-based locator then breaks for no user-facing reason. (Middle ground: keep the role, change only the name per language.)
- **No stable user-facing handle:** a chart, a canvas, an icon with no text or label, a list row whose text is random data.
- **Two identical elements** that only differ by position, where chaining inside a region (`getByRole('main')...`) still can't tell them apart.
- **Cost of choosing test ids:** they don't catch broken labels, roles, text or alt text (examples above), and someone has to add and maintain them in the app.

#### How to answer when someone asks "why not just use data-testid?"

"Test ids are stable, but they only prove an attribute exists, one users never see. A role or label locator proves the user can actually find and use the element: if a button turns into a div, or a label stops pointing at its field, our test fails before a customer does. So I use user-facing locators first, and keep test ids for elements with no stable text or role, like charts or translated copy."

Docs: [Locators](https://playwright.dev/docs/locators), [Best practices: use locators](https://playwright.dev/docs/best-practices#use-locators).

---

## ARIA, roles and the accessibility tree (Week 1 Day 3)

Sources: [Locate by role](https://playwright.dev/docs/locators#locate-by-role), [Locate by label](https://playwright.dev/docs/locators#locate-by-label), W3C [ARIA in HTML](https://www.w3.org/TR/html-aria/) (which role each HTML tag gets)

**The accessibility tree.** The browser builds a second, simplified version of the page for screen readers. In it, every element has:

- a **role**: what it is to a user (button, link, heading, textbox, checkbox).
- a **name**: what it's called, usually its text or its label.

**ARIA** (Accessible Rich Internet Applications) is the web standard that defines those roles.

**Tag vs role.** The HTML tag is how the page is built; the role is what the user experiences. `getByRole` searches roles, not tags. The browser works the role out from the tag plus its attributes:

| HTML                                  | Role                              | What decides it                                                                                                                                                  |
| ------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `button` tag (any `type`)             | button                            | The tag. `type="submit"` only changes what a click does.                                                                                                         |
| `input type="text"` or `type="email"` | textbox                           | The input's `type`                                                                                                                                               |
| `input type="checkbox"`               | checkbox                          | The input's `type`                                                                                                                                               |
| `input type="submit"`                 | button                            | The input's `type`                                                                                                                                               |
| `input type="password"`               | textbox in Playwright (W3C: none) | The W3C table says "no role", but Playwright and Chrome treat it as a textbox, so `getByRole('textbox', { name: 'Password' })` works. We still use `getByLabel`. |
| `h1` to `h6`                          | heading                           | The tag                                                                                                                                                          |
| `a` with `href`                       | link                              | The tag                                                                                                                                                          |
| any element with `role="button"`      | button                            | An explicit `role` attribute overrides the tag                                                                                                                   |

**Where the name comes from:** a button's or link's text ("Sign In"); an input's label (`for`/`id`) or `aria-label`.

**See it yourself:** Pick locator, or Chrome DevTools → Elements → **Accessibility** tab, shows an element's role and name.

```ts
// ✘ Wrong: 'input' is a tag, not a role. This finds nothing.
page.getByRole('input', { name: 'Email' });
// ✔ Right: the role of an email input is 'textbox'.
page.getByRole('textbox', { name: 'Email' });
```

### Full table: which HTML elements have which role (Week 1 Day 4)

Source: W3C [ARIA in HTML](https://www.w3.org/TR/html-aria/) (the official mapping browsers follow). Playwright's `getByRole` uses these roles: [Locate by role](https://playwright.dev/docs/locators#locate-by-role).

**How to read it:** if an element's role is a real role (button, link, heading...), `getByRole('<role>', { name: '...' })` can find it. If the role is **generic** or **none**, `getByRole` has nothing useful to search for, so use the next locator in the list: `getByLabel` (form fields) or `getByText` (plain text).

**Things you click or type into**

| HTML                                                  | Role                               | Example in our app / note                                           |
| ----------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `button` (any `type`)                                 | button                             | Sign In: `getByRole('button', { name: 'Sign In' })`                 |
| `input type="submit"`, `type="button"`                | button                             |                                                                     |
| `a` **with** `href`                                   | link                               | Nav "Login": `getByRole('link', { name: 'Login' })`                 |
| `a` **without** `href`                                | generic                            | Not a link to a user. Use `getByText`.                              |
| `input type="text"`, `type="email"`, no `type` at all | textbox                            | Email field (we still use `getByLabel` for all form fields)         |
| `textarea`                                            | textbox                            |                                                                     |
| `input type="search"`                                 | searchbox                          |                                                                     |
| `input type="password"`                               | W3C: none. **Playwright: textbox** | See "Correction" below the tables. We use `getByLabel('Password')`. |
| `input type="checkbox"`                               | checkbox                           | Act with `check()` / `uncheck()`                                    |
| `input type="radio"`                                  | radio                              |                                                                     |
| `input type="range"`                                  | slider                             | Volcanic Worlds slider (Week 3)                                     |
| `input type="number"`                                 | spinbutton                         |                                                                     |
| `select` (normal drop-down)                           | combobox                           | Act with `selectOption()`                                           |
| `select multiple`                                     | listbox                            |                                                                     |
| `option`                                              | option                             |                                                                     |
| `details` / `summary`                                 | group / (varies)                   | `summary` has no fixed role: browsers differ                        |
| `dialog`                                              | dialog                             |                                                                     |

**Text and structure**

| HTML                       | Role                                     | Example in our app / note                                                    |
| -------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| `h1` to `h6`               | heading (level 1 to 6)                   | `getByRole('heading', { name: 'Choose a Topic' })`; add `level: 1` if needed |
| `p`                        | paragraph                                |                                                                              |
| `strong`                   | strong                                   |                                                                              |
| `img` with non-empty `alt` | img                                      | The `alt` text is its name. Or use `getByAltText`.                           |
| `img` with `alt=""`        | none                                     | Decorative: hidden from screen readers on purpose                            |
| `ul`, `ol`                 | list                                     |                                                                              |
| `li` (inside a list)       | listitem                                 |                                                                              |
| `table`, `tr`, `td`, `th`  | table, row, cell, columnheader/rowheader | Week 5 sort test                                                             |
| `progress`                 | progressbar                              |                                                                              |
| `label`                    | none                                     | It names a field; `getByLabel` returns the FIELD, not the label              |
| `div`, `span`              | **generic**                              | Sign-in error message (`div`): use `getByText('Invalid email or password.')` |

**Correction (Week 1 Day 4): password inputs.** On Day 3 we said a password input has no role, so `getByRole` can't find it. That was wrong for Playwright. The W3C table says "No corresponding role", but Playwright's own role engine (and Chrome) treat a password input as a **textbox**. Proof: the page snapshot in the Day 4 strict-mode error shows `textbox "Password"`, and `page.getByRole('textbox', { name: 'Password' })` finds exactly 1 element (checked in Playwright 1.63). So both work:

```ts
// ✔ Works: Playwright gives a password input the role textbox, named by its label.
page.getByRole('textbox', { name: 'Password' });
// ✔ What we use: same element; getByLabel is the Locators page's choice for form fields.
page.getByLabel('Password');
```

Lesson: the W3C table is the standard, but what Playwright actually sees is the page snapshot (error output, UI mode, `locator.ariaSnapshot()`). When they differ, trust what Playwright shows and test it.

**Page areas (landmarks)** — useful for scoping (narrowing a search to one part of the page):

| HTML      | Role          | Condition                                                                                  |
| --------- | ------------- | ------------------------------------------------------------------------------------------ |
| `main`    | main          | Always. Our pages wrap the content in `main`.                                              |
| `nav`     | navigation    | Always. Our pages have two, named by `aria-label`: "Main navigation", "Topics navigation". |
| `header`  | banner        | Only when NOT inside `article`, `aside`, `main`, `nav` or `section`; else generic          |
| `footer`  | contentinfo   | Same condition as `header`                                                                 |
| `aside`   | complementary |                                                                                            |
| `article` | article       |                                                                                            |
| `form`    | form          | Only counts as a landmark when it has a name (e.g. `aria-label`). Ours has none.           |
| `section` | region        | Only with a name; otherwise generic                                                        |

**Attributes that change things**

- `role="..."` on any element **overrides** the tag. Example: a `div role="button"` is a button; a `div role="alert"` is an alert. Common ones: `alert`, `status`, `dialog`, `tab`, `tablist`, `tabpanel`.
- `aria-label="..."` gives an element a **name** (it does not change the role). Example: `nav aria-label="Main navigation"` → `getByRole('navigation', { name: 'Main navigation' })`.
- `aria-live="polite"` gives **no role**. It only tells a screen reader "read out new text that appears here". That's why the sign-in error `div` (which has `aria-live`) is still generic.

```ts
// ✘ Wrong: 'div' is a tag, and a div's role is generic. This finds nothing useful.
page.getByRole('div', { name: 'Invalid email or password.' });
// ✔ Right: plain text in a div -> getByText (Locators page: "We recommend using text
//   locators to find non interactive elements like div, span, p").
page.getByText('Invalid email or password.');
```

**How to find roles on ANY app (Week 1 Day 4):**

1. Chrome DevTools → Elements → right-click → Inspect → **Accessibility** tab: "Computed Properties" shows Role and Name. Tick **"Enable full-page accessibility tree"**, then the button at the top of the Elements panel switches the whole page to a role view (landmarks, buttons, links). Start here on an unfamiliar app.
2. Playwright **Pick locator** (UI mode or VS Code Testing panel): hover to get a suggested locator. It prefers test ids if the page has them, so treat it as a hint.
3. The **page snapshot** in `test-results/<test>/error-context.md` after a failure: exactly what `getByRole` sees. Indentation = what's inside what.
   Catch: Chrome's tree shows our unnamed `form` as `form ""`, but Playwright's `getByRole('form')` finds 0 (it needs a name, e.g. `aria-label`; tested Day 4: unnamed 0, named 1). Chrome's tree is for exploring; Playwright's page snapshot is the final word. "Ignored" rows in Chrome = elements with no meaning to users (layout divs).
4. W3C [ARIA in HTML](https://www.w3.org/TR/html-aria/) for the rules. When it disagrees with the browser (password inputs), trust the browser and Playwright.

**Interview line:** "getByRole finds elements by their accessibility role and name, the same information a screen reader uses, so the test sees the page the way users and assistive tech do. The role comes from the tag and its attributes, for example an email input is a textbox. For form fields we prefer getByLabel, because the label is what the user reads next to the field."

---

## TypeScript basics used in SignInPage and the first spec (Week 1 Day 3)

Sources: [TypeScript handbook: Everyday types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html), [Classes](https://www.typescriptlang.org/docs/handbook/2/classes.html), [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html)

### Types and type annotations

**What it is.** A _type_ describes what kind of value something is: text (`string`), a number (`number`), true/false (`boolean`), or something Playwright defines (`Page`, `Locator`). A _type annotation_ is the `: something` after a name, which tells TypeScript what that name must hold.

```ts
email: string          // email must be text
readonly emailInput: Locator   // emailInput must hold a Locator
```

**Why.** `tsc` (`npm run typecheck`) checks every annotation before the test runs, so a mistake fails in seconds with a clear message, not halfway through a browser run.

```ts
// ✘ Wrong: a number where text is expected. tsc: Argument of type 'number' is not assignable to parameter of type 'string'.
await signInPage.signIn(123, 'Password123');
// ✔ Right
await signInPage.signIn('user@test.com', 'Password123');
```

### `const`

**What it is.** `const` creates a named value (a _variable_) that can't be pointed at something else later.

```ts
const signInPage = new SignInPage(page); // signInPage now names this test's page object
```

- ✘ `signInPage = new SignInPage(otherPage);` later in the test: tsc error, because `const` can't be reassigned.
- `let` is the alternative, for a value that must change (e.g. a counter). Use `const` by default; it tells the reader "this never changes". `var` is the old way: never use it.
- **C#:** `let` ≈ `var`; `const` ≈ a `readonly` local. **Watch out:** `const` stops you reassigning the name, not changing what's inside: a `const` array can still be pushed to.

### `import`, `export` and `import type`

**What it is.** Each `.ts` file is a _module_: its names are private unless it **exports** them. Another file **imports** them to use them.

```ts
// SignInPage.ts
export class SignInPage { ... }            // allow other files to use SignInPage

// sign-in.spec.ts
import { SignInPage } from '../../pages/SignInPage';   // use it here
```

- The path is relative to the file doing the importing: `..` = up one folder. From `tests/specs/sign-in/` two `..` reach `tests/`, then `pages/SignInPage`. No `.ts` at the end.
- ✘ Forget `export` → the spec's import fails: `Module has no exported member 'SignInPage'`.

**Normal import vs `import type`.** Some things you import are **code that runs** (functions like `test` and `expect`: they do something when the test runs). Some are **only types** (`Page`, `Locator`: labels TypeScript uses to check your code; they don't exist when the test runs).

```ts
import { test, expect } from '@playwright/test'; // real code: test() and expect() run
import type { Locator, Page } from '@playwright/test'; // labels only: used in `: Page`, `: Locator`
```

**Simple test:** look at how the name is used in the file.

| How the name is used                 | Example                             | Import with   |
| ------------------------------------ | ----------------------------------- | ------------- |
| Only after a colon (a label for tsc) | `page: Page`, `emailInput: Locator` | `import type` |
| Run with brackets (does something)   | `test(...)`, `expect(...)`          | `import`      |

A type is like a column type in a test-case spreadsheet: a "Date" column only accepts dates. `Page` = "a browser tab", `Locator` = "a way to find an element".

**Labels vs real objects.** The _words_ `Page` and `Locator` are labels and never run. The real page Playwright hands the test, and the locators built from it, do all the work (`this.page.goto(...)`, `this.emailInput.fill(...)`). Also: Playwright does **not** type-check when running tests; it deletes the labels and runs. That's why `npm run typecheck` is a separate step, run before the tests.

When the test runs, TypeScript strips all types out first (the browser and Node only understand JavaScript). An `import type` line is removed completely, which tells the reader: "nothing from this line runs; it's only for checking." A plain `import` of `Page` would also work; `import type` just states the intent exactly.

### Classes, objects, properties, constructors and methods

**What it is.** A **class** is a blueprint. An **object** is one thing built from the blueprint with `new`. Our blueprint is `SignInPage`; each test builds its own object:

```ts
const signInPage = new SignInPage(page);
```

Inside a class:

| Part            | What it is                                                                | In SignInPage                                         |
| --------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Property**    | A named value stored on the object                                        | `emailInput`, `passwordInput`, `signInButton`, `page` |
| **Constructor** | Code that runs once, when `new` builds the object; sets up the properties | `constructor(private readonly page: Page) { ... }`    |
| **Method**      | A function that belongs to the object; you call it with a dot             | `goto()`, `signIn(email, password)`                   |
| **`this`**      | "This object", used inside the class to reach its own properties          | `this.emailInput.fill(email)`                         |

**Modifiers on properties:**

- `readonly`: can be set in the constructor, then never replaced. ✘ `signInPage.emailInput = page.getByLabel('Name')` → tsc error.
- `private`: only code inside the class can use it. The spec can't write `signInPage.page`; it uses the methods instead.
- No modifier (public): anyone can read it. Our locators are public so a spec can assert on them, e.g. `await expect(signInPage.signInButton).toBeEnabled()`.

**Parameter property** (the shortcut in our constructor):

```ts
// ✔ Short form (what we use): declares, stores and protects `page` in one line
constructor(private readonly page: Page) { ... }

// Same thing, long form:
private readonly page: Page;
constructor(page: Page) {
  this.page = page;
}
```

**C#:** the same idea as a C# class. **Watch out:** inside a class you must write `this.` to reach a property (`this.emailInput`), and `private readonly page: Page` in the constructor is TypeScript's shortcut for declaring and storing in one line.

**Interview line:** "A page object is a class: the constructor receives the Playwright page and builds readonly locators, and methods wrap user actions like signIn. Tests create one per test with new, so nothing is shared between tests."

### Promises, `async` and `await`

**Promise.** Not a method. A Promise is an object built into JavaScript that stands for "work that has started but may not have finished yet". Browser work takes time, so `page.goto('/html/signin.html')` starts loading the page and **immediately** returns a Promise. Later that Promise either finishes successfully (the page loaded) or fails with an error (e.g. the server is down).

**`await`.** Pause this code until that Promise finishes. If it failed, the test fails on that line, with that error.

**`async`.** A keyword on a function or method. It does two things:

1. It allows `await` inside. ✘ Using `await` in a method without `async` is an error: `'await' expressions are only allowed within async functions`.
2. It makes the method return a Promise automatically. So whoever calls it must `await` it too: `goto()` awaits `page.goto()`, and the test awaits `signInPage.goto()`.

`async` does **not** by itself make anything run in the background. The caller decides: with `await` the test waits; without `await` the test moves straight on to the next line (the flaky-test bug below).

**`Promise<void>`.** The return type of an async method: "returns a Promise that, when finished, carries no value". `void` = nothing to give back. `goto()` and `signIn()` just do work.
Compare a Playwright method that does give a value back:

```ts
const title = await page.title(); // page.title() returns Promise<string>; title = 'Sign In — Testing Playground'
```

```ts
// ✘ Wrong: no await. The next line starts while the page is still loading.
// Sometimes the page is fast enough (passes), sometimes not (fails) = flaky.
signInPage.goto();
await signInPage.signIn('user@test.com', 'Password123');

// ✔ Right: each step finishes before the next starts.
await signInPage.goto();
await signInPage.signIn('user@test.com', 'Password123');
```

Guardrail: ESLint's `no-floating-promises` reports any Promise you forget to await.

**C#:** `Promise<T>` ≈ `Task<T>`, `async`/`await` work the same way. **Watch out:** in C# a missed `await` usually gives a compiler warning; here it compiles silently and the test races ahead. That's why the lint rule matters.

**Interview line:** "Every Playwright action is asynchronous and returns a Promise, so every call is awaited; otherwise steps overlap and tests become flaky. Page object methods are async and typed Promise<void> because they perform actions without returning a value."

### Does `npm test` check types? (No.)

- **Which tool catches type mistakes:** TypeScript's checker, `tsc`, which you run with `npm run typecheck`. VS Code uses the same checker for its red underlines while you type.
- **`npm test` does not run it.** Playwright deletes the type labels and runs the test without checking them.
- So a type mistake still **runs**, and only fails if it breaks something while the test runs, with a less clear message. Example: `signInPage.signIn(123, 'Password123')`
  - `npm run typecheck` reports straight away: `Argument of type 'number' is not assignable to parameter of type 'string'.`
  - `npm test` (without typecheck) opens the browser, reaches `fill(123)`, and only then fails: `locator.fill: value: expected string, got number`.
- Some type mistakes don't break anything at run time, so the test passes and the mistake sits there unnoticed.
- Who removes the labels: **Playwright itself** (a converter built into `@playwright/test`). Docs: "Playwright will read them, transform to JavaScript and run" and "Playwright does not check the types... We recommend you run TypeScript compiler alongside Playwright." ([TypeScript in Playwright](https://playwright.dev/docs/test-typescript)). Checking is `tsc`, from the `typescript` package.
- That's why the order is format:check → lint → **typecheck** → test, and why CI will run typecheck too (Week 1 Day 4).

---

## Playwright test basics (Week 1 Day 3)

Sources: [Writing tests](https://playwright.dev/docs/writing-tests), [Assertions](https://playwright.dev/docs/test-assertions), [Fixtures](https://playwright.dev/docs/test-fixtures)

### `test`, `test.describe` and the `{ page }` fixture

```ts
test.describe('Sign in', () => {
  test('valid user reaches the dashboard', async ({ page }) => {
    // steps and assertions
  });
});
```

- `test('name', async ({ page }) => { ... })` defines one test: a **name** (say the expected outcome, so a failure reads like a bug report) and a **body** (an async function, so you can `await` inside).
- `test.describe('Sign in', ...)` groups related tests. The report shows "Sign in › valid user reaches the dashboard".
- `{ page }` asks Playwright for a **fixture**: something it prepares before the test and cleans up after. `page` is a fresh tab in a fresh, empty browser context (no cookies or storage from other tests). That's why each test is independent. Custom fixtures come in Week 2.
- `() => { ... }` is an **arrow function**: a short way to write a function. `async ({ page }) => { ... }` is a function that receives an object and pulls the `page` out of it. The three forms in full: [Arrow functions: three forms](#arrow-functions-three-forms).

### Assertions with `expect`

An **assertion** is a check: "this must be true, or the test fails". Playwright's **web-first** assertions retry until they pass or time out (5 seconds by default), so you never add waits.

```ts
await expect(page).toHaveURL('/html/dashboard.html'); // page address
await expect(
  page.getByRole('heading', { name: 'Choose a Topic' }),
).toBeVisible(); // element on screen
```

- Always `await` them: an un-awaited expect never actually waits or fails.
- `toHaveURL` with a string: the string is joined to `baseURL` (`http://localhost:3000`), and the full address must match exactly. Source: [toHaveURL](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-url).
- Why two assertions: the URL proves the redirect happened; the heading proves the user actually sees the dashboard. Either one alone could pass on a broken page.

```ts
// ✘ Wrong: reads the URL once, immediately; the redirect may not have happened yet = flaky.
expect(page.url()).toBe('http://localhost:3000/html/dashboard.html');
// ✔ Right: retries until it matches.
await expect(page).toHaveURL('/html/dashboard.html');
```

**C# / NUnit:** like `Assert.That`, except a web-first assertion **retries** until it passes or 5 seconds pass; `Assert` checks once.

**Regular expressions (for later).** `toHaveURL` also accepts a _pattern_ such as `/dashboard/` (between slashes) meaning "contains dashboard". Use one only when the URL varies (e.g. ends with `?id=123`). For a fixed address, the plain string is clearer.

### Checking the URL: wrong and right (Week 1 Day 5)

Source: [toHaveURL](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-url)

```ts
// ✘ Wrong: page.url without () is the method itself, and toHaveURL only works on a Page.
// npm run typecheck flags it.
await expect(page.url).toHaveURL('/html/dashboard.html');
// ✔ Right
await expect(page).toHaveURL('/html/dashboard.html');

// ✘ Wrong: the full address hard-coded. Breaks when baseURL changes (another port, a test server).
await expect(page).toHaveURL('http://localhost:3000/html/dashboard.html');
// ✔ Right: path only; baseURL is added for you.
await expect(page).toHaveURL('/html/dashboard.html');

// ✘ Wrong: too loose. Also passes on /html/dashboard-help.html or /html/signin.html?next=dashboard.
await expect(page).toHaveURL(/dashboard/);
// ✔ Right: exact path when the URL is fixed.
await expect(page).toHaveURL('/html/dashboard.html');
// ✔ Right: a regular expression only for a part that changes, e.g. an id.
// (Made-up URL: our app has no changing URLs so far.)
await expect(page).toHaveURL(/\/html\/task\.html\?id=\d+$/);

// ✘ Wrong: waitForURL then toHaveURL. The wait adds nothing; toHaveURL already waits.
await page.waitForURL('/html/dashboard.html');
await expect(page).toHaveURL('/html/dashboard.html');
// ✔ Right
await expect(page).toHaveURL('/html/dashboard.html');
```

- A string must match the **whole** URL, including any `?query`.
- The URL alone isn't proof: follow it with a check the user would see, e.g. the page heading.

### What actually retries? `await` vs web-first assertions (Week 1 Day 4)

Sources: [Assertions](https://playwright.dev/docs/test-assertions), [Best practices: web-first assertions](https://playwright.dev/docs/best-practices#use-web-first-assertions)

- **`await` never retries.** It only pauses until one Promise finishes, then carries on.
- **The retrying is done by the assertion** (`toBeVisible`, `toHaveText`, `toHaveURL`...), and only when `expect` is given a **Locator** (or the `page`). It searches the page, checks, and if the check fails it searches again, until it passes or 5 seconds have gone. Docs: "The following assertions will retry until the assertion passes, or the assertion timeout is reached." and "By default, the timeout for assertions is set to 5 seconds."
- If `expect` is given a plain value (a string, a number, `true`), there is nothing to search again, so `toBe` compares **once**. Docs: "using non-retrying assertions can lead to a flaky test."

**Where the `await` sits tells you what is waited for.** JavaScript works out what's inside brackets first (like `(2 + 3) * 4`).

```ts
// ✘ The await is INSIDE expect's brackets. Order:
//   1. textContent() waits until the error element exists, then reads its text ONCE.
//      Our error div is in the HTML from page load, empty, so an early read gives ''.
//   2. expect('') receives a fixed string, not a Locator.
//   3. toBe compares '' with the expected text once -> fails. No second try.
expect(await page.getByText('Invalid email or password.').textContent()).toBe(
  'Invalid email or password.',
);

// ✔ The await is at the FRONT. Order:
//   1. expect(...) receives the Locator (nothing searched yet).
//   2. toBeVisible() searches and re-checks for up to 5 seconds.
//   3. The await at the front waits for all that re-checking to finish.
await expect(page.getByText('Invalid email or password.')).toBeVisible();
```

Honest note: on our fast app the ✘ version would probably pass most runs. That's the danger: it passes on your PC and fails now and then in CI, where the machine is slower.

**Interview line:** "`await` just waits for a Promise to finish. The retrying comes from web-first assertions like `toBeVisible`, which re-query the locator until the check passes or the timeout runs out."

### How a spec checks something that a page object finds: 4 options (Week 1 Day 4)

Decision for this repo: **option 4**. Rule in [../architecture.md](../architecture.md#page-objects). Example: the sign-in error message.

**1. A method returns the text; the spec compares it with `toBe`. ✘ Rejected: flaky.**

```ts
// SignInPage.ts
async getErrorText(): Promise<string | null> {
  return await this.errorMessage.textContent(); // reads the text ONCE, right now
}
// sign-in.spec.ts
expect(await signInPage.getErrorText()).toBe('Invalid email or password.');
```

`textContent()` reads once, with no retry (see "What actually retries?" above). If the error appears a moment after the click, the test fails some of the time. The Best practices page names this exact shape as the bad example:
✘ `expect(await page.getByText('welcome').isVisible()).toBe(true);`
✔ `await expect(page.getByText('welcome')).toBeVisible();`

**2. The `expect` goes inside the page object. ✘ Not in this repo.**

```ts
// SignInPage.ts
async expectErrorVisible(): Promise<void> {
  await expect(this.errorMessage).toBeVisible();
}
// sign-in.spec.ts
await signInPage.expectErrorVisible();
```

It retries, so it isn't flaky. But it breaks our rule "every `expect` lives in the spec", and the spec no longer shows what is checked. Martin Fowler's [PageObject](https://martinfowler.com/bliki/PageObject.html) article also says page objects should not make assertions themselves. Some workplaces use this style; it isn't wrong there, but it hides the checks.

**3. A method that returns the locator. ✘ More code, same result.**

```ts
// SignInPage.ts
getErrorMessage(): Locator {
  return this.errorMessage;
}
// sign-in.spec.ts
await expect(signInPage.getErrorMessage()).toBeVisible();
```

Behaves exactly like option 4 but adds a method that does nothing extra. Over-engineering.

**4. A `readonly` Locator property on the page object; the spec checks it. ✔ What we do.**

```ts
// SignInPage.ts
readonly errorMessage: Locator;
this.errorMessage = page.getByText('Invalid email or password.'); // in the constructor
// sign-in.spec.ts
await expect(signInPage.errorMessage).toBeVisible();
```

- Web-first: retries, not flaky.
- The locator lives in one place, the page object.
- The check is visible in the spec.
- Playwright's own [Page object models](https://playwright.dev/docs/pom) example does exactly this: `readonly tocList: Locator` in the page object, and `await expect(playwrightDev.tocList).toHaveText([...])` in the test.

**Why `getByText` for the error:** the error is a `div` (role generic, see the role table), not a form field. [Locators](https://playwright.dev/docs/locators#locate-by-text): "We recommend using text locators to find non interactive elements like div, span, p". Test ids only "when you can't locate by role or text".

**Nuance:** the expected wording now sits inside the locator in the page object, not in the spec. Fine for one fixed message. When a page can show several different errors (Create Account, Week 3), a team usually locates the error area once and checks the wording in the spec with `toHaveText(...)`.

**Interview line:** "Page objects expose locators as readonly properties and the spec asserts on them with web-first assertions, so the checks retry and stay visible in the test. Methods that return text break retrying, and assertions inside page objects hide what the test checks."

### What are `Page` and `Locator` behind the scenes? (short version; full "interfaces" lesson later)

- In the code we import, `Page` and `Locator` are TypeScript **interfaces**: a _description_ of an object (a list of what it has and can do), not the object itself.
- The things they can do are **methods**: `page.goto()`, `page.getByLabel()`, `locator.fill()`, `locator.click()`.
- Playwright's own real classes build the actual objects. A test never writes `new Page()`; Playwright creates the page and hands it over through `{ page }`.
- Because an interface is only a description, nothing from it runs, which is why `import type` works.
- The docs call them "class: Page" / "class: Locator" in the [API reference](https://playwright.dev/docs/api/class-page): look up every method there.
- See it yourself: Ctrl+click `Locator` in VS Code to open `export interface Locator` in Playwright's type file.

## Fixtures (Week 2 Day 1)

Docs: https://playwright.dev/docs/test-fixtures

1. **What / problem:** `{ page }` is already a fixture: Playwright builds it before the test, hands it in by name, throws it away after. Custom fixtures do the same for our page objects, so specs ask for `{ homePage }` instead of writing `new HomePage(page)` in every test.
2. **How (our app):**

```ts
import { test as base } from '@playwright/test'; // Playwright's test, renamed base (we export our own test)
import { HomePage } from '../pages/HomePage';

type Fixtures = { homePage: HomePage }; // type alias: fixture name -> type of its value

export const test = base.extend<Fixtures>({
  // new test = base + our fixtures; <Fixtures> = generic, tells TS the types
  homePage: async ({ page }, use) => {
    // fixture function: may ask for other fixtures; gets use()
    await use(new HomePage(page)); // hand the value to the test; returns when the test ends (cleanup after)
  },
});

export { expect } from '@playwright/test'; // specs import test AND expect from one place
```

Spec: `import { test, expect } from '../../fixtures';` then `test('...', async ({ homePage }) => { ... })`.
On demand: only fixtures a test names are built ("setup only the ones needed by your test and nothing else"). 3. **Recommended:** one fixture per page object in `tests/fixtures/index.ts`; specs never use `new`. 4. **Alternatives (not used):**

- ✘ `const homePage = new HomePage(page);` in every test -> repeated, every spec imports every page object.
  ✔ `async ({ homePage }) => { ... }`
- ✘ `let homePage: HomePage; test.beforeEach(({ page }) => { homePage = new HomePage(page); });` -> reassignable `let`, built even when unused, not shareable across files.
  ✔ fixture in `tests/fixtures/index.ts`
- ✘ `class BaseTest` / `class HomePage extends BasePage` -> inheritance pulls everything in; breaks "composition, no base classes".

5. **When OK:** `beforeEach` for a shared STEP in one file (e.g. `await homePage.goto()`); `new` in a throwaway experiment.
6. **Interview:** "Fixtures are Playwright's dependency injection: each test names what it needs, Playwright builds it before and cleans up after, only for tests that ask. We expose every page object as a fixture with test.extend, so specs never construct anything and setup lives in one file."

- **Scope** (Week 2 Day 5): test scope (the default, all of ours): built fresh for each test that asks for it, thrown away after. Worker scope (`[fn, { scope: 'worker' }]`): built once per worker (one of the parallel processes running tests) and shared by its tests; only for things that don't hold a tab, e.g. one test account per worker. Page objects can't be worker-scoped: they're built from `page`, which is per test. [Docs](https://playwright.dev/docs/test-fixtures#worker-scoped-fixtures)
- **Later:** `{ auto: true }` (Week 8), fixture options, `mergeTests`.

### Fixtures: questions that came up

- **What is JS, TS, Playwright or ours in the fixtures file?** Walked through word by word in [walkthroughs.md](walkthroughs.md#fixtures). Summary: [PW] `test`, `extend`, `page`, `expect`, the `use` function, the fixtures idea. [TS] `type`, `: HomePage`, `<Fixtures>`. [JS] `import`, `as`, `export`, `const`, `async`, `await`, `=>`, `new`, `{ }` picking. [OURS] `base`, `Fixtures`, `homePage`..., the input name `use`, our `test`.
- **What is a type?** A description of what a value must look like. It never runs; `npm run typecheck` and VS Code check it. `Fixtures` is a type WE made: one object with 5 properties, each holding a specific page object. The name `Fixtures` can be anything; the property names (`homePage`...) are what specs write, so renaming them changes the specs.
  - ✘ `homePage: async ({ page }, use) => { await use(new SignInPage(page)); }` → ✔ `use(new HomePage(page))`
  - ✘ `async ({ homePge })` or `homePage.navBar.opnSignIn()` → ✔ `async ({ homePage })`, `homePage.navBar.openSignIn()`
- **Is `use` a Playwright function?** The FUNCTION is Playwright's (handed in as the 2nd input). The NAME `use` is ours, chosen by position (`giveToTest` would work the same). `page` inside `{ }` can NOT be renamed: braces pick by name (✘ `({ tab }, use)` → ✔ `({ page }, use)`).
- **Who writes it and who calls it?** `async ({ page }, use) => { ... }` is a function WE write. `({ page }, use)` are its inputs (parameters), not a function. Playwright CALLS it and supplies the two values. Same as a test body `async ({ signInPage }) => { ... }`.
- **Anonymous functions.** The fixture function and every test body are nameless arrow functions. Playwright finds the fixture one by its property name (`homePage:`) and the test one because we hand it to `test()`. Named functions (methods like `goto()`) are ones WE call later.
- **Function vs method.** A function is called on its own (`test(...)`, `expect(...)`); a method is called on an object with a dot (`signInPage.goto()`). `test` also carries methods: `test.describe`, `test.extend`. `expect(x)` returns an object; `.toBeVisible()` is a method on it.
- **More inputs?** Inside `{ }`, pick any existing fixture by name (`({ page, homePage }, use)`); an unknown name fails `npm run typecheck`. Slots after `{ }` are fixed by position: fixtures object, `use`, `testInfo`.
- **Another function in a fixture?** Not as an input (Playwright fills the slots). Yes inside the body: before `use` = setup, after `use` = cleanup. Or as another fixture. A fixture body only does what EVERY test using it needs (`goto()` stays in the test).
- **C# / SpecFlow:** fixtures are like SpecFlow hooks plus context injection, except each one is built only for tests that name it, and cleaned up after each test.

## Components and composition (Week 2 Day 1)

Docs: [Page object models](https://playwright.dev/docs/pom). Plan rule: composition over inheritance.

1. **What / problem:** the Main navigation is on every page. If its locators live in `HomePage`, the next page object that needs them copies them, and every copy must be fixed when the nav changes. A **component** is a small class for one part of the page that several pages share (`tests/components/NavBar.ts`).
2. **How (our app):** the page object HAS the component as a property and builds it in its own constructor:
   ```ts
   export class HomePage {
     readonly navBar: NavBar;
     constructor(private readonly page: Page) {
       this.navBar = new NavBar(page); // composition: HomePage HAS a NavBar
     }
   }
   // spec: await homePage.navBar.openSignIn();
   ```
   NavBar takes `page` as a plain input and does not store it: no NavBar method uses `this.page`.
3. **Recommended:** one component per shared part; page objects include only the parts they really have; the page object builds it, so the fixture stays `new HomePage(page)`.
4. **Alternatives (not used):**
   - ✘ `class HomePage extends BasePage` (inheritance, "is a"): every page gets everything in the base class, nav or not; only one parent class allowed. ✔ `readonly navBar: NavBar` (composition, "has a").
   - ✘ `constructor(private readonly page: Page, navBar: NavBar)` (passed in from outside, "dependency injection"): the fixture must become `new HomePage(page, new NavBar(page))`. Useful only when the caller must choose WHICH object goes in. ✔ build it inside.
   - ✘ copy the nav locators into every page object.
5. **When OK:** passing a component in is fine when different callers need different versions (e.g. a fake in a unit test).
6. **Interview:** "Shared parts of the UI are components that page objects include as properties, composition instead of a BasePage. Each page object only has the parts its screen really has, and a change to the nav is fixed in one class."

- **Naming:** components are PascalCase with no `Page` suffix (`NavBar`, not `NavBarPage`): `Page` means a whole screen you can `goto()`; a component is a part inside screens. Later component: `TopicLayout` (Week 3+).
- **Later:** components that take a root locator (`new Card(page.getByRole('article').nth(0))`) for repeated parts like list items.

## Checking a class, and the one CSS locator (Week 2 Day 1)

- **What the dark mode button does** (`webapp/js/app.js`): `document.documentElement.classList.toggle('dark-mode')`. Before: `<html lang="en">`; after: `<html lang="en" class="dark-mode">`. The app's CSS turns the page dark when it sees that class.
- **Locator:** `<html>` has no role, label or text, so no user-facing locator can find it. `page.locator('html')` = CSS selector by tag name. Allowed only when nothing user-facing exists ([Locators: CSS or XPath](https://playwright.dev/docs/locators#locate-by-css-or-xpath)). ✘ `page.locator('.primary-nav button')` (role + name exist) / ✔ `page.locator('html')`. Lives on the page object (`HomePage.htmlElement`), because specs hold no locators.
- **`locator()` itself** ([Locators: CSS or XPath](https://playwright.dev/docs/locators#locate-by-css-or-xpath)): a Playwright method on `page` (and on a Locator, for chaining) that finds elements by a **selector**, a text pattern. CSS by default; XPath also accepted (we never use it).
  - `page.locator('html')`: by tag name. `page.locator('#email')`: by id (`#`). `page.locator('.nav-icon-btn')`: by class (`.`). `page.locator('//button')`: XPath.
  - Returns a Locator, same as `getByRole`: `click()`, web-first `expect`, retries all work the same. Chaining: `this.mainNavigation.locator('button')` searches only inside the nav.
  - Why last resort: `getBy...` find elements the way a user sees them; `locator()` finds them by how the HTML is written, which breaks when a developer renames an id or class.
- **`toHaveClass` vs `toContainClass`** ([LocatorAssertions](https://playwright.dev/docs/api/class-locatorassertions)):
  - `toHaveClass('dark-mode')`: the WHOLE class attribute must be exactly `dark-mode`.
  - `toContainClass('dark-mode')` (Playwright 1.52+): `dark-mode` must be ONE OF the classes.
  - Example: `<html class="dark-mode large-text">` ✘ `toHaveClass('dark-mode')` fails / ✔ `toContainClass('dark-mode')` passes.
  - We use `toHaveClass` because `<html>` only ever has that one class today; if the app adds another, switch to `toContainClass`.
- **`toHaveCSS('color', 'rgb(…)')`** checks one computed style value. Not used: the class is what our app toggles, so `toHaveClass` checks the cause; exact colours are brittle.
- **Check the start state first:** `await expect(homePage.htmlElement).not.toHaveClass('dark-mode')` before the click. It proves the click is what adds the class. Without it, a page that STARTED dark (e.g. leftover `tp_dark_mode` in localStorage) plus a button that does nothing would still pass the last check. With it, the test fails at the first line and says why. (Alan caught that "would pass on a page that was already dark" alone is wrong: the toggle would make it light and the last check would fail.) Each test gets a fresh browser context (empty localStorage), so the page always starts light.
- **Finding role and name in Chrome:** right-click → Inspect → Accessibility tab → Computed properties: Role `button`, Name `"Toggle dark mode"` (from `aria-label`; the 🌙 contents are crossed out because aria-label wins). "Show accessibility tree" switches the Elements view to roles; turn it off to see HTML again.

## Auth and storage state (Week 2 Day 2)

Docs: [Authentication](https://playwright.dev/docs/auth), [Projects](https://playwright.dev/docs/test-projects).

### What we did today, and why (the short story)

1. **The problem.** The dashboard only shows the topic grid to a signed-in user. Every Playwright test starts in a new, empty **browser context** with a new tab in it. Empty for every app, sign-in or not: no cookies, no localStorage. In OUR app, empty means no `authToken`, so every test starts **signed out**. To test anything behind sign-in, each test would have to fill in the sign-in form first: slow, repeated in every test, and one sign-in bug would fail every test.
2. **The fix.** Sign in **once per run** (not once per test), before any chromium test starts, and save what the browser remembers about being signed in into a file. Then every test starts with that file loaded, so it starts signed in without touching the form.
3. **What we built:**
   - `tests/auth.setup.ts`: signs in through the form (our `SignInPage`), waits until the dashboard shows, then saves the file `playwright/.auth/user.json`.
   - `playwright.config.ts`: a new project `setup` that runs that file first; the `chromium` project loads the saved file into every test and depends on `setup`.
   - `sign-in.spec.ts`: its tests now start **signed out** on purpose (`test.use(...)`), because they test the form itself.
   - `DashboardPage`: `goto()` and `topicCards`.
   - `dashboard.spec.ts`: signed out → sent to sign in; signed in → sees 4 topic cards.
   - The saved file is **not** committed: `.gitignore` already lists `/playwright/.auth/` (line 156, added by the Playwright installer in Week 1). Proof: `git check-ignore -v playwright/.auth/user.json`.

### Words used here

- **Browser context** [PW]: the fresh, isolated browser profile Playwright gives each test. Its own cookies and localStorage, nothing shared with other tests. Like a new private window. The browser **program** is shared between the tests of one worker (starting it is slow); each test gets a new **context** (cheap) and a new tab (`page`) inside it. Docs: [Browser contexts](https://playwright.dev/docs/browser-contexts).
- **localStorage** [JS, browser]: small key/value storage a website keeps in the browser. Survives page reloads.
- **sessionStorage** [JS, browser]: the same, but cleared when the tab closes. Storage state does **not** save it.
- **Storage state** [PW]: a JSON file holding a context's cookies and localStorage. Saved with `page.context().storageState({ path })`, loaded with the `storageState` option. "Storage state" is **Playwright's** name (the method and the option), not the browser's. The folder `playwright/.auth/` and the file name `user.json` are **ours**, following the docs' example.
- **Project** [PW]: a named group of tests in `playwright.config.ts` with its own settings (`setup`, `chromium`).
- **Dependency** [PW]: `dependencies: ['setup']` = run the `setup` project first; if it fails, don't run this one.

### 1. What and why

Our app decides "signed in" by one value. On sign-in, `webapp/js/app.js` does:

```js
localStorage.setItem('authToken', 'mock-jwt-token-12345');
```

and the dashboard checks it (lines 882–884):

```js
if (!localStorage.getItem('authToken')) {
  showToast('⚠️ Please log in to access the dashboard.', 'error');
  window.location.href = 'signin.html?redirect=dashboard';
```

Every new browser context has empty localStorage → no `authToken` → signed out. Storage state lets us put `authToken` back into every context without using the form.

### 2. How it works in our app: one run, step by step

When you run `npm test`:

1. Playwright sees that `chromium` depends on `setup`, so it runs the **setup project first**. It only runs files ending in `.setup.ts` → `tests/auth.setup.ts`.
2. Setup signs in through the form, waits until the dashboard URL and heading appear, then **writes** `playwright/.auth/user.json` (it creates the file and folders itself). Its browser context then closes.
3. The **chromium project** starts. For **each** test, Playwright opens a new context and loads `user.json` into it, so `authToken` is already in localStorage.
4. Each test starts **signed in, but on a blank tab** (`about:blank`). Storage state restores what the browser remembers, not where it was. So the test still opens its page: `await dashboardPage.goto()`.
5. Tests that must start signed out override it: `test.use({ storageState: { cookies: [], origins: [] } })` = an empty state instead of the file.

What the saved file contains (ours, 2026-11-17):

```json
{
  "cookies": [],
  "origins": [
    {
      "origin": "http://localhost:3000",
      "localStorage": [
        { "name": "authToken", "value": "mock-jwt-token-12345" },
        { "name": "tp_streak_dates", "value": "[\"2026-11-17\"]" }
      ]
    }
  ]
}
```

- `cookies` is empty: our app uses none.
- All localStorage is saved, not just the token (`tp_streak_dates` came along).
- `tp_username` is missing: the app keeps it in **sessionStorage**, which storage state doesn't save. So signed-in tests won't see the user's name in the nav. No test needs it yet.

### 3. Recommended way

A **setup project** + `dependencies` + `storageState` in the config (what we did). The sign-in step shows in the HTML report and trace like any test, it can use our fixtures and page objects, and if sign-in breaks, setup fails once with a clear error instead of every test failing.

### 4. Alternatives, and what goes wrong

- ✘ **`globalSetup`** (older way): a plain script run before the tests. No trace, no report entry, no fixtures, so harder to debug.
- ✘ **Sign in through the form in every test** (`beforeEach`): slow; one sign-in bug fails every test; the sign-in screen gets tested 50 times by accident.
- ✘ **Write `authToken` by hand** (hard-code the state in the config, or `addInitScript`): fastest, but never proves sign-in works. If the app changes how it stores the token, every test still passes while real users can't sign in.
- **Sign in through an API call**: the best option when the app has an auth API (faster than the form, still real). Ours has none.

### 5. When an alternative is OK

- **Form sign-in in the test itself:** when sign-in IS the feature under test, e.g. `sign-in.spec.ts`. Those tests start signed out and use the form.
- **API sign-in:** once an app has an auth endpoint.
- **One account per worker** (tests running in parallel each get their own account): when tests change server-side data for the user. Not needed here: our state is per browser.

### 6. Interview answer

"I sign in once in a setup project and save the browser's cookies and localStorage as storage state; every test project depends on it and starts already authenticated. That keeps tests fast and independent, and only the sign-in tests themselves go through the form, starting from an empty state."

**Advanced, later:** one state file per role (admin, user); one account per parallel worker; saving IndexedDB too (`storageState({ path, indexedDB: true })`).

**SpecFlow / Cucumber:** the closest is a hook that runs once before all tests: SpecFlow `[BeforeTestRun]`, Cucumber `BeforeAll`. You'd sign in there and save the cookies to a file. Differences: a hook isn't a test, so it has no report entry or trace; Playwright's `globalSetup` is the direct equivalent of those hooks, and the setup project goes one step further. `[BeforeScenario]` / `Before` is per scenario = `beforeEach` (sign in every test: the slow option). In Week 6, playwright-bdd scenarios run as Playwright tests, so they use this same setup project.

**C# / Selenium:** no built-in equivalent. You'd sign in in a `[BeforeScenario]` hook, or add cookies with `driver.Manage().Cookies.AddCookie(...)`. ⚠ Watch out: in Selenium you must open the site before setting cookies, and localStorage needs `ExecuteScript`. Playwright loads both into the context before the first page opens.

### Questions that came up (Week 2 Day 2)

- **If setup signs in, why keep the sign-in tests?** Setup **uses** sign-in; the spec **tests** it. Setup never tries a wrong password, so without `sign-in.spec.ts` nothing checks the error message. And if sign-in broke, setup would fail with "setup failed" and skip everything, not a named test saying which feature broke. Rule: test a feature through the UI once, in its own spec; every other test gets past it with storage state.
- **Why do the sign-in tests need `test.use(...)` now?** Since `chromium` loads `user.json`, every test starts signed in, including these. A real user isn't signed in when they sign in. If the app ever sent signed-in users away from the sign-in page, these tests would break for the wrong reason.
- **Why does the signed-in test still call `goto()`?** It starts signed in but on a blank tab. The sign-in that landed on the dashboard happened in setup's context, which closed after saving.
- **Signing out lands on `/html/signin.html`, so why does the test expect `?redirect=dashboard`?** Two different paths in the app. Sign out (`app.js` line 1173) → `signin.html`. The dashboard guard (line 884) → `signin.html?redirect=dashboard`. Our test opens the dashboard while signed out, so it hits the guard. The `?redirect` part proves the guard fired AND remembered where the user was going (after sign-in, lines 1242–1244 send them back).
- **Does "empty" mean only that `authToken` is missing?** No. Every new context is completely empty (no cookies, no localStorage) for any app. Missing `authToken` is what that means for OUR app: signed out.
- **Does setup run before each test?** No: once per run, before the chromium project starts. Every test then loads the same saved file into its own new context.
- **Is `setup` Playwright's `test`?** It's our `test` from `tests/fixtures`, which is Playwright's `test` extended with our fixtures (`base.extend` in `fixtures/index.ts`). So it has everything Playwright's has (`page`, `test.use`, `test.describe`) plus `signInPage`, `dashboardPage`. `as setup` only renames it in this file.
- **What if setup and the config name different files?** Setup WRITES the path in `authFile`; the config's `storageState` READS its path. If they differ (e.g. config says `playwright/.auth/admin.json`), setup passes but every chromium test fails before it starts with an error reading the storage state file (ENOENT: no such file or directory).
- **Who creates `user.json`?** Playwright, when setup's last line runs: `await page.context().storageState({ path: authFile })`. You never create it by hand.
- **Why `expect` before saving?** It makes setup wait until sign-in has really finished. Saving earlier could store a signed-out state; setup would pass and the dashboard tests would fail with a confusing error.
- **Why `.setup.ts` and not `-setup.ts`?** The setup project's `testMatch: /.*\.setup\.ts/` only matches names ending in `.setup.ts`. With a dash, setup silently doesn't run (we saw 6 tests instead of 7).
- **Why does the signed-out dashboard test sit in its own `describe`?** `test.use` applies to its group: the `describe` it's in, or the whole file if it's at the top. The describe keeps the empty state on the signed-out test only. ✘ With `test.use({ storageState: { cookies: [], origins: [] } })` at the top of `dashboard.spec.ts`, the signed-in test would also start signed out, be sent to sign in, and fail on `toHaveCount(4)`. (Week 2 Day 3)
- **Signed-in tests land on `signin.html?redirect=dashboard` (Week 2 Day 5 drill).** Stale `user.json`. localStorage belongs to one **origin** (scheme + host + port), so a file saved for `http://127.0.0.1:3000` gives nothing on `http://localhost:3000`. Normally setup rebuilds the file every run; `--no-deps` skips setup, so the old file is used. Fix: run without `--no-deps`. ✘ Not: sign in in every test, retries, waits, hand-editing or committing the file.

---

## Search, filtering and the loader (Week 2 Day 3)

What we built: dashboard search and clear tests, and "opening a topic shows a loader, then the topic". Our code line by line: [walkthroughs: Dashboard search and TopicLayout](walkthroughs.md#dashboard-search-and-topiclayout-week-2-day-3).

### Accessible name: where it comes from

The browser gives every element one **accessible name** (what a screen reader says). It checks these sources in order and takes the first that has a value:

`aria-labelledby` → `aria-label` → `<label>` → `title` → `placeholder`

- Our search box: `<input type="search" placeholder="Search topics..." aria-label="Search topics">`. The name is "Search topics" (from `aria-label`). DevTools → Accessibility crosses out the placeholder: it exists but was ignored, because a source higher in the list won. "Not specified" = the element doesn't have that source.
- Some roles never take their name from their text. A `status` element (our loader) only gets a name from `aria-label` / `aria-labelledby`, so `getByRole('status', { name: 'Loading...' })` finds nothing. Use `filter({ hasText })` instead (below).

**`getByLabel` matches `aria-label` too.** Playwright's getByLabel finds an input field by its `<label>`, by `aria-labelledby`, or by the `aria-label` attribute ([getByLabel](https://playwright.dev/docs/api/class-page#page-get-by-label)). So `getByLabel('Search topics')` works on our search box. We use `getByRole('searchbox', { name: 'Search topics' })`, because it also checks the role.

```ts
// ✘ A placeholder is a hint, not a name: it disappears when you type and screen readers may skip it.
page.getByPlaceholder('Search topics...');
// ✔ Role + accessible name, like a screen reader user finds it.
page.getByRole('searchbox', { name: 'Search topics' });
```

**What `aria-label` is for.** It's invisible on screen (no tooltip; `title` does that). Screen readers, voice control ("click Clear search") and tools that read the accessibility tree (Playwright's getByRole and getByLabel) use it.

- ✔ Use it when there is no visible text: our ✕ button is `aria-label="Clear search"`. Without it, a screen reader says just "button" and `getByRole('button', { name: 'Clear search' })` finds nothing.
- ✘ Don't put it on a button that already shows text: it replaces that text, so what the screen reader says no longer matches the screen.

### Heading levels

`<h1>` to `<h6>` rank headings in the page outline (`h1` = the page's main title). The browser turns `<hN>` into role `heading` with level N (DevTools: "Role: heading, Level: 1"). `getByRole('heading', { level: 1 })` matches the `h1` and never an `h3` ([level option](https://playwright.dev/docs/api/class-page#page-get-by-role-option-level)).

We use `level: 1` with no name in `TopicLayout`, because all 10 topic pages share it and each has a different title. The spec checks which title: `await expect(spaceExplorationPage.layout.heading).toHaveText('Space Exploration')`. A fixed name in the component would work for one topic only; on any other it would time out with "element not found" instead of "expected X, received Y".

### Filtering locators: `has` and `hasText`

`filter()` keeps only the elements, out of the ones a locator found, that pass a test ([Filtering locators](https://playwright.dev/docs/locators#filtering-locators)).

| Option            | Keeps the ones that...       | Our code                                                                           |
| ----------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| `has: <locator>`  | contain a matching element   | `this.topicCards.filter({ has: this.page.getByRole('heading', { name: title }) })` |
| `hasText: 'text'` | contain that text (any part) | `page.getByRole('status').filter({ hasText: 'Loading...' })`                       |

Why `openTopic` filters: a card's accessible name is **all** its text ("🚀 Space Exploration TECHNOLOGY ADVANCED 🏆 30pts What would happen... New"), and the header's "Topics navigation" has a link called "Space Exploration" too.

```ts
// ✘ Matches the header link AND the card: strict mode violation on click().
page.getByRole('link', { name: 'Space Exploration' });
// ✔ Only links inside <main> (the cards), then the one containing that heading.
this.topicCards.filter({
  has: this.page.getByRole('heading', { name: title }),
});
// ✔ Also fine: chain to the heading inside the card and click it (the click lands inside the link).
//   Shorter, but it returns the heading, not the card.
this.topicCards.getByRole('heading', { name: title });
```

**Reading the docs.** In Playwright's docs, `locator.filter()` means "call `filter` on **any** Locator": `locator` is a placeholder, not code to type. Likewise `page.goto()` is our `this.page.goto(...)`.

```ts
// ✘ Typed the placeholder: `locator` is a method on a Locator, so this has no `filter`.
this.topicCards.locator.filter({ ... });
// ✔
this.topicCards.filter({ ... });
```

A locator only **describes** what to find; nothing happens in the browser until you call an action (`click()`, `fill()`) or an assertion on it.

### Actions: `fill`, `clear`, `click`

- `fill(text)`: empties an input field and types the text in one go, firing the `input` event. Our dashboard filters on that event, so `fill` triggers the search.
- `clear()`: empties an **input field**. On a button it fails ("Element is not an input...").
- `click()`: what a user does to the ✕ button. `clearSearch()` clicks it.

Source: [Actions](https://playwright.dev/docs/input).

### Checking a list: `toHaveText([...])` vs `toContainText([...])`

`[ ... ]` is an **array** [JS]: a list of values in order. `['Space Exploration']` has one string; its type [TS] is `string[]`.

| Assertion on a locator that finds several elements | Checks                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `toHaveText(['A', 'B'])`                           | **exactly** 2 elements, in that order, each text **equal** to A, B                                |
| `toContainText(['A', 'B'])`                        | **some** elements contain A, then B, in order; extra elements allowed; part of the text is enough |
| `toHaveText('A')` (no array)                       | exactly **one** element; 2 matches = strict mode violation                                        |

Source: [toHaveText](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-text), [toContainText](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-contain-text).

Which **locator** you assert on decides which text is read: `topicCards` reads each whole card; `topicTitles` reads only each card's `<h3>`.

```ts
// ✘ Passes even if the search filtered NOTHING: Space Exploration is one of the 4 titles, extras are allowed.
await expect(dashboardPage.topicTitles).toContainText(['Space Exploration']);
// ✘ Reads the whole card: passes if "Space Exploration" appears in another card's description.
await expect(dashboardPage.topicCards).toContainText('Space Exploration');
// ✔ Exactly one card, and its title is exactly "Space Exploration".
await expect(dashboardPage.topicTitles).toHaveText(['Space Exploration']);
```

Search for part of a word in lower case (`'space'`): that's what users type, and it proves more than searching for the full title.

### Waiting for a loader: assertions, not waits

Opening a topic shows `<div role="status">...Loading...</div>` for about 1.2 s, then the topic. (The dashboard grid itself has no loader: it fades in 150 ms after loading `topics.json`, which `toHaveCount` already waits for.)

```ts
await dashboardPage.openTopic('Space Exploration');

await expect(spaceExplorationPage.layout.loadingSpinner).toBeVisible(); // re-checks until it shows
await expect(spaceExplorationPage.layout.loadingSpinner).toBeHidden(); // re-checks until it's gone (or not in the page)
await expect(spaceExplorationPage.layout.heading).toHaveText(
  'Space Exploration',
);
```

- `toBeHidden` **is** the wait: it moves on the moment the loader goes, and fails after 5 s if it never does (a stuck loader is a bug the test should catch). ([toBeHidden](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-be-hidden))
- ✘ `await page.waitForTimeout(1200)`: always waits 1.2 s, even when the app is faster, and fails when the app is slower.
- `await locator.waitFor({ state: 'hidden' })` [PW]: a pure wait with no check. Only where you must wait but not assert, e.g. inside a page-object method (page objects hold no `expect`). In specs use `toBeHidden()`.
- Strictly, the `toHaveText` line alone would also wait past the loader. `toBeHidden` is there to **prove** the loader goes away.

**C# / Selenium:** `new WebDriverWait(driver, TimeSpan.FromSeconds(5)).Until(ExpectedConditions.InvisibilityOfElementLocated(By.CssSelector(".loading-spinner")))`. Same polling idea, but you build it yourself and a timeout throws `WebDriverTimeoutException` without saying what you expected. ⚠ Watch out: Playwright has no global `ImplicitWait`; actions auto-wait for the element and assertions auto-retry.

**Interview line:** "I never sleep for a loader. I assert it becomes visible, then hidden, then assert the content; each web-first assertion retries until true, so the test is as fast as the app and fails clearly if the loader never goes away."

### Seeing a short-lived element

Loaders and toasts disappear in seconds. Ways to freeze or replay them (nothing in `webapp/` changes):

- **DevTools breakpoint (loader):** Sources → `Ctrl+P` `app.js` → `Ctrl+G` 977 (the `await simulateDelay(1200)` line right after the loader is added) → click the line number → reload. The page freezes with the loader on screen; inspect it in Elements. Remove the breakpoint and press F8 to resume. Nothing in `webapp/` changes.
- **F8 pause (toast, ~3 s):** DevTools open on Sources, form filled. Click the page's button, then straight away click blank space inside DevTools and press F8, all within ~3 s. F8 only works when focus is in DevTools. The page pauses at the next JavaScript (the timer that hides the toast), so the toast stays; "Paused in debugger" shows. F8 again resumes.
- **Reliable pause:** in the Console run `setTimeout(() => { debugger; }, 2000);`, then click the button within 2 s; the page freezes 2 s later. Or set a breakpoint on the `showToast(...)` line in `app.js` (Ctrl+F `showToast`) and step with F10.
- **Trace viewer:** `npx playwright test --trace on` (overrides the config's `trace` for this one run), then `npx playwright show-report` → the test → Traces → click a step → **After** tab = the page just after that step. "Pick locator" tries a locator on that snapshot; or open the snapshot in its own window and use F12.
- **Failure screenshots:** `screenshot: 'only-on-failure'` in the config (Week 3 Day 1) attaches the page at the moment of failure to the HTML report.

### Tests that survive content changes (for later)

Our tests use fixed titles ("Space Exploration"). That's right here: `topics.json` is in our repo, so a rename comes in a PR and a failing test is the right signal. In an app whose content comes from a CMS, teams **control the data** instead: mock the content response (`page.route`, Week 7) or seed a test environment with known content. Reading the data from the page at run time (search for whatever the first card is called) survives renames but is weaker and can pass for the wrong reason. Covered in Week 3 Day 2 (test data) and Week 7 (mocking).

---

## Tags and environment variables (Week 2 Day 3)

What we built: `@smoke` / `@regression` tags on every test, and `BASE_URL` read from a `.env` file. Rules: [architecture: Tags](../architecture.md#tags) and [Environment variables](../architecture.md#environment-variables). Our code line by line: [walkthroughs: Tags and BASE_URL](walkthroughs.md#tags-and-base_url-week-2-day-3-part-2).

### Tags

**What and why.** A tag is a label on a test, so a run can pick a group by name instead of by file. Two groups matter to us:

- **Smoke**: "is the app basically alive?". A few fast tests on the paths the app is useless without. Run on every PR (from Week 9), so feedback comes in seconds.
- **Regression**: every test. Run nightly (from Week 9), where time matters less than coverage.

**How, in our code** [PW]: a details object between the title and the function ([Tag tests](https://playwright.dev/docs/test-annotations#tag-tests)). Tags must start with `@`.

```ts
// On a describe: every test inside gets @regression.
test.describe('Sign in', { tag: '@regression' }, () => {
  // On a test: adds @smoke, so this test has both.
  test('valid user reaches the dashboard', { tag: '@smoke' }, async ({ ... }) => {
  // No tag of its own: it still has @regression from the describe.
  test('wrong password shows the error', async ({ signInPage }) => {
```

**Running a group** [PW]:

```powershell
npx playwright test --grep '@smoke'          # only tests whose title or tags match @smoke (+ setup)
npx playwright test --grep-invert '@smoke'   # everything EXCEPT @smoke
npx playwright test --grep '@smoke' --list   # show what would run, run nothing
npm run test:smoke                           # [OURS] the same as the first line, from package.json
```

- `--grep` is a regular expression matched against the test's full title **and** its tags. `"@fast|@slow"` = either tag.
- Tests picked by `--grep` still bring their **dependency projects**: `setup` runs first even though it has no tag ([Project dependencies](https://playwright.dev/docs/test-projects#dependencies)). `--no-deps` would skip it.

✘ / ✔ in PowerShell:

```powershell
npx playwright test --grep @smoke     # ✘ PowerShell reports: The variable '$smoke' cannot be retrieved because it has not been set.
npx playwright test --grep '@smoke'   # ✔ quoted: PowerShell passes the text @smoke to Playwright
```

In PowerShell `@name` means "splatting": pass the variable `$name` as arguments. Quotes make it plain text. Bash (CI) doesn't need them, but they work there too. npm scripts don't need them either: npm runs scripts with cmd.exe on Windows and sh on Linux.

**Recommended way.** `@regression` once per describe, `@smoke` on a handful of tests, chosen by "if only this test failed, would we block the merge?". Run smoke through `npm run test:smoke`.

**Alternatives, and what goes wrong:**

- Separate folders (`tests/smoke/`, `tests/regression/`): moving a file changes its category, and a test can't be in both.
- A Playwright project per group (`testMatch` on folders): the same problem, plus a duplicated project setup.
- The tag inside the title (`'valid user reaches the dashboard @smoke'`): the older style; it still works, but mixes the test's name with its label.
- `@regression` written on every test: easy to forget one, and that test silently drops out of the nightly run.

**When an alternative is OK.** Many teams don't use `@regression` at all: nightly simply runs everything with no `--grep`. The tag earns its place once some tests must be kept out of the nightly run (e.g. `@visual`).

**Interview answer.** "I tag a small, fast set of critical-path tests `@smoke` and run them with `--grep` on every pull request; the full regression suite runs nightly. Tags are set on the test or its describe block, so a test's group doesn't depend on which folder it lives in."

**Advanced, later:** tags for run types (`@visual`, `@slow`) excluded with `--grep-invert`; `grep` / `grepInvert` set per project in the config; annotations (`test.fail`, `test.fixme`) for known bugs.

**C# / Selenium / SpecFlow:** NUnit `[Category("Smoke")]` and `dotnet test --filter TestCategory=Smoke`; SpecFlow `@smoke` on a scenario or feature becomes the same category. ⚠ Watch out: SpecFlow's feature-level tag is inherited by scenarios like our describe-level tag, but `--grep` is a regular expression, not an exact category name: `--grep @smoke` would also match a tag called `@smoke-extra`.

### Environment variables and .env

**What and why.** An **environment variable** is a named value that the shell or CI gives to a program from outside the code. Node puts all of them in `process.env` [Node]. The app's address used to be written into the config; now it comes from `BASE_URL`, so the same tests can run against another address without editing code.

A **.env file** is a text file of `NAME=value` lines. The **dotenv** package [Node-npm] reads it into `process.env` when the config loads.

| File           | Committed?      | Read by code?             | Holds                                                    |
| -------------- | --------------- | ------------------------- | -------------------------------------------------------- |
| `.env`         | No (gitignored) | Yes, by `dotenv.config()` | Your values, later also secrets                          |
| `.env.example` | Yes             | No                        | Every variable name with a safe sample value, for others |

A newcomer runs `Copy-Item .env.example .env` once and edits their copy. Today `.env` is optional: every variable has a default.

**How it decides, in order:**

1. A variable already set in the shell or by CI (`$env:BASE_URL='http://localhost:3003'`). dotenv never overwrites a value that's already set.
2. `BASE_URL=` in `.env`, if it isn't empty.
3. The default in the config: `process.env.BASE_URL || 'http://localhost:3000'`.

In CI there is no `.env` (it's never committed) and the workflow sets no `BASE_URL`, so step 3 gives `http://localhost:3000`, the app `webServer` starts there.

```ts
baseURL: process.env.BASE_URL ?? 'http://localhost:3000',  // ✘ ?? only replaces undefined/null: BASE_URL= (empty) gives '' and every goto breaks
baseURL: process.env.BASE_URL || 'http://localhost:3000',  // ✔ || also replaces an empty string
```

`process.env.BASE_URL` has the type `string | undefined` [TS]: `undefined` when the variable isn't set anywhere.

**Recommended way.** Read variables only in `playwright.config.ts`, give each a safe default, commit `.env.example`, never `.env`. Secrets (later) get no default: the run should stop with a clear message if one is missing.

**Alternatives, and what goes wrong:**

- Hard-coded `baseURL: 'http://localhost:3000'`: simplest, no package, but changing the address means editing code, and everyone (CI too) is stuck with one value.
- Node's built-in `process.loadEnvFile('.env')` (Node 20.12+): no package, but it **throws** when `.env` is missing, so CI needs an extra check around it.
- `process.env` read inside tests or page objects: settings spread across files; one place (the config) is easier to find and to default.
- One config file per environment (`playwright.staging.config.ts`): duplicates the whole config for one changed value.

**When an alternative is OK.** Hard-coded is fine for one local app with one address, which was us until Week 2 Day 3.

**Interview answer.** "Environment-specific settings like the base URL come from environment variables, loaded from a gitignored .env locally and set by the pipeline in CI, with a safe default in the config. A committed .env.example documents every variable, so secrets never reach the repo."

**Advanced, later:** CI sets `BASE_URL` per job (Week 9); secrets from GitHub Actions secrets; validating required variables at config load; `webServer` skipped when `BASE_URL` points at a deployed app.

**C#:** `appsettings.json` + `appsettings.{Environment}.json` + environment variables through `IConfiguration`, or `.runsettings` parameters (`TestContext.Parameters`). ⚠ Watch out: in .NET, environment variables usually override the JSON files, like our order; but .NET has no `.env` convention built in, and `appsettings.json` is normally committed, so secrets go in user secrets instead.

---

## Create account form (Week 3 Day 1)

Our code: [walkthroughs: CreateAccountPage](walkthroughs.md#createaccountpage), [Toast](walkthroughs.md#toast), [create account spec](walkthroughs.md#create-account-spec).

### `Partial<T>` and `!== undefined`

1. **Kind / from:** a **utility type**, TypeScript-only (removed when the code runs).
2. **What:** `Partial<T>` builds a new type from `T` in which every property is optional, as if each had `?`. Each property's type gains `| undefined`.
3. **How (our code):**
   ```ts
   export type AccountDetails = { fullName: string; email: string; password: string; confirmPassword: string; acceptTerms: boolean };
   // Partial<AccountDetails> is { fullName?: string; email?: string; ...; acceptTerms?: boolean }

   async createAccount(details: Partial<AccountDetails>): Promise<void> {
     if (details.email !== undefined) {
       await this.emailInput.fill(details.email); // inside the if, email is string, not string | undefined
     }
     ...
   }
   // spec: createAccount({})  createAccount({ email: 'fred.test.com', acceptTerms: true, ... })
   ```
4. **Why the `if`:** `fill()` accepts only a `string`. Without the `if`, `npm run typecheck` reports `Argument of type 'string | undefined' is not assignable to parameter of type 'string'.` The `if` **narrows** the type to `string`. Left out = not touched.
5. **Gotchas:**
   - `''` is not `undefined`: `email: ''` IS filled (with nothing). That's how to test an empty field while the others are set.
   - ✘ `if (details.email)` / ✘ `if (details.acceptTerms)`: `''` and `false` are "falsy", so an empty string or `false` would be skipped. ✔ `!== undefined` skips only "left out".
   - **When not to use Partial:** if every field is always required, take `AccountDetails` itself, so a missing field is a type error.
6. **One object vs several optional parameters:** both need one `if` per field inside; the difference is at the call.
   ```ts
   // ✘ createAccount(undefined, 'fred.test.com', undefined, undefined, true)  order matters, placeholders, unreadable
   // ✔ createAccount({ email: 'fred.test.com', acceptTerms: true })            named, any left out, order free
   ```
   A new field doesn't break existing calls. `AccountDetails` is exported above the class; it moves to a shared types file when 2+ files use it.
7. **C#:** no built-in `Partial`; closest is an options class with nullable properties (`string? Email`). ⚠ Watch out: a left-out property in TS is `undefined`, not `null`; check `!== undefined`.

Docs: [Utility types: Partial](https://www.typescriptlang.org/docs/handbook/utility-types.html#partialtype), [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).

### `boolean` for a checkbox, and `setChecked`

- **`boolean`** [TS]: the type of JS `true` / `false`. A checkbox has two states; a boolean has two values. C# `bool`.
- **Data names the value, the page object names the element:**
  ```ts
  // AccountDetails (data)         CreateAccountPage (locator)
  acceptTerms: boolean;            readonly termsCheckbox: Locator;
  ```
  ✘ `termsCheckbox: string` (`'yes'` / `'no'`): any text compiles (`'Yes'`, `'y'`), and our first version ticked the box even for `'no'` because it only checked "was something given?". ✔ `acceptTerms: boolean`: `npm run typecheck` rejects `'yes'` (`Type 'string' is not assignable to type 'boolean'.`).
- **`setChecked(checked)`** [PW]: makes the box match the value: `true` → ticked, `false` → unticked. It clicks only if the state is wrong. `click()` just flips whatever it finds. `check()` / `uncheck()` = `setChecked(true)` / `setChecked(false)`.
  ```ts
  if (details.acceptTerms !== undefined) {
    await this.termsCheckbox.setChecked(details.acceptTerms); // true ticks, false unticks, left out = untouched
  }
  ```
- **In the spec, say `false`:** ✘ leaving `acceptTerms` out relies on the page starting unticked. ✔ `acceptTerms: false` states the condition the title names.
- **Selenium:** no `setChecked`; you write `if (box.Selected != wanted) box.Click();` yourself.

Docs: [setChecked](https://playwright.dev/docs/api/class-locator#locator-set-checked).

### Finding the field errors and the toast

The page after a failed submit (DevTools → Elements):

```html
<main>
  <form id="create-account-form" novalidate>
    <input type="email" id="new-email" ... />
    <span class="field-error" id="email-error" role="alert"
      >Please enter a valid email address</span
    >
    ... one span per field, empty until the app fills it
  </form>
</main>
<div id="toast-container">
  <div
    role="alert"
    data-testid="toast-notification"
    class="toast toast-success"
  >
    ✅ Account created successfully! ✕
  </div>
</div>
```

- **6 alerts:** 5 field-error spans inside `main` + the toast outside it. `page.getByRole('alert')` → `strict mode violation: getByRole('alert') resolved to 6 elements`. The accessibility tree hides empty or collapsed parts, so check the Elements tab too before assuming "only one".
- **An alert has no accessible name from its text** (DevTools → Accessibility: `Name: ""`). Like `status` (see [Accessible name](#accessible-name-where-it-comes-from)): `button`, `link`, `heading`, `checkbox` take their name from their text; `alert` and `status` don't. So ✘ `getByRole('alert', { name: 'Name must be at least 2 characters' })` → "element(s) not found".
- **Field errors:** fixed, unique text per field → ✔ `page.getByRole('main').getByText('Please enter a valid email address')`. Text in the locator, so the spec uses `toBeVisible()`.
- **Toast:** no user-facing locator is unique (6 alerts, no names), and the text must stay in the spec because `Toast` is shared. So ✔ `page.getByTestId('toast-notification')`. Rejected:
  - ✘ `.nth(5)` / `.last()`: depends on the order of elements in the HTML.
  - ✘ `.filter({ visible: true })`: works only while the field errors are empty.
  - ✘ `.filter({ hasText: 'Account created...' })` in the component: test text in a shared component; wrong on the Sign In page.
  - ✘ `page.locator('#toast-container')`: an HTML `id` is a **CSS selector**, ranked below test ids.
- **Test id vs HTML id:** `data-testid="..."` → `getByTestId()`, added for tests, survives design changes, ranked just above CSS. `id="..."` → `page.locator('#...')` = CSS, last. ⚠ Selenium: `By.Id` feels safe there; in Playwright it's just CSS.
- **Which assertion:** locator finds by text → `toBeVisible()`. Locator finds by role or test id → check the text: `toContainText('Account created successfully!')` (the toast also holds ✅ and the ✕ close button, so `toHaveText` would compare the whole text). ✘ `toContainClass` checks the `class` attribute, not the text.
- **Name it `message`, not `successMessage`:** the app calls `showToast(message, type)` about 20 times with `success`, `error` or `info` (sign-in error, dashboard guard, logout...). Same element, only the text changes; the spec decides which text is right.
- **Short-lived (~3 s):** a web-first assertion straight after the click catches it (it re-checks and passes the first time it's there). Check the toast before the URL: the redirect comes at 2 s.

Docs: [getByTestId](https://playwright.dev/docs/locators#locate-by-test-id), [toContainText](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-contain-text), [Strictness](https://playwright.dev/docs/locators#strictness).

### One invalid field per test

- Each validation test breaks **one** rule; every other field is valid. A pass or a failure then points at exactly one rule.
- ✘ Short-password test that still had `email: 'fred.test.com'` (copied from the email test): rejected for two reasons, so it can't prove the password rule alone stops it. ✔ `email: 'fred@test.com'`.
- The form has `novalidate`, so the browser's own checks (`required`, `type="email"`, `minlength="8"`) don't block the submit; only the app's messages appear. See [Native vs app validation](#native-vs-app-validation).
- Not covered on purpose: name shorter than 2 characters and "Passwords do not match" (same pattern; the name error is already checked in the empty-form test). A data-driven test covers every rule in one table in Week 6.
- **Interview line:** "Each validation test has one invalid field and everything else valid, so a failure names one rule. For many rules I'd use a data-driven test rather than copy the same test."

---

## Asking developers for accessible locators (Week 3 Day 1)

### 1. What and why

When no user-facing locator can find an element, first ask: **is something missing that a real user needs?** If yes, ask the developers for that accessibility fix. It helps screen-reader and keyboard users, and as a side effect gives you a role or label locator. Only when there is no genuine user need, use (or ask for) a test id.

- **Frame it as accessibility, not "QA needs it".** Accessibility fixes are cheap, help real users, and many companies must meet WCAG ([WCAG 4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)). "Make it easier for QA" competes with features and often loses.
- **Only ask for real fixes.** The first rule of ARIA: use a native HTML element with the meaning built in before adding ARIA attributes ([Using ARIA, rule 1](https://www.w3.org/TR/using-aria/#rule1)). A wrong `role` or a made-up `aria-label` makes the page worse for screen-reader users.

### 2. Good asks, with examples

Each: HTML before (✘), after (✔), and the locator it makes possible.

**a. A clickable `div` → a real button**

```html
<div class="btn" onclick="save()">Save</div>
<!-- ✘ role generic: no keyboard, screen reader says "Save" as plain text -->
<button type="button" onclick="save()">Save</button>
<!-- ✔ role button, name "Save", works with Tab + Enter -->
```

Locator: `getByRole('button', { name: 'Save' })`.

**b. An input with no label → a linked `<label>`**

```html
<span>Email</span><input id="email" />
<!-- ✘ no accessible name -->
<label for="email">Email</label><input id="email" type="email" />
<!-- ✔ name "Email"; clicking the label focuses the field -->
```

Locator: `getByLabel('Email')`. Our create account form already does this.

**c. An icon-only button → `aria-label`**

```html
<button>✕</button>
<!-- ✘ screen reader says "button" or "multiplication x" -->
<button aria-label="Clear search">✕</button>
<!-- ✔ name "Clear search" -->
```

Locator: `getByRole('button', { name: 'Clear search' })`. Our dashboard search already does this.

**d. An image with no `alt` → `alt` text**

```html
<img src="logo.png" />
<!-- ✘ screen reader reads the file name -->
<img src="logo.png" alt="Testing Playground logo" />
<!-- ✔ -->
```

Locator: `getByAltText('Testing Playground logo')` or `getByRole('img', { name: 'Testing Playground logo' })`. Our footer logo already has it. A purely decorative image gets `alt=""` (hidden from screen readers): then it correctly has no user-facing locator.

**e. An unnamed section → a named landmark** (our toast)

```html
<div id="toast-container">
  <!-- ✘ plain div, hidden from the accessibility tree -->
  <div id="toast-container" role="region" aria-label="Notifications">
    <!-- ✔ landmark "Notifications" -->
  </div>
</div>
```

Locator: `getByRole('region', { name: 'Notifications' }).getByRole('alert')`. A `region` only counts as a landmark when it has a name ([MDN: region role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/region_role), [APG: Landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/)).

**f. Two landmarks of the same kind → give each a name**

```html
<nav>...</nav>
<nav>...</nav>
<!-- ✘ "navigation", "navigation" -->
<nav aria-label="Main navigation">
  <nav aria-label="Topics navigation"><!-- ✔ --></nav>
</nav>
```

Locator: `getByRole('navigation', { name: 'Main navigation' })`. Our header already does this.

**g. An error not linked to its field → `aria-describedby`** (our field errors)

```html
<input id="new-email" type="email" />
<span id="email-error" role="alert">...</span>
<!-- ✘ the field doesn't know its error -->
<input
  id="new-email"
  type="email"
  aria-describedby="email-error"
  aria-invalid="true"
/>
<!-- ✔ -->
```

A screen reader then reads the error when the user focuses the field. Test: `await expect(createAccountPage.emailInput).toHaveAccessibleDescription('Please enter a valid email address')` ([toHaveAccessibleDescription](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-accessible-description), [MDN: aria-describedby](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby)).

### 3. Bad asks (use a test id instead)

```html
<button aria-label="qa-submit-btn">Create Account</button>
<!-- ✘ screen reader now says "qa-submit-btn", not what's on screen -->
<div role="button">Total: 5</div>
<!-- ✘ lies: it isn't clickable -->
<tr aria-label="row-17">
  ...
</tr>
<!-- ✘ invented names only to tell repeated rows apart -->
```

✔ For these, a test id (`data-testid`) is the honest choice: invisible to users, stable, made for tests. For repeated rows, first try filtering by their content (`filter({ hasText })`, `filter({ has })`).

### 4. Which locator each element can genuinely have

| Element                      | Locators it can have                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| button, link                 | `getByRole` + name (its text, or `aria-label` if icon-only)                                        |
| text input, select, textarea | `getByLabel`, `getByRole('textbox' / 'combobox', { name })`; `getByPlaceholder` only as a fallback |
| checkbox, radio              | `getByRole('checkbox' / 'radio', { name })`, `getByLabel`                                          |
| image                        | `getByAltText`, `getByRole('img', { name })`                                                       |
| heading                      | `getByRole('heading', { name, level })`                                                            |
| landmark (nav, main, region) | `getByRole(...)`, with `{ name }` when there are several                                           |
| alert, status                | `getByRole` to scope; no name from text, so find by text (`getByText`, `filter({ hasText })`)      |
| plain text (div, span, p)    | `getByText`                                                                                        |
| element with a tooltip       | `getByTitle`                                                                                       |

Pick the highest one in [Playwright's order](https://playwright.dev/docs/locators#quick-guide) that the element genuinely has; don't ask for one it shouldn't have.

### 5. How to ask

Small, one fix per ticket, with before/after. Example:

```
Title:   Label the toast notification area for screen readers
Type:    Accessibility improvement
Where:   every page, <div id="toast-container">
Problem: Screen-reader users can't find or identify notifications: the container is an unnamed div.
Fix:     <div id="toast-container" role="region" aria-label="Notifications">
Refs:    WAI-ARIA APG "Landmark regions"; MDN "ARIA: region role"; WCAG 4.1.2
Bonus:   automated tests can find toasts by role instead of a test id.
```

- Raise it early (design review, PR review), not as a blocker on your test.
- Until it ships, use the test id and leave a one-line comment linking the ticket.
- Accept "no" when there's no user benefit; that's when the test id stays.
- In this repo we never change `webapp/`, so this stays a note (Later list).

### 6. Interview answer

"When I can't find an element the way a user would, I first check whether it's an accessibility gap, like a missing label or a div acting as a button, and ask the developers for that fix, framed as accessibility. If there's no real user need, I use a test id rather than invent an `aria-label`, because a wrong label makes the page worse for screen-reader users."

**Advanced, later:** automated accessibility scans with `@axe-core/playwright` (Week 10) find many of these gaps for you.
**C# / Selenium:** same conversation; Selenium teams usually ask for `id`s. ⚠ Watch out: in Playwright an `id` is a CSS selector; ask for the accessibility fix first, then a `data-testid`.

More: [MDN: ARIA roles](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles), [APG: Providing accessible names and descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/), [Using ARIA](https://www.w3.org/TR/using-aria/).

---

## Test data (Week 3 Day 2)

Our code: [walkthroughs: create account spec](walkthroughs.md#create-account-spec). Decisions and trade-offs: [decision record 003](../decisions/003-test-data.md).

### Faker

- **What:** `@faker-js/faker` [NPM] generates realistic random values: `faker.person.fullName()`, `faker.internet.email()`, `faker.internet.password({ length: 12 })`. `faker` is an object; `faker.internet` is a group of methods inside it.
- **Why:** an app that saves data rejects the same email twice ("email already taken"), so fixed data fails on the second run or in parallel. Generated data is new every run.
- **Main alternative:** hand-written values: readable, but collide once data is stored, and copied blocks drift.
- **C#:** Bogus (`new Faker().Person.FullName`).
- Docs: [fakerjs.dev](https://fakerjs.dev/api/)

### A factory with overrides

A _factory_ [OURS] is a function that returns a fresh, valid object each time. The test passes only the field it wants different.

```ts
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

- `const password` once, so `confirmPassword` gets the **same** value (two `faker` calls would give two different passwords: "passwords don't match").
- `password,` is shorthand [JS] for `password: password`.
- `validAccount()` = all valid. `validAccount({ email: 'fred.test.com' })` = valid except the email.
- ✘ `createAccount(validAccount({}))` in the empty-form test: fills a full valid account, so no errors show. ✔ `createAccount({})`: fills nothing.
- Lives in the spec while one spec uses it; moves to `tests/test-data/` when a second spec needs it.
- **C#:** a test data builder, or a record with `with { ... }`.

### Spread `...`

1. **Kind:** spread syntax, a built-in symbol of the language (like `!==` or `=`).
2. **From:** JavaScript; it runs in the real code.
3. **Does:** unpacks an object's properties into a new object.
4. **Use:** `const x = { a: 1, b: 2, ...{ b: 9 } }` gives `{ a: 1, b: 9 }`. In our code: `...overrides` in `validAccount`.
5. **Gotchas:** the **last** property with a name wins, so `...overrides` must be last (✘ first: the random password replaces `'Pass12'` and the short-password test fails). Copies one level deep only.
6. **C#:** nearest is `record with { Password = "Pass12" }`; C# has no `...` for objects.
7. Docs: [MDN: spread syntax](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax)

### Default parameter `= {}`

- [JS] `overrides: Partial<AccountDetails> = {}`: if the caller passes nothing, `overrides` is `{}`. So `validAccount()` works.
- **C#:** `void M(int x = 0)`. Watch out: in JS the default can be any expression, not only a constant.
- Docs: [MDN: default parameters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters)

### Seed: repeatable "random" values

- `faker.seed(123)` [NPM]: the number is any value you pick; the same seed gives the same values every run. C#: `new Random(123)`.
- Seeded = failures repeat, but the data never changes (no more coverage than fixed data). Not seeded (ours) = new values every run, so a value-specific bug (`Seán O'Brien`) can appear; reproduce it by copying the values from the trace into overrides.

### Native vs app validation

- **Native** [HTML]: `required`, `type="email"`, `minlength="8"`. The browser blocks the submit and shows its own bubble. The bubble isn't in the page's HTML, so no locator finds it.
- **App** [the app's JS]: a script on the form's `submit` event writes messages into `<span role="alert" class="field-error">`. Normal elements: `getByText` finds them.
- Our form has `novalidate`: the browser doesn't block, the app decides. Users see only the app's messages, so that's what we test.
- If `novalidate` were removed: the browser cancels the submit, the app's script never runs, and the empty-form test fails with "element(s) not found".
- Testing native validation (when a form uses it): `await expect(emailInput).toHaveJSProperty('validity.valid', false)`. Check `validity`, not `validationMessage` text: the text differs by browser and language. Selenium: `GetDomProperty("validationMessage")`.

### Unique data vs shared fixed users (at scale)

- Own user per test: isolated, safe in parallel; slower and leaves data to clean up (create by API, not UI).
- Shared fixed users: fast; tests interfere when one changes the user. Fine for read-only use (our `user@test.com`).

**Interview line:** "Valid data comes from a typed factory that uses Faker, and each test overrides only the field it's testing, so tests don't collide and the bad value is visible in the test. I don't seed it; when a value-specific failure happens I take the values from the trace and pin them as overrides."

## Topic pages: inputs and selects (Week 3 Days 3-4)

What we built: `TopicLayout.widget` and three topic page objects in `tests/pages/topics/` (Cryptography & Codes, Volcanic Worlds, Time & Calendars), one spec each in `tests/specs/topics/`. Our code line by line: [walkthroughs: CryptographyAndCodesPage](walkthroughs.md#cryptographyandcodespage), [TimeAndCalendarsPage](walkthroughs.md#timeandcalendarspage).

Sources: [Actions (input)](https://playwright.dev/docs/input), [Assertions](https://playwright.dev/docs/test-assertions), [Locators: filtering](https://playwright.dev/docs/locators#filtering-locators).

### Opening a page by URL: `encodeURIComponent` and template literals

- `encodeURIComponent(text)` [JS]: a built-in function that makes text safe inside a URL. `encodeURIComponent('Cryptography & Codes')` → `'Cryptography%20%26%20Codes'` (`%20` = space, `%26` = `&`).
- Why: in a URL `&` starts a new parameter. ✘ `?topic=Cryptography & Codes` → the app reads "Cryptography " and shows "Topic Not Found". ✔ `?topic=${encodeURIComponent('Cryptography & Codes')}`.
- Template literal [JS]: a string in **backticks** where `${ }` runs code and puts the result in: `` `Hello ${name}` ``, `` `${topic.title} (${topic.points} pts)` ``. ✘ `'Hi ${name}'` (quotes) prints `Hi ${name}`. ✘ `` `${a, b}` `` keeps only `b` (comma operator): give each value its own `${ }`. Quotes typed inside backticks are printed: ✘ `` `'Packed:'${s}` `` ✔ `` `Packed: ${s}` ``.
- C#: `Uri.EscapeDataString(...)` and `$"Hello {name}"`.
- Docs: [MDN: encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [MDN: template literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)

### Inputs: textarea, date, range, file

| Input          | Action [PW]                                  | Check [PW]                   | Watch out                                                                                                                                                                                                                                                                 |
| -------------- | -------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<textarea>`   | `fill('text')`                               | `toHaveValue('text')`        | Same as a text input.                                                                                                                                                                                                                                                     |
| `type="date"`  | `fill('2026-11-25')`                         | `toHaveValue('2026-11-25')`  | Value is always `YYYY-MM-DD`; the **displayed** format follows the locale (UK `25/11/2026`). ✘ `fill('25/11/2026')`: no error (Playwright 1.65); the browser drops the value to `''` and the test can still pass. See [Dates and locale](#dates-and-locale-week-3-day-5). |
| `type="range"` | `fill(String(75))`                           | `toHaveValue('75')`          | `fill` takes a string: `String(value)` [JS] turns `75` into `'75'`. Role `slider`.                                                                                                                                                                                        |
| `type="file"`  | `setInputFiles(path)`                        | the app's result (a preview) | Sets the file without the OS file dialog (Playwright can't drive that dialog).                                                                                                                                                                                            |
| checkbox       | `check()` / `uncheck()` / `setChecked(bool)` | `toBeChecked()`              | `check()` is safe to repeat; `click()` toggles, so a second click unticks.                                                                                                                                                                                                |

- **File paths:** `path.join(__dirname, '../../test-data/sample-image.png')`. `path` [Node] builds paths with the right separator; `__dirname` [Node] is the folder of the current file (works because our `package.json` is `"type": "commonjs"`). ✘ `'tests/test-data/x.png'` is relative to wherever the command runs. Test files live in `tests/test-data/`.
- C#/Selenium: file upload = `SendKeys(@"C:\path\file.png")` on the input.

### `toHaveValue` vs `toHaveText` vs `toContainText`

| Assertion [PW]        | Checks                                  | Use on                                      | With a string                  |
| --------------------- | --------------------------------------- | ------------------------------------------- | ------------------------------ |
| `toHaveValue('25')`   | what is **typed in or set** (the value) | `input`, `textarea`, `select` only          | full match                     |
| `toHaveText('25')`    | text **shown** in the element           | anything else (`output`, `p`, `span`, `h1`) | full match (spaces normalised) |
| `toContainText('25')` | shown text **contains** this            | same as `toHaveText`                        | part match                     |

- ✘ `toHaveValue` on our `<output>` (`sliderValue`) fails: _Not an input element_. ✔ `toHaveText('25')`.
- ✘ `toHaveText('1 of 3')` when the element shows "Selected: 1 of 3" (full match fails). ✔ `toHaveText('Selected: 1 of 3')` or `toContainText('1 of 3')`.
- Trap: **locators** with a string match part of the text and ignore case (`getByText('Selected:')`); `toHaveText` with a string matches the whole text. So: locate by the part that never changes, assert the full text.

### Native `<select>` vs a custom multi-select

- **Native** (`transportSelect`): role `combobox`, name from its `<label>`. Pick with `selectOption` [PW]: `selectOption('rocket')` matches an option's value **or** label exactly; `selectOption({ label: '🚀 Rocket Ship' })` matches only the visible label (ours: user-facing, and no accidental match on a value). Exact match, emoji included: ✘ `'Rocket Ship'` → retries until timeout, call log _did not find some options_. ✘ `click()` on an `<option>` doesn't work. C#: `new SelectElement(el).SelectByText(...)`. Docs: [Select options](https://playwright.dev/docs/input#select-options).
- **Custom** (supplies): no `<select>`; the app builds it from checkboxes (`check()`), a counter ("Selected: N of 3") and pills with ✕ buttons. You test it through what the user sees: tick, check the counter and the pills, click ✕, check again.

### Locators that depend on a test's value

- Same every time (a fixed button, the counter) → `readonly` property, set in the constructor.
- Depends on a value the test passes (which supply) → built **inside the method** from its parameter, like `openTopic(title)`:
  ```ts
  async pickSupplies(supplies: string[]): Promise<void> {
    for (const supply of supplies) {
      await this.layout.widget.getByRole('checkbox', { name: supply }).check();
    }
  }
  ```
- Why not a `readonly` property set later: the constructor runs **once**, when the fixture builds the page object, before the test passes any value; and a `readonly` property can't be set again (`npm run typecheck` reports _Cannot assign to 'x' because it is a read-only property_). Dropping `readonly` to change it per call creates hidden "last value" state.

### `readonly` (precise rule)

- [TS] A `readonly` property gets its value in **two places only**: where it's declared (`readonly max = 3;`) or in the constructor. Never after. Checked by `npm run typecheck` only; nothing checks it when the code runs.
- C#: the same rule as a `readonly` field. Docs: [TypeScript: readonly](https://www.typescriptlang.org/docs/handbook/2/classes.html#readonly)

### CSS tag + `filter({ has })` for elements with no role

- `.locator('section')` [PW]: the string is a **CSS selector**, and a bare word is a **tag name**: every `<section>` inside. Not text: searching by text is `getByText`.
- `locator(selectorOrLocator: string | Locator, options?)`: one parameter that takes a string (CSS/XPath) **or** a Locator (searched inside; `widget.locator(x)` = `widget` chained with `x`). We pass strings; chaining `getBy...` is clearer than passing a Locator.
- `.filter({ has: locator })` [PW] keeps elements that contain a match; `hasText`, `hasNot`, `hasNotText` work the same way. Not the same as JS array `.filter(fn)`: same name, different owner (a Locator vs an array).
- Our two cases, both because the element has no role or label: `communityFacts` = the `section` that has the "Community Facts" heading; `supplyPills` = the `span`s that have a "Remove ..." button. The `filter` is what makes it robust: ✘ `locator('span')` alone matched all 10 spans (8 checklist labels + 2 pills), so `toHaveCount(2)` received 10.
- Inside `has`, `page.getByRole(...)` is searched **within each candidate**, not the whole page.
- Locator `.page()` is a **method** returning the tab: ✘ `.locator('section').page.getByRole(...)` (typecheck error, and it would leave the scope anyway).

### Union types and literal unions

- [TS] `A | B` = "this OR that", for one value. `selectorOrLocator: string | Locator` accepts either.
- A literal union lists exact allowed **values**: `type Supply = 'Compass' | 'Telescope' | 'Journal';`. `packSupplies(['Banana'])` → `npm run typecheck` reports _Type '"Banana"' is not assignable to type 'Supply'_: a typo caught in seconds, not after a 30 s timeout. Worth it when several specs share the values; today our specs pass plain strings.
- C#: closest is an `enum`. Watch out: a TS literal union is just strings, removed before the code runs.
- Docs: [TypeScript: union types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types), [literal types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#literal-types)

### Arrays and `for...of` with `await`

- `string[]` [TS]: "array of strings". No `List<string>` in TS; a JS array already grows like a C# `List`.
- `for (const supply of supplies) { ... }` [JS]: once per item. C#: `foreach`.
- ✘ `supplies.forEach(async (s) => { await ... })`: `forEach` ignores the Promise each inner function returns, so the method returns before the ticks finish (flaky). `npm run lint` reports `@typescript-eslint/no-misused-promises`. ✔ `for...of` with `await` inside: each step finishes before the next. Same trap in C# with `list.ForEach(async x => ...)`.
- Docs: [MDN: for...of](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of)

### Asserting a representative few

- After submit, the app clears the whole form with one `form.reset()`, so we check the two new input types (textarea, date), not all four fields.
- The supplies counter and the pill count are both checked because they catch **different** bugs (a pill removed but its checkbox still ticked shows only in the counter).
- Random results (the slider game's target) aren't asserted; controlling randomness comes later.

### Dates and locale (Week 3 Day 5)

- **`fill` checks before, not after** [PW]: it waits until the input is visible, enabled and editable, sets the value and fires `input`. It never reads the value back, so a rejected value (wrong date format, `maxlength`) passes silently.
- **Typing vs `fill`:** a person types into the date control's day/month/year boxes in their **locale** (the browser's language and region setting; UK = day first) and the browser stores `2026-11-25`. `fill` skips the boxes and writes the stored value, so it must be `YYYY-MM-DD`.
- **Recommended:** `fill` the ISO value; assert the outcome where the app uses the date, else `toHaveValue`; pin `locale` and `timezoneId` in the config so CI matches local runs; test other locales only where the app formats dates itself; drive a custom date picker by role and name.
- **Find weak tests:** break the data on purpose (the Week 3 Day 5 drill). If nothing goes red, nothing asserts it.
- **Interview line:** "I fill a native date input with the ISO value because it skips the locale-dependent display, and I assert the outcome because `fill` doesn't confirm the value stuck."
- C#/Selenium: `SendKeys` types into the boxes like a user, so it depends on the locale. Docs: [MDN: date value](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/date#value), [Playwright: locale](https://playwright.dev/docs/emulation#locale--timezone).

### Interview line

"I locate form controls by their labels and scope them inside the component they belong to, assert values with `toHaveValue` and visible text with `toHaveText`, and when an element has no role I find it by what it contains, a heading or a button, rather than by an id. Locators that depend on test data are built inside the action method, and I loop with `for...of` so every `await` is respected."

## Regular expressions (RegExp) (Week 3 Days 3-4)

A reference for the patterns useful in test automation.

1. **What kind of thing:** a pattern for matching text. A built-in object type.
2. **From:** JavaScript. Playwright accepts one wherever it accepts text to match.
3. **What it does:** describes a _shape_ of text ("contains these words", "starts with Remove", "any number") instead of one exact string.
4. **Syntax:** written between slashes, **no quotes**: `/interactive component/`. Flags go after the closing slash: `/remove/i`.

### The pieces you need

| Pattern                | Means                                         | Matches                                | Doesn't match            |
| ---------------------- | --------------------------------------------- | -------------------------------------- | ------------------------ |
| `/Compass/`            | contains "Compass" anywhere                   | "🧭 Compass", "Remove 🧭 Compass"      | "compass" (case)         |
| `/compass/i`           | `i` flag = ignore case                        | "🧭 Compass", "COMPASS"                |                          |
| `/^Remove /`           | `^` = starts with                             | "Remove 📚 Research Books"             | "📚 Remove"              |
| `/Books$/`             | `$` = ends with                               | "📚 Research Books"                    | "Books list"             |
| `/^Selected: 2 of 3$/` | `^...$` = the whole text exactly              | "Selected: 2 of 3"                     | "Selected: 2 of 3 items" |
| `/\d/`                 | one digit 0-9                                 | "Attempt 1 of 5"                       | "Attempt one"            |
| `/\d+/`                | `+` = one or more of the previous             | "75", "100"                            |                          |
| `/Selected: \d of 3/`  | a digit in the middle                         | "Selected: 0 of 3", "Selected: 2 of 3" | "Selected: 10 of 3"      |
| `/.*/`                 | `.` = any one character, `*` = zero or more   | anything                               |                          |
| `/Page \d+ of \d+/`    | combined                                      | "Page 1 of 3"                          |                          |
| `/Rocket\|Engine/`     | `\|` = either                                 | "🚀 Rocket Ship", "🚂 Steam Engine"    | "Horse"                  |
| `/\(10 pts\)/`         | `\` escapes a special character               | "(10 pts)"                             | "10 pts"                 |
| `/dashboard\.html/`    | `\.` = a real dot (`.` alone = any character) | "/html/dashboard.html"                 |                          |

Special characters that need `\` to mean themselves: `. ( ) [ ] { } ? * + ^ $ | \ /`.

### Where Playwright accepts a RegExp

```ts
// Locators
page.getByRole('region', { name: /interactive component/ }); // ours: TopicLayout.widget
page.getByRole('button', { name: /^Remove / }); // ours: supplyPills
page.getByText(/^Page \d+ of 3$/);
locator.filter({ hasText: /Explored/ });
// Assertions
await expect(counter).toHaveText(/Selected: \d of 3/); // any number picked
await expect(page).toHaveURL(/signin\.html\?redirect=dashboard/); // part of the URL
await expect(card).toContainText(/\d+pts/); // a card's "🏆 20pts" badge
```

### String or RegExp?

- A plain **string** in a locator (`getByText('Selected:')`, `{ name: 'Compass' }`) already matches **part** of the text, ignoring case. Use a string when that's enough: easier to read.
- Use a RegExp when you need: starts/ends with (`^`, `$`), a changing part in the middle (`\d`), either/or (`|`), or case-sensitive part matching.
- In assertions, a string is a **full** match; a RegExp lets you check part or a shape (`toHaveText(/1 of 3/)`).
- `{ exact: true }` with a string = whole text, case-sensitive. Often clearer than `/^...$/`.

### Gotchas

- ✘ `{ name: '/interactive component/' }`: quotes make it a **string**, slashes included → no match, timeout. ✔ `{ name: /interactive component/ }`.
- Case-sensitive by default: `/remove/` doesn't match "Remove". Add `i` if case doesn't matter.
- Escape dots, brackets and `?` in URLs and prices: ✘ `/dashboard.html?topic/` ✔ `/dashboard\.html\?topic/`.
- The file filter on the command line is a RegExp too: ✘ `npx playwright test .\tests\specs\topics\...` (`\t` = tab, `\s` = space → "No tests found") ✔ forward slashes, or part of the name: `npx playwright test cryptography`.
- Keep patterns short; a long clever pattern is hard to review. If you need one, a comment says what it matches.
- The first and last `/` are the start and end of the RegExp, like quotes around a string. They are never escaped: ✘ `\/signin\.html\` ✔ `/signin\.html/`. Only a `/` **inside** the pattern needs `\/`: `/https:\/\/en\.wikipedia/`.
- In URLs, the special characters you'll meet are `. / ? + ( )`. Check a URL for those five before using it in a RegExp.

5. **When to use / not:** use when text has a fixed part and a changing part, or you need start/end anchors. Don't use when a plain string or `{ exact: true }` says the same thing.
6. **C#:** `new Regex(@"^Remove ")`, `RegexOptions.IgnoreCase` = `i`. Same symbols for these basics. Watch out: in JS you write the pattern between slashes, not in a string, so no `@"..."` and no double escaping.
7. **Docs:** [MDN: Regular expressions guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions), [Playwright: locate by text](https://playwright.dev/docs/locators#locate-by-text).

## Space Exploration: tabs, keyboard and new tabs (Week 4 Day 1)

The Space Exploration widget is a tab list (Overview, Fun Facts, Quiz, Resources). The left/right arrow keys switch tab, and the Resources links open in a new browser tab. Code: [walkthrough](walkthroughs.md#spaceexplorationpage). Rules: [architecture: Keyboard and ARIA state](../architecture.md#keyboard-and-aria-state).

### Pressing keys: `locator.press` vs `page.keyboard.press`

- **What:** both press a key once (push it down and release it), like a real keyboard. [PW]
- **The only difference:** `locator.press(key)` first moves focus to that element, then presses. `page.keyboard.press(key)` does not move focus: the key goes to whatever already has focus.

| Use                        | When                                                                           | Example in our app                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `locator.press(key)`       | The key must go to **one specific element**                                    | Press Enter in the search box: `searchInput.press('Enter')`                                         |
| `page.keyboard.press(key)` | The key goes where **the user left focus**, and the test is about focus moving | Tabs: click Overview once, then `moveToNextTab()` / `moveToPreviousTab()` in `SpaceExplorationPage` |

- **Rule of thumb:** ask "do I need to move focus first?" Yes: `locator.press`. No: `page.keyboard.press`.
- **Gotcha:** `locator.press` on an element that can't take focus (our tab list is a `<div>`) silently leaves focus where it was. The test "works" by accident and breaks if that element later becomes focusable (e.g. a developer adds `tabindex`).
- **Gotcha:** if nothing has focus (straight after `goto`), the key goes to the page body and nothing happens. That's why the test clicks Overview first.
- **Interview line:** "locator.press focuses the element and then presses; page.keyboard.press presses on whatever is already focused. In a keyboard navigation test I click the first tab once, then use page.keyboard, because after that the app is responsible for moving focus, and that's what I'm testing."
- Docs: [Locator.press](https://playwright.dev/docs/api/class-locator#locator-press), [Keyboard.press](https://playwright.dev/docs/api/class-keyboard#keyboard-press), [Keys and shortcuts](https://playwright.dev/docs/input#keys-and-shortcuts).

### Assert every outcome: state checks vs accessibility scans

- After an action, check everything it promises. Clicking a tab promises two things: its panel shows, and the tab is marked `aria-selected="true"` (what a screen reader announces). After an arrow key, focus also moves (`toBeFocused`). In `webapp/js/app.js`, showing the panel and setting `aria-selected` are separate lines, so either can break without the other: one check covers one line.
- An accessibility scanner (axe, Week 10) only looks at the page as it is at that moment. It checks things like missing labels. It can't know which tab _should_ be selected after a click, and it never presses keys. So it doesn't replace these checks.
- **When to write a keyboard test:** only where the app's own code handles keys (our tabs: the `keydown` listener in `app.js`). Links, buttons and form fields work with the keyboard without any app code; the browser does it, and the browser's developers (Google, Mozilla, Apple) test that. Misusing those elements (a clickable `<div>` instead of a `<button>`, a hidden focus outline) is what axe and a quick keyboard-only check catch (Week 10).
- **Interview line:** "Keyboard support means a user can do everything without a mouse. On our Space Exploration page, for example, the arrow keys move between tabs. I test it the same way as any other feature: in a Playwright test I focus the tab, press the arrow key, and check that the next tab is selected and its panel shows. An automated scanner like axe can't do this, because it only looks at the page as it is. It checks things like missing labels, but it never presses keys or checks what happens afterwards. So I use both: axe for the general accessibility rules, and my own tests for how each feature behaves."

### New tabs (popups)

- **What:** a link with `target="_blank"` opens in a new browser tab. In Playwright a new tab is a separate `Page` object, so the test must catch it before it can check anything in it. Playwright calls a tab the page opens a "popup". [PW]
- **How (listen → click → collect):**

```ts
const popupPromise = this.page.waitForEvent('popup'); // 1. listen: switch the listener on (no await: don't stop here)
await this.wikipediaLink.click(); //                     2. click: the browser opens the tab, the listener catches it
const popup = await popupPromise; //                     3. collect: wait until the listener has it, then take it
```

- **Why this order:** ✘ `await` the listener first: it waits for a tab that can't open yet (nothing has clicked), so it times out after 30 s. ✘ Click first, listen after: a fast tab can open before you're listening, and you miss it.
- **The "boxes" (async/await):** an `async` method returns a promise straight away: an empty box with "a Page will go here" on it. `return popup` fills it. The caller's `await` waits for it to be filled and takes the Page out. Without `await` you only have the box (`Promise<Page>`), and `toHaveURL` can't use it. See [Promises, async and await](#promises-async-and-await).
- **Where it lives:** the page-object method returns the tab (`openWikipedia(): Promise<Page>`); the spec checks it, because every `expect` lives in the spec.
- **Alternative:** `const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);` does the same thing in one line; older style, harder to read.
- **Interview line:** "A link that opens a new tab gives me a new Page. I start listening for the popup event before the click, then await it, so I can't miss the tab, and then I assert on the new page's URL."
- Docs: [Handling popups](https://playwright.dev/docs/pages#handling-popups), [page.waitForEvent](https://playwright.dev/docs/api/class-page#page-wait-for-event).

### External links: check the part your app controls

- Once a link leaves our app, we don't control what happens next: the other site may redirect, add tracking text to the URL, or show a cookie banner. Our link opens `https://en.wikipedia.org/wiki/Space%20Exploration`; Wikipedia changes the address after it opens.
- **How to find what our app sends, without reading its code:** hover the link (the address shows at the bottom left of the browser), or right-click → Inspect and read `href`. Click it and compare with the address bar: any difference comes from the other site.
- Check only the stable part with a RegExp, not the full URL: ✘ `toHaveURL('https://en.wikipedia.org/wiki/Space_exploration')` (Wikipedia's rewrite, not ours) ✔ `toHaveURL(/https:\/\/en\.wikipedia\.org\/wiki\/Space/)`.
- Later (Week 7, mocking): block or fake the request to the outside site, so the test doesn't need the internet.

## Human Body Wonders: memory cards and the win dialog (Week 4 Day 2)

The Human Body Wonders widget is a memory game: 8 face-down cards hold 4 pairs of facts, shuffled on each load. Two cards that don't match turn back after 1 second. Finding all 4 pairs opens a win box. Code: [walkthrough](walkthroughs.md#humanbodywonderspage). Rules: [architecture: Locators](../architecture.md#locators).

### No role on a clickable element: CSS class plus an Issue

- **The problem:** each card is a plain `<div>` that runs code on click. It has no role, no label and no test id, so no `getBy...` method can find it. A bare `locator('div')` would match every box on the page.
- **What we do:** find the cards by their class, `locator('.memory-card')`, inside `layout.widget`. That is the nearest thing to a user-facing locator here.
- **Why it's also a bug:** a keyboard user can't reach a `<div>` with the Tab key, and Enter does nothing, so they can't play. A screen reader reads it as plain text, not as something to click. A `<button>` with a label fixes both, and then `getByRole('button', { name: ... })` works.
- **What a real team does:** use the class for now, raise a GitHub Issue (bug label) asking for buttons with labels, and switch the locator when it's fixed. The comment above `memoryCards` points to the Issue: [#24](https://github.com/alan-Khadir/playwright-typescript-playground/issues/24) (labels `bug`, `accessibility`).
- **Don't add a parent you don't need:** ✘ `widget` → `.memory-grid` → `.memory-card` ✔ `widget` → `.memory-card`. The grid step finds the same 8 cards. It only adds one more class name that can break the test.
- **Interview line:** "When an element has no role or label, I use the most stable CSS I can, scoped to its section, and I raise it as an accessibility bug. If a test can't find a control by role, a screen-reader user often can't either. The fix in the app gives better accessibility and better tests at the same time."

### Click one element, read another

- When a card is face down, its front covers its back. Playwright clicks like a user, so a click on `.card-back` waits and then times out: "`<div class="card-front">` intercepts pointer events".
- ✘ click and read `.card-back` ✔ click the card, read `.card-back` inside that card:

```ts
const firstCard = this.memoryCards.first();
await firstCard.click();
const firstCardText = await firstCard.locator('.card-back').innerText();
```

- ✘ `firstCard.innerText()`: reads the front and the back (`❓ 🧬`, a line break, then the fact), so the text matched no other card.
- `innerText()` [PW] always gives a `string`. `textContent()` gives `string | null`, so TypeScript makes you handle the `null` first.
- **Read text to act, `expect` to check:** read text in a page object only when you need it to do something (here: find a different card). To check text, use `await expect(locator).toHaveText(...)`, which retries. ✘ `expect(await locator.innerText()).toBe(...)` reads once, with no retry.

### Check every moment: turned over, then turned back

- The only sign that a card is face up is the class `flipped`. ✔ `toContainClass('flipped')` (one class in the list) ✘ `toHaveClass('flipped')` (a string must match the whole list, `memory-card flipped`).
- Test 1 checks two moments: flipped straight after the clicks, then not flipped. No wait for the 1-second timer: web-first assertions retry for up to 5 seconds.
- Keep the "flipped" check. Without it, if the clicks did nothing, "not flipped" would pass at once.
- A locator is a description, not a snapshot. Playwright finds the card again at every check, so the same locator works for both moments.
- `click()` finishes when the click has happened. It doesn't wait for the app's timer, so the cards are still face up when the method returns. Limit: the "flipped" check has about 1 second to pass.

### `toBeHidden` passes when nothing is found

- `toBeHidden()` passes if the element is hidden **or** if the locator finds nothing. On its own it can't tell "dialog closed" from "wrong locator".
- ✔ Check `toBeVisible()` first (proves the locator finds the dialog), then `toBeHidden()` after Close.
- `getByRole` skips hidden elements, and a closed `<dialog>` is hidden. So a check on its heading also proves it's open, but only as a side effect. A check on the dialog itself says it plainly.

### A `<dialog>` element vs browser dialogs

- Our win box is a `<dialog>` element in the page (`showModal()`). Find and check it like any other element: `getByRole('dialog')`.
- Browser dialogs (`alert()`, `confirm()`, `prompt()`) are not in the page. Playwright closes them straight away (dismiss) unless the test handles them with `page.once('dialog', ...)` (Week 4 Day 3).
- Docs: [Dialogs](https://playwright.dev/docs/dialogs)

### Variable, property, parameter, argument

- **Variable** [JS]: a name made with `const` or `let`. Inside a method it's local: it only exists there (`const firstCard = ...`).
- **Property** [JS]: a name that belongs to an object or class, reached with a dot: `this.memoryCards`, `humanBodyWondersPage.winDialog`.
- **Parameter**: the name in a method's brackets, `goto(name: string)`. **Argument**: the real value passed in a call, `goto('Human Body Wonders')`.

### Object types and returning an object

1. **Kind:** an object type, written `{ name: Type; ... }`.
2. **From:** TypeScript only, removed when the code runs.
3. **Does:** describes an object: which properties it has and the type of each.
4. **Use:** `clickTwoMismatchedCards(): Promise<{ firstCard: Locator; secondCard: Locator }>`. `Promise<...>` because the method is `async`; inside is the object. The method returns it with the shorthand `return { firstCard, secondCard };`, which means `{ firstCard: firstCard, secondCard: secondCard }` (property name, then the variable).
5. **Gotchas:** TypeScript checks the returned object against the type. ✘ `return { firstCard };` → `npm run typecheck` reports `Property 'secondCard' is missing...`.
6. Docs: [TypeScript: object types](https://www.typescriptlang.org/docs/handbook/2/objects.html)

### Destructuring

1. **Kind:** a way to write `const` (JavaScript).
2. **Does:** takes properties out of an object into variables with the same names, in one line.
3. **Use:** `const { firstCard, secondCard } = await humanBodyWondersPage.clickTwoMismatchedCards();`
4. **Gotchas:** ✘ without `await` you destructure the promise: `npm run typecheck` reports `Property 'firstCard' does not exist on type 'Promise<...>'`. ✘ a wrong name (`{ first }`): typecheck reports `Property 'first' does not exist...`, and ESLint adds a knock-on error, `Unsafe call of a type that could not be resolved`. Fix the first typecheck error; the ESLint one goes with it.
5. Docs: [MDN: destructuring](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring)

### Rest parameters vs spread

- **Rest parameter** [JS]: `...` in a method's brackets **gathers** separate arguments into one array. `clickMatchingPairCards(...pairTexts: string[])` can be called as `clickMatchingPairCards('23 watts', 'one trillion')`.
- **Spread** [JS]: `...` in a call **unpacks** an array into separate arguments: `clickMatchingPairCards(...pairTexts)`. Same `...`, opposite job. Spread for objects: [Spread `...`](#spread-).
- Trade-off: our spec spreads an array that the method gathers straight back. A plain `pairTexts: string[]` parameter does the same with less. Rest is worth it only for calls with loose values.
- Docs: [MDN: rest parameters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/rest_parameters)

### When to write a type

- **Variable with a value:** optional. TypeScript works it out (`const pairTexts = ['...']` is `string[]`; hover the name in VS Code to see it).
- **Parameter:** always. There's no value yet, so TypeScript can't guess. ✘ `clickMatchingPairCards(...pairTexts)` → the parameter becomes `any`; `npm run lint` reports `Unsafe assignment of an 'any' value` and `npm run typecheck` reports that it implicitly has an `any[]` type.
- **Return type of a method:** we always write it (`Promise<void>`), so the method's promise is clear at a glance.
- **Exception, contextual typing:** a parameter of a function written straight inside a call needs no type. In `this.page.once('dialog', (dialog) => ...)`, Playwright's type definitions say the listener receives a `Dialog`, so TypeScript gives `dialog` that type. A standalone `function pressOk(box: Dialog)` has no such context, so it needs the type.

## Optical Illusions: iframes and browser dialogs (Week 4 Day 3)

The Optical Illusions widget is a riddle. A correct answer ("illusion") shows a hidden panel. The panel holds an iframe: a second page (`embed.html`) shown inside ours. "Reset Progress" asks "Are you sure…?" through the browser's `confirm()`. The app has no toggle button, so the riddle is the nearest thing to the plan's "toggle reveals the panel". Code: [walkthrough](walkthroughs.md#opticalillusionspage).

### Iframes and `contentFrame()`

- **What:** an `<iframe>` element shows a whole separate page inside ours. Ours shows `embed.html`, with its own `<html>`, `<head>` and `<body>`.
- **Why it matters:** a normal locator only searches the main page. It never looks inside an iframe, so `layout.widget.getByRole('heading', { name: 'Bonus Content Unlocked!' })` finds nothing.
- **How (two steps):**
  1. Find the iframe element like any other element. Ours has a `title`, so `getByTitle(...)` [PW].
  2. Call `.contentFrame()` [PW] on that locator. It gives a `FrameLocator`: an object whose `getBy...` methods search inside the iframe's page.

```ts
this.bonusContentIframe = this.layout.widget.getByTitle(
  'Bonus content about Optical Illusions',
);
this.bonusContentHeading = this.bonusContentIframe
  .contentFrame()
  .getByRole('heading', { name: '🎭 Bonus Content Unlocked!' });
```

- `getByRole(...)` on a `FrameLocator` returns a normal `Locator`, so `expect(...).toBeVisible()` works as usual.
- ✘ `this.layout.widget.getByRole('Iframe', ...)`: an iframe has no ARIA role. `npm run typecheck` reports `Argument of type '"Iframe"' is not assignable to parameter of type '"alert" | "alertdialog" | ...'`.
- **Alternative:** `page.frameLocator('#id')` does the same job, but it starts from a CSS selector. Our iframe has no `id`, and our rule is user-facing locators first. Use it only when the iframe has nothing user-facing (no title).
- **Check the panel too:** checks inside the iframe prove its page loaded. They don't prove the panel around it is shown. That's why test 1 also checks the panel's own heading, "🌟 Unlocked Content", outside the iframe.
- **Interview line:** "An iframe is a separate page, so a normal locator can't see into it. I find the iframe by something user-facing, like its title, call contentFrame(), and then use getByRole inside it as usual."
- Docs: [Frames](https://playwright.dev/docs/frames), [locator.contentFrame](https://playwright.dev/docs/api/class-locator#locator-content-frame).

### DevTools roles vs ARIA roles

- Chrome DevTools → Elements → Accessibility shows "Role: Iframe" for our iframe. That is Chrome's own internal name. Chrome uses it to build its accessibility tree (the list of elements screen readers see). Other internal names: `generic`, `RootWebArea`.
- Playwright's `getByRole` accepts only **ARIA roles**: the official W3C list (button, heading, region, dialog…). An iframe has no ARIA role, so `getByRole('iframe')` can't work. Hover `getByRole` in VS Code to see the full list Playwright allows.
- The **Name** line in that panel is still useful: it shows the accessible name and where it came from. For our iframe it is "Bonus content about Optical Illusions", taken from `title`. That told us to use `getByTitle`.
- Docs: [W3C ARIA roles](https://www.w3.org/TR/wai-aria-1.2/#role_definitions), [Locate by role](https://playwright.dev/docs/locators#locate-by-role).

### Browser dialogs (`confirm()`)

1. **What and why:** `alert()`, `confirm()` and `prompt()` are JavaScript functions built into the browser [JS]. Each opens a box the browser draws itself, outside the HTML. No locator can see it, and there is no "OK" button in the page to click. The page's JavaScript is paused until the box is answered. Our "Reset Progress" uses `confirm()` (`app.js` line 723): OK returns `true` and the app resets; Cancel returns `false` and nothing changes.
2. **How, with our app:** tell Playwright what to do **before** the click that opens the box.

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

Timeline: `once` only **stores** the function. The click makes the app call `confirm()`. Playwright fires its `'dialog'` event and runs the stored function. `accept()` = OK, `dismiss()` = Cancel. `confirm()` returns, and the click finishes.

3. **Recommended:** `page.once('dialog', ...)` inside the page-object method, added before the click, in the same method (one user intent: "reset and say OK"). The `expect`s stay in the spec.
4. **Alternatives and what goes wrong:**
   - ✘ Listener after the click: the box is already gone (cancelled by default), so nothing resets.
   - ✘ `page.getByRole('button', { name: 'OK' }).click()`: the box isn't in the page. It times out.
   - ✘ `page.on(...)` instead of `once`: it stays for the rest of the test. A second reset gets two listeners on the same box, and the second one fails because the box is already answered. It also silently answers any later, unexpected box.
   - ✘ No listener at all: Playwright cancels every browser dialog automatically. Fine for Cancel, but then the test can't tell "cancelled" from "the box never opened".
5. **When an alternative is OK:** `page.on` for a whole test only when every dialog in it should get the same answer, e.g. accepting a "Leave site?" box on every page change.
6. **Interview line:** "Browser dialogs aren't part of the page, and Playwright dismisses them by default. I register page.once('dialog') before the action that opens it, accept or dismiss inside the handler, and capture dialog.message() so the test can prove the dialog really appeared."

- **Every listener must answer:** once a listener exists, Playwright stops cancelling that box. ✘ `page.once('dialog', () => {})` leaves the page frozen.
- **Who made `'dialog'`?** Playwright [PW]. Its `Page` has a fixed list of events (`'dialog'`, `'popup'`, `'console'`, `'download'`). "Fires" means "announces it just happened". The `.on` / `.once` way of listening is Node's standard pattern (EventEmitter). TypeScript only describes the types; it can't create events.
- **What each piece is, and what you can rename:**

| Piece                                  | Who made the name                | What it does                                             | Rename it?                               |
| -------------------------------------- | -------------------------------- | -------------------------------------------------------- | ---------------------------------------- |
| `this.page`                            | **ours** (constructor parameter) | the browser tab                                          | only together with the constructor       |
| `once`                                 | Playwright                       | store a function, run it the next time the event happens | no                                       |
| `'dialog'`                             | Playwright                       | **argument**: which event to wait for                    | no                                       |
| `(dialog)`                             | **ours**                         | **parameter**: Playwright puts the opened box in here    | yes: `(box) => box.accept()` is the same |
| `=>`                                   | JavaScript                       | separates the parameter from what the function does      | no                                       |
| `accept()` / `dismiss()` / `message()` | Playwright (on `Dialog`)         | press OK / press Cancel / read the box's text            | no                                       |

- **The same function, written the long way:** `function pressOk(box: Dialog) { return box.accept(); }` then `this.page.once('dialog', pressOk);`. Pass the function itself, not `pressOk()`. A standalone function needs `box: Dialog`; written inline, TypeScript works the type out ([contextual typing](#when-to-write-a-type)).
- **C#/Selenium trap:** Selenium doesn't cancel a box. The next command throws `UnhandledAlertException`, so you switch to the alert **after** the click. In Playwright that order is wrong: by then the box was already cancelled. Listener first.
- **Advanced, later:** `page.waitForEvent('dialog')` (the popup pattern) also works when you need the `Dialog` object back in the method.
- Docs: [Dialogs](https://playwright.dev/docs/dialogs), [page 'dialog' event](https://playwright.dev/docs/api/class-page#page-event-dialog), [Dialog](https://playwright.dev/docs/api/class-dialog).

### Callbacks and closures

- **Callback** [JS]: a function you pass to another function, so the other one can call it later. `(dialog) => { ... }` is a callback; `page.once` stores it and Playwright calls it when the box opens. A callback that runs when an event happens is also called an **event handler**.
- **A function as a parameter** [TS]: its type looks like an arrow function. `(text: string) => void` means "a function that takes one string and returns nothing". Playwright's own line (`node_modules/playwright-core/types/types.d.ts`): `once(event: 'dialog', listener: (dialog: Dialog) => any): this;`.
- **The parameter and the argument are two names for one function:** in `onEvent('dialog', saveText)`, `saveText` is the argument and `handler` is the parameter inside `onEvent`. `handler(...)` runs the code of `saveText`.
- **Closure** [JS]: a function can see and change the variables around the place where it was written. That's how the listener fills `dialogMessage` even though Playwright ignores what the listener returns.
- **Two ways to get a value out of a function:** `return` it (`resetProgress` returns `dialogMessage` to the spec), or write it into an outside variable (the listener writes `dialogMessage`). The outside variable must be `let`, because it changes.
- Docs: [MDN: callback function](https://developer.mozilla.org/en-US/docs/Glossary/Callback_function), [MDN: closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures).

### Arrow functions: three forms

The [Week 1 one-liner](#test-testdescribe-and-the--page--fixture) in full. Read `=>` as "then do": parameters on the left, what the function does on the right. [JS]

```ts
function pressOk(dialog: Dialog) {
  return dialog.accept();
} // 1. normal function
const pressOk = (dialog: Dialog) => {
  return dialog.accept();
}; // 2. arrow with { }: write return yourself
const pressOk = (dialog: Dialog) => dialog.accept(); // 3. short arrow: the result is returned automatically
```

- Left of `=>`: the parameters in `( )`. None: `()`. Two: `(a, b)`.
- Right of `=>`: one expression (returned automatically) or a `{ }` block (several lines).
- Without a name, written straight inside a call: `this.page.once('dialog', (dialog) => dialog.accept())`. Every fixture is one too: `async ({ page }, use) => { ... }`.
- Gotcha: a `{ }` body doesn't return anything by itself. Inside one, `dialog.accept()` without `await` leaves a promise nobody waits for; `npm run lint` reports `@typescript-eslint/no-floating-promises`. ✔ make it `async` and `await` the call.
- Docs: [MDN: arrow functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions).

### Type narrowing

- [TS] Inside an `if`, TypeScript narrows a union to what's left. With `ResetAction = 'accept' | 'dismiss'`, after `if (action === 'accept')` the `else` can only be `'dismiss'`.
- ✘ `else if (action === 'dismiss')`: a check that can never be false. ✔ plain `else`.
- Union types themselves: [Union types and literal unions](#union-types-and-literal-unions).
- Docs: [TypeScript: narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).

### Tests where "nothing changes" can't fail

- Test 3 (Cancel) expects the panel to stay open and the answer to stay. That's also what happens if the box **never opened** (e.g. a broken Reset button). With only those checks, test 3 stayed green even with the listener removed.
- ✔ Also prove the action happened: `resetProgress` returns `dialog.message()`, and the spec checks it with `toBe('Are you sure you want to reset your progress for this topic?')`. If the box never opens, the message stays `''` and the test fails.
- Habit: after writing a check, break the code on purpose (comment out the action) and make sure the test goes red.

### A locator or a value in `expect`

- JavaScript runs the inside of `expect( )` first. What `expect` receives decides whether it can retry.
- ✘ `expect(await widget.textContent()).toContain('Mystery Reveal')`: `textContent()` reads the text once (here "Loading content..."), so `expect` only gets a string. It can't look again, and it fails if the page is slow.
- ✔ `await expect(widget).toContainText('Mystery Reveal')`: `expect` gets the locator (directions to the element), so it re-reads until it matches (up to 5 s).
- Quick check: `await` **inside** the brackets = a value read once. `await` **before** `expect` = a locator that retries.
- ✔ `expect(message).toBe(...)` is right when the value is already final: `message` was captured when the box opened, and a browser dialog has no locator anyway.
- Rule: [architecture: Assertions and waiting](../architecture.md#assertions-and-waiting).

## Task Board: drag and drop and saved state (Week 4 Day 4)

What we test: [walkthroughs: TaskBoardPage](walkthroughs.md#taskboardpage).

### Drag and drop with `dragTo`

- **What:** `source.dragTo(target)` [PW] drags one element onto another, like a user with a mouse. The app here uses the browser's built-in drag and drop (`dragstart` on the card, `drop` on the column, app.js ~1079-1100).
- **How it works, in order:** 1. press the mouse on the source; 2. scroll the target into view if it isn't fully on screen; 3. move the mouse to the drop point; 4. release. The drag only starts at step 3, when the mouse moves with the button held. The browser then drags whatever is under the mouse **at that moment**.
- **The trap we hit:** the In Progress column is taller than the 720 px window, so step 2 scrolled the page. The mouse stayed on the same spot of the screen, a different card slid under it, and "Space Exploration Quiz" moved instead of "Explore Deep Ocean".
- **Fix:** ✘ `.dragTo(column)` ✔ `.dragTo(column, { targetPosition: { x: 10, y: 20 } })`. `targetPosition` is a point measured from the target's top-left corner. Near the top, the drop point is already on screen, so nothing scrolls. Without it, the docs only promise "some visible point of the element", so you don't control where it drops.
- **Alternative:** `page.mouse.down()`, `mouse.move()`, `mouse.up()` step by step. Only when `dragTo` can't do it (e.g. a drag library that needs several small moves). More code, more ways to get it wrong.
- **Prove the right item moved:** check the item left its old place and arrived in the new one. Without those checks, the wrong-card bug passed.
- **Interview line:** "I use `dragTo`, and I check both ends: the item left the old place and is in the new one. If the target is large, I set `targetPosition`, because a scroll between the press and the drag can make the browser drag a different element."
- Docs: [Drag and drop](https://playwright.dev/docs/input#drag-and-drop), [`locator.dragTo`](https://playwright.dev/docs/api/class-locator#locator-drag-to).

### Saved state and test isolation

- The board is saved in **localStorage** (key `tp_taskboard`), which lives in the browser, not on a server.
- Playwright starts each test in a new **browser context**: a fresh, empty browser profile with its own localStorage and cookies. One worker starts the browser once and reuses it; each test gets a new context inside it (fast to create).
- Our context loads only `playwright/.auth/user.json` (`authToken`), so every test starts with the 6 default tasks. No "put the card back" step is needed, and parallel tests can't affect each other.
- ✘ "each test gets its own browser" ✔ "each test gets its own browser context".
- Clean-up **is** needed when state lives outside the browser (a server or a database): Week 7, Topics API.
- Docs: [Browser contexts](https://playwright.dev/docs/browser-contexts).

### A method that returns a locator

- `taskCardInColumn(taskName, column): Locator`: one card, only if it's inside that column. No `async`: building a locator doesn't touch the page, so there is nothing to wait for.
- Why not return it from `moveTask`: the spec needs it **before** the move too, and an action should do one job. (`resetProgress` returns the dialog text because that text only exists during the click.)
- A locator is a description. Each `expect` searches the page again, so the same call works before the move, after it and after `reload()`, when the app has drawn new cards.

### "Not there" checks: `toBeHidden` or `toHaveCount(0)`

- `toBeHidden()`: passes if the locator finds nothing **or** finds a hidden element. Reads as what the user sees.
- `toHaveCount(0)`: passes only if it finds nothing. Stricter, but tied to **how** the app removes the element (fails if the app later hides it instead).
- `.not.toBeVisible()` means the same as `toBeHidden()`; `npm run lint` reports `playwright/no-useless-not` and asks for `toBeHidden()`.

### `page.evaluate` and a fail-first check

- `page.evaluate(fn)` [PW] runs a function **inside the browser page**, not in Node. That's why `localStorage` works there and not straight in the test. Variables from the test are passed as a second argument.
- Use it for set-up or experiments no user action can do; never for clicks or typing.
- Fail-first, temporary, in the spec, deleted after: `await page.evaluate(() => localStorage.clear());` just before the reload. The "still there after reload" check must fail. It did, so that check really tests the saving.
- `page` (Playwright's tab) and `taskBoardPage` (ours) work on the same tab: the fixture passes `page` into `new TaskBoardPage(page)`, which keeps it as `this.page`.
- Docs: [Evaluating JavaScript](https://playwright.dev/docs/evaluating).

### Seeing what `getByRole` can see: `ariaSnapshot()`

- **What:** `locator.ariaSnapshot()` [PW] returns the accessibility tree of an element as text: the roles and names `getByRole` searches. Use it to find out why `getByRole` can't find something.
- **How (temporary, then delete):** in the spec, ask the fixtures for `page`, then after `goto()`:

```ts
console.log(await page.locator('#taskboard').ariaSnapshot()); // print the board as Playwright's accessibility tree sees it
```

- Run only that spec; the tree prints in the terminal. On the Task Board it shows 3 `heading` lines, but each card only as `strong:` and `text:` lines: no role, no name ([#27](https://github.com/alan-Khadir/playwright-typescript-playground/issues/27)).
- Any locator works: `page.locator('body')` for the whole page. Never commit it: it's a debugging print, not a check (it breaks "specs hold no locators").
- **No code:** Chrome DevTools → Elements → select the element → **Accessibility** tab (Role, Name). DevTools shows `generic` where there is no ARIA role.
- **As a real check (later):** `await expect(locator).toMatchAriaSnapshot(...)` compares the tree with an expected one.
- Docs: [Aria snapshots](https://playwright.dev/docs/aria-snapshots).

### TypeScript from this session

- **`async` always returns a Promise** [JS]: `return 'Crack Codes'` in an `async` function gives the caller `Promise<string>`; `await` takes the string out. Without `await`, `console.log` prints `Promise { 'Crack Codes' }`.
- **Nested object types** [TS]: `type Position = { x: number; y: number }`, `type DropOptions = { targetPosition: Position }`. A type holds no values; the values come in the call: `{ targetPosition: { x: 10, y: 20 } }`. A missing `y` fails `npm run typecheck`: "Property 'y' is missing in type '{ x: number; }' but required in type 'Position'".
- **Template literals** [JS]: `` `${task} at ${x}, ${y}` `` builds a string with values in `${ }` slots.
- **Comma operator gotcha** [JS]: ✘ `return a + 'at' + x, y;` returns only `y`. `tsc` reports "Left side of comma operator is unused and has no side effects".

## Ancient Civilizations: sorting a table (Week 5 Day 1)

What we test: [walkthroughs: AncientCivilizationsPage](walkthroughs.md#ancientcivilizationspage). Also from the same day: the first unfamiliar-app drill.

### Checking sort order

- **What:** clicking a sortable column header re-orders the rows. A sort test must **fail when the rows are in the wrong order**, not just when a fact is missing.
- **`aria-sort`** [HTML/ARIA]: an attribute on the header that says how the column is sorted: `none`, `ascending` or `descending`. A screen reader announces it, so it's part of what the user gets. Ours: `none` at load, `ascending` after one click, `descending` after a second click (`app.js` lines 234-235).
- **How, with our app:** check `aria-sort`, then the Fact cells of each page against a list written in the spec, in order:

```ts
await expect(ancientCivilizationsPage.factColumnHeader).toHaveAttribute(
  'aria-sort',
  'ascending',
);
await expect(ancientCivilizationsPage.factCells).toHaveText([
  /^Ancient Egyptians/,
  /^Ancient Romans/,
  /^The Aztec/,
]);
```

- `toHaveText([...])` [PW] passes only when there are exactly 3 cells, each matching the pattern at the same position, **in that order**. It retries for 5 s. `^` means "the text starts with": each cell is cut to 80 characters + "...", so matching the start keeps the test readable.
- **Why sort by Fact, not #:** the table already starts in # order, so a "# ascending" test would pass even if sorting did nothing.
- **Why `sortByFact()` twice for Z to A, not a `sortZtoA()` method:** a click only flips the sort. A method that clicked twice would give A to Z if the table had already been sorted once. Two calls in the spec show what the user does, with no hidden assumption.
- **Fail-first (temporary):** expecting the same three facts in a different order made the test fail after 14 retries. So the check tests the order, not just which facts are there.
- **Recommended:** a hard-coded expected order whenever the test controls the data. Our facts come from `webapp/data/topics.json`, so the real order is known.
- **Alternative: sort a copy of what the page shows and compare.** OK only for data you don't control (a shared server where rows change). Two weaknesses: it can't catch a wrong sort rule (it uses the same `localeCompare` as the app, `app.js` line 228), and an empty or half-read table "matches itself" unless you check the count first. If you need it, keep it in the spec and wait before each read:

```ts
// Dynamic sort check: for data the test doesn't control. Not used in our specs.
await ancientCivilizationsPage.sortByFact();
await expect(ancientCivilizationsPage.factColumnHeader).toHaveAttribute(
  'aria-sort',
  'ascending',
);

// Page 1: wait until rows exist, so an empty table fails here instead of passing later.
await expect(ancientCivilizationsPage.factCells).not.toHaveCount(0);
const shown = await ancientCivilizationsPage.factCells.allInnerTexts();

// Page 2: wait for the page to change before reading, because allInnerTexts() doesn't wait.
await ancientCivilizationsPage.nextPage();
await expect(ancientCivilizationsPage.pageStatus).toHaveText('Page 2 of 2'); // pageStatus: a locator for "Page N of 2" (not in our page object)
shown.push(...(await ancientCivilizationsPage.factCells.allInnerTexts()));

// Compare with a sorted COPY (toSorted). sort() would sort `shown` itself, and the check would always pass.
const sortedCopy = shown.toSorted((a, b) => a.localeCompare(b, 'en'));
expect(shown).toEqual(sortedCopy);
```

- **Interview line:** "Where I control the data, I hard-code the expected order and check it with one web-first assertion, plus the aria-sort state. Where I don't, I sort a copy of what's shown, but I check the count first so an empty list can't pass, and I know it can't catch a wrong sort rule."
- Docs: [toHaveText](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-text), [toHaveAttribute](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-attribute), [MDN: aria-sort](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-sort).

### Table cells: roles plus one CSS step

- **Table roles** [ARIA]: `table`, `row`, `columnheader` (a `<th>`), `cell` (a `<td>`). See them in the page snapshot of a failed test, or DevTools → Accessibility.
- Playwright has no "cell in column X" locator: a cell has no name that links it to its header. So: `getByRole('row').locator('td:nth-child(2)')`. Rows by role, then the 2nd `<td>` inside **each** row. The header row has `<th>`, not `<td>`, so it adds nothing.
- **CSS comma means "or":** ✘ `locator('table, tbody tr td:nth-child(2)')` matched the whole table **and** the cells, so the first "cell" was the table's full text. ✔ `getByRole('row').locator('td:nth-child(2)')`.
- `{ name: 'Fact' }` without `exact: true` is a part match, so it also finds "Fact ▲" and "Fact ▼" once sorted.
- The sortable headers are `<th>` elements with a click handler and no button or `tabindex`, so keyboard users can't sort: [#29](https://github.com/alan-Khadir/playwright-typescript-playground/issues/29).
- Docs: [Locate by role](https://playwright.dev/docs/locators#locate-by-role), [MDN: :nth-child()](https://developer.mozilla.org/en-US/docs/Web/CSS/:nth-child).

### `locator.all()` doesn't wait (Unfamiliar app #1)

- **The drill:** a 30-minute test on practicesoftwaretesting.com (search for "pliers", every result is pliers). It passed, and it also passed when the search was changed to "hammer".
- **Why:** `locator.all()` [PW] returns one locator per element that matches **right now**, without waiting. It ran straight after the click, before the results loaded, and returned `[]`. A `for...of` loop over `[]` runs its body 0 times, so no check ran and the test passed.
- `allInnerTexts()`, `allTextContents()` and `count()` don't wait either.
- ✘ `for (const product of await products.all()) { await expect(...).toContainText('pliers') }` with nothing before it.
- ✔ Check the whole list with one web-first assertion: `toHaveText([...])` when the expected list is known, or "results are shown" then "none breaks the rule":

```ts
await expect(products.first()).toBeVisible(); // results loaded
await expect(
  products.getByRole('heading').filter({ hasNotText: /pliers/i }),
).toHaveCount(0); // no name without "pliers"
```

- Filter the **headings**, not the cards: `hasNotText` on a card checks all of its text.
- `.all()` is fine only after an assertion has proved the list is loaded, and when each item needs its own action.
- **Lesson:** make every new test fail once before trusting it.
- Docs: [locator.all()](https://playwright.dev/docs/api/class-locator#locator-all), [Filter by text](https://playwright.dev/docs/locators#filter-by-text).

### TypeScript from these sessions

- **Type inference** [TS]: TypeScript gives a variable the type of what you assign. `allInnerTexts()` returns `Promise<string[]>`; `await` unwraps it, so `const shown = await ...allInnerTexts()` is a `string[]`. Without `await`, `shown` is the promise, and `shown.push(...)` fails: "Property 'push' does not exist on type 'Promise<string[]>'". Write types yourself on parameters and return types; give an empty array a type (`const list: string[] = []`). [Handbook: Type inference](https://www.typescriptlang.org/docs/handbook/type-inference.html)
- **Adding `async` to a method with a written return type** [TS]: ✘ `async taskCardInColumn(...): Locator` → `npm run typecheck` reports "The return type of an async function or method must be the global Promise<T> type". A method that only builds a locator gets no `async`.
- **`[]` as a type** [TS]: the empty tuple, an array that must always be empty. ✘ `Promise<[]>` ✔ `Promise<string[]>`. A type describes every value a function could return, not just today's.
- **`return` ends the whole function** [JS], wherever it is. In "all names contain X", return `false` inside the loop as soon as one fails, and `true` after the loop. ✘ an `else { return true; }` inside the loop answers after checking only the first item.
- **`&&` stops early** [JS] (short-circuit): if the left side is `false`, the right side never runs. `texts.length === patterns.length && texts.every(...)` never reads `patterns[index]` past the end.
- **`every((item, index) => ...)`** [JS]: calls the function once per item with its position, and returns `false` as soon as one fails. On `[]` it returns `true` (nothing failed), so it can't tell "all good" from "nothing there". [MDN: every](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every)
- **`regex.test(text)`** [JS]: `true` if the text matches. `/^Romans/.test('Ancient Romans...')` is `false`: `^` only matches at the start.
- **`toSorted` vs `sort`** [JS]: `toSorted` returns a sorted copy; `sort` changes the original array. `a.localeCompare(b)` returns negative, 0 or positive to order each pair; `{ sensitivity: 'base' }` ignores case and accents. [MDN: toSorted](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted)

## TypeScript type system (Extra, Part 1)

Extra session, not in the plan: the type features interviewers ask about, and where our repo uses them.

### What runs a `.ts` file

- `node file.ts` [Node-npm] **strips** types. It deletes the type parts, runs what's left, and never checks them.
- `npx playwright test` [PW] **converts** each `.ts` file to JavaScript before running it. Converting can write new code, so it also handles syntax Node can't strip (e.g. `enum`).
- Only `tsc` **checks** types. In our repo that's `npm run typecheck` (`tsc --noEmit`: check, write no files).
- Proof: an object missing a property still runs with `node`, and `toList<string>(42)` prints `[ 42 ]`. Only `npx tsc --noEmit` reports the mistake. That's why `typecheck` is one of our checks and runs in CI.
- Docs: [Node: TypeScript](https://nodejs.org/api/typescript.html)

### `type` vs `interface`

- `type` and `interface` are two keywords that both give a name to an object's shape: `type AccountDetails = { fullName: string; ... }`.
- The keyword only gives the name. What's to the right of `=` decides the kind: `{ }` with properties is an object type; values joined by `|` are a union.
- Only `interface` merges: two `interface Topic` blocks with the same name join into one (declaration merging). Two `type Topic` → `npm run typecheck` reports "Duplicate identifier 'Topic'".
- Only `type` can be a union: `type ResetAction = 'accept' | 'dismiss'`. An interface can only list properties (a property can still have a union type).
- Extending: `interface B extends A { ... }` or `type B = A & { ... }` (`&` = has everything from both).
- Our repo uses `type` for both kinds: objects (`AccountDetails`, `FactDetails`, `Fixtures`) and unions (`TaskBoardColumn`, `ResetAction`). One keyword, and nothing merges by accident. The handbook prefers `interface` until you need `type`; both are fine if a team stays consistent.
- A type is not a value: `createAccount(AccountDetails)` → `npm run typecheck` reports "'AccountDetails' only refers to a type, but is being used as a value here." ✔ pass a real object: `createAccount({ fullName: 'Alan Test' })`.
- C# trap: a TS interface is only a shape check, removed before the code runs. Any object with the right properties fits, with no `implements`. And an object needs no class: `{ fullName: 'Alan Test' }` is one.
- **Interview line:** "Both name an object's shape. Only an interface merges, and only a type can be a union, so we use type throughout for one consistent style. Neither exists when the code runs."
- Docs: [Handbook: type aliases vs interfaces](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#differences-between-type-aliases-and-interfaces)

### Literal unions, more

- Basics: [Union types and literal unions](#union-types-and-literal-unions).
- Inline (`action: 'accept' | 'dismiss'`) or named (`ResetAction`): name it once a spec passes the values. Ours are named and exported.
- Union or `string`: a union is a fixed set (`TaskBoardColumn`: the 3 column headings). Use `string` when the content varies (a fact the user types).
- Narrowing a parameter: [Type narrowing](#type-narrowing).
- ✘ A catch-all `else` that treats "anything else" as the last value: add a 4th value and it silently lands there. ✔ Name every value and end with `throw`, or add `const unhandled: never = column;` so `npm run typecheck` fails when a new value isn't handled.
- A `string` from JSON (e.g. `topics.json`) is just `string`. TypeScript can't know it's one of the union's values, so check it at runtime first (type guards, Part 2).
- **Interview line:** "A literal union lists the exact allowed values, so a typo fails `typecheck` in seconds, not a test after a timeout. It's gone at runtime, so outside data still needs a runtime check."

### Enums vs literal unions

- `enum Transport { Rocket = 'rocket' }` [TS] becomes a real object when the code runs. A union disappears.
- TypeScript usually checks a value by what it contains, so `'accept'` fits `ResetAction`. An enum is checked by its name: a `Transport` parameter rejects the string `'rocket'`, and only `Transport.Rocket` fits.
- Not erasable: Node can't just delete it, so `node file.ts` stops the whole file with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`. With the `erasableSyntaxOnly` option on (not in our tsconfig), `tsc` reports TS1294.
- Still OK: in a codebase that already uses enums, or code only run through a converter (Playwright handles them).
- Our choice: literal unions. When you also need the values as a list to loop over: `as const` (Week 10 Day 1).
- **Interview line:** "I prefer literal unions to enums: same typo checking, nothing left at runtime, plain strings accepted, and Node can run the file directly. I'd use `as const` when I also need the values as a list."
- Docs: [Handbook: enums](https://www.typescriptlang.org/docs/handbook/enums.html), [erasableSyntaxOnly](https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly)

### Generics

- A generic is a function, method, class, interface or type with a **type parameter**: a placeholder in `< >`. `function toList<T>(value: T): T[]`.
- A **type argument** is the real type that fills it: `toList<string>('a')`. Where a generic is declared, `<T>` is a parameter; where it's used, `<string>` is an argument (same as values: [Variable, property, parameter, argument](#variable-property-parameter-argument)). Usually TypeScript works it out from the value (inference).
- In our repo: `Promise<void>` on every async page-object method; `base.extend<Fixtures>` in `tests/fixtures/index.ts` (`Fixtures` is the type argument); `Partial<AccountDetails>` in `CreateAccountPage.createAccount`.
- The type you pass in decides the type you get back: `toList('a')` returns `string[]`, `toList(42)` returns `number[]`. ✘ With `any` instead of `T`, the result is `any`, so a typo like `.toUpperCse()` isn't caught.
- Not needed when a function only ever works with one type: write that type.
- You can check a value at runtime, never `T`: it's removed before the code runs.
- Every `async` function returns `Promise<T>`, with or without `await` inside it. So `await` goes where the result is used: ✘ `const texts = readCardTexts(page);` (a Promise, no `length`) ✔ `const texts = await readCardTexts(page);`.
- C# trap: no `typeof(T)` or `new T()`; `T` doesn't exist at runtime.
- **Interview line:** "A generic lets one function keep the exact type of what it's given, like `Promise<string[]>` or `test.extend<Fixtures>`. It's safer than `any` because the type you pass in is the type you get back, and it's all gone at runtime."
- Docs: [Handbook: generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)

## TypeScript type system (Extra, Part 2)

### Utility types: `Partial`, `Pick`, `Omit`, `Record`

- A utility type [TS] builds a new type from a type you already have. You don't write the properties twice.
- `Partial<AccountDetails>`: the same 5 properties, but each one may be missing.
- `Pick<AccountDetails, 'email' | 'password'>`: only those 2 properties.
- `Omit<AccountDetails, 'acceptTerms'>`: every property except that one.
- `Record<Difficulty, number>`: an object with exactly the keys `Easy`, `Medium` and `Hard`, each holding a number. Leave one out and `npm run typecheck` reports: "Property 'Hard' is missing".
- Where we use it: `createAccount(details: Partial<AccountDetails>)` in `CreateAccountPage.ts`. A validation test can leave a field empty on purpose.
- And in `create-account.spec.ts`: `validAccount(overrides: Partial<AccountDetails> = {}): AccountDetails`. The test gives only the fields it wants to change. It gets back a full account.
- Rule: a parameter can be loose (`Partial`), because callers give only what they need. A return type should be exact, because the caller relies on it.
- ✘ Returning `Partial<AccountDetails>`: every field becomes `string | undefined`, and `signIn(account.email, ...)` fails the type check. ✔ Return the full `AccountDetails`.
- Watch out: `Omit` doesn't check the key names. `Omit<AccountDetails, 'emial'>` removes nothing and reports nothing. `Pick` does check.
- Don't stack them (`Partial<Omit<Pick<...>>>`). Give the type its own name instead.
- Coming up: `Record` in Week 6 Day 1, `Pick` and `Omit` in Week 9 Day 4.
- **Interview line:** "I build related types from one source type, so they can't drift apart. Our account builder takes `Partial<AccountDetails>` and returns a full `AccountDetails`."
- Docs: [Handbook: utility types](https://www.typescriptlang.org/docs/handbook/utility-types.html)

### Type guards

- A type guard is a check inside an `if` that runs when the code runs. TypeScript reads the same check and narrows the type inside the `if`.
- Types are deleted before the code runs. So a guard can never ask "is this a `TextWidget`?". It can only look at the value itself.
- `typeof value === 'string'` [JS]: checks the kind of value (string, number, boolean...). Watch out: `typeof null` and `typeof []` are both `'object'`.
- `value instanceof Date` [JS]: checks the object was made from that class. It only works with classes, never with our types.
- `'text' in value` [JS]: checks the object has a property called `text`. The property name goes on the left, in quotes. The object goes on the right.
  - ✘ `value in TextWidget`: `TextWidget` is a type, not an object.
  - ✘ `'TextWidget' in value`: always false. The object has no property with that name.
  - ✔ `'text' in value`: only a `TextWidget` has `text`.
- A custom guard is your own function with the return type `value is Difficulty`. TypeScript believes it completely, so its body must be right.
  - ✘ `if (value === 'Easy' || value === 'Medium' || 'Hard') { return true; }`: `'Hard'` on its own counts as true, so this returns `true` for any string, and nothing reports it.
  - ✔ `return value === 'Easy' || value === 'Medium' || value === 'Hard';`
- Where we use the same idea: `CreateAccountPage.ts`, `if (details.fullName !== undefined)`. Outside the `if`, the type is `string | undefined`. Inside, it's `string`, so `fill()` accepts it.
- `const` vs `let`: `const a = 'Hard'` has the type `'Hard'`. `let b = 'Hard'` has the type `string`, because it could change later. Data from a JSON file is always the wide `string`, so it needs a guard.
- C# trap: C# can check `value is TextWidget` while the code runs. TypeScript can't, because the type is gone.
- Coming up: a custom guard for API replies in Week 7 Day 2, and `error instanceof Error` in Week 8.
- **Interview line:** "Types are gone at runtime, so a guard checks the value: its `typeof`, its class or its properties. TypeScript then narrows the type from that check. A custom guard is trusted completely, so I keep its body simple."
- Docs: [Handbook: narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)

### `unknown` vs `any`

- Both types accept every value. The difference is what you can do next.
- `any` switches type checking off. `const a: any = 'Space'; a.toFixed(2);` passes `npx tsc --noEmit`, then crashes in `node` with "TypeError: a.toFixed is not a function".
- `unknown` means "not known yet". You can't use it until a guard proves what it is. `u.toUpperCase()` makes `npx tsc --noEmit` report "'u' is of type 'unknown'", before anything runs.
- Use `unknown` for data from outside your code: a JSON file, an API reply, a `catch` error. Check it once, where it comes in.
- `JSON.parse` and Playwright's `response.json()` return `any`. ✔ Write `const data: unknown = JSON.parse(text);` so you're forced to check it.
- `JSON.parse('30')` gives the number 30. The quotes only hold the JSON text. `JSON.parse('"30"')` gives the string '30'.
- `as Topic` only tells TypeScript the type. It checks nothing. A guard proves it.
- Who stops `any` in our repo:
  - an `any` you don't write (`function signIn(email) {}`): TypeScript's `strict` option, set in `tsconfig.json`
  - an `any` you write (`const a: any`): ESLint only (`no-explicit-any`, in the rule set on `eslint.config.mjs` line 30)
- Coming up: API replies in Week 7 Day 2, `catch` errors in Week 8.
- **Interview line:** "Both accept anything, but `any` turns the checks off and lets mistakes reach runtime. `unknown` forces a guard first. I use `unknown` for outside data and ban `any` with strict mode and lint."
- Docs: [Handbook: unknown](https://www.typescriptlang.org/docs/handbook/2/functions.html#unknown)

### Also from this session

- Top-level code [JS]: a file runs from top to bottom, so code can sit outside any function. Our specs' `test(...)` calls are top-level. A page-object file should only declare things, never do things.
