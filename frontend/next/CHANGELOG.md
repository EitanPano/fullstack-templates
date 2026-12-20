# Changelog

## 8.0.0 — 2026-12-20

Bun 1.5 is the floor.

### Breaking

- `engines.bun` is `>=1.5.0`, `packageManager` is `bun@1.5.0` and the generator checks `bun` 1.5 or later.
- The `Dockerfile` copies Bun from `oven/bun:1.5-alpine`.

## 7.2.0 — 2026-12-08

A complete default set of design tokens ([ADR 0024](../../docs/adr/0024-design-token-defaults.md)). No file of a generated project moves and no existing token changes.

### Added

- `setup/_typography.scss`: `--text-4xl`, `--text-5xl`, `--leading-heading`, `--tracking-tight`, `--weight-bold`, `--measure`; the radius steps `--radius-sm`, `-md`, `-lg`, `-pill` derived from the brand's `--radius`; motion `--duration-fast`, `-base`, `-slow` and `--ease-out`, `-in`, `-in-out`; `--section-gap` (48 px, 64 px from `lg`).
- `--shadow-3` in the light and dark themes, for an overlay or dialog.

### Changed

- The shipped sheets use the tokens instead of literal durations, easings, `999px`, `calc(var(--radius) - 2px)` and the dialog's `--shadow-2`; the dialog now casts `--shadow-3`, and some entrance and exit timings land on the new scale.

## 7.1.0 — 2026-12-08

The e2e suite can run beside another package's suite ([ADR 0023](../../docs/adr/0023-e2e-suites-side-by-side.md)).

### Added

- `E2E_API_PORT`: set to a port, the suite starts its API there (`PORT`), on a database of its
  own named after the port (`app_e2e` becomes `app_<port>_e2e`; an explicit `E2E_DATABASE_URL`
  still wins), and every address that names the API follows. Unset, nothing changes;
  `E2E_BASE_URL` ignores it.
- The provenance file marks the package `e2eIsolated: true` and lists what its suite starts
  under `e2eDependsOn`.

## 7.0.0 — 2026-12-01

Node 26, the active LTS line, is the floor.

### Breaking

- `engines.node` is `>=26.0.0` and the generator checks `node` 26 or later; `@types/node` is 26.x.
- Both `Dockerfile` stages are `node:26-alpine`.

## 6.0.0 — 2026-11-29

The frame by the directory's type, the auth group in one folder, and one term set: login, signup, logout ([ADR 0022](../../docs/adr/0022-shell-by-type.md), which supersedes ADR 0010 D1 and D2). A generated app opens with a header (the display name as the home link, theme tokens only), the `Main` nav in the header (`site`, `platform`, any other directory) or in a side nav (`app`, `admin`), a phone sheet for the nav, and the controls: the user menu with the server's `auth`, the theme menu without. A project generated from 5.x keeps its tree; there is no migration tool.

### Breaking

| What | Before | Now |
| --- | --- | --- |
| Main group | `app/(site)/` (`SiteLayout`, `SiteError`, `SiteNotFound`, `.site-not-found`) | `app/(main)/` (`MainLayout`, `MainError`, `MainNotFound`, `.main-not-found`); its `layout.tsx` renders `layout/app-main-layout/` with `NAV`. "site" now names only the type. |
| Routes | `/sign-in`, `/sign-up` | `/login`, `/signup` (`app/(auth)/login/`, `app/(auth)/signup/`); `safeNextPath` refuses them as a `next`. |
| Auth screens | `sign-in/_components/{sign-in,sign-in-form}`, `sign-up/_components/{sign-up,sign-up-form}`; `SignIn`, `SignInForm`, `SignUp`, `SignUpForm` | `login/_components/{login,login-form}`, `signup/_components/{signup,signup-form}`; `Login`, `LoginForm`, `Signup`, `SignupForm`. Titles and buttons read Login, Signup, Logout (`Logging in…`). |
| Auth group pieces | `shared/components/auth-card/`, `layout/app-auth-loading/` (`AppAuthLoading`) | `app/(auth)/_components/auth-card/` (its sheet unlayered now), `app/(auth)/_components/auth-loading/` (`AuthLoading`). |
| Actions and constants | `signIn`, `signUp`, `signOut`; `signInSchema`, `signUpSchema`, `SignInInput`, `SignUpInput`; `SIGN_IN_COPY`, `SIGN_UP_COPY`; `SIGN_IN_PATH` | `login`, `signup`, `logout` (the action file imports `services/auth` as `authApi`); `loginSchema`, `signupSchema`, `LoginInput`, `SignupInput`; `LOGIN_COPY`, `SIGNUP_COPY`; `LOGIN_PATH`. |
| Copy | "Sign in to continue.", "Sign in again.", "Sign in instead.", "Too many sign-in/sign-up attempts" | "Log in to continue.", "Log in again.", "Log in instead.", "Too many login/signup attempts". |
| Account controls | `layout/app-account-menu` (async), `layout/app-account-menu-skeleton`, `layout/app-sign-out-item.tsx`, `AppUserMenu` (a client avatar menu with an items slot) | `layout/app-user-menu/`: `AppUserMenu` (async, reads the session, `settingsHref?`) over `AppUserMenuDropdown` (signed out: Login, Signup, Theme; signed in: the email, Settings when passed, Theme, Logout); `layout/app-user-menu-skeleton/` is the `Suspense` fallback. All under `server:auth`. |
| Theme control | `AppThemeMenu`, items only | `AppThemeMenu` standalone (a `Theme` button and its menu) or, with `items`, the labelled group inside another menu. |
| Toaster | `shared/components/toaster/` mounted by `app/layout.tsx`, reading the theme | `layout/app-toast-host/` (`AppToastHost`) mounted by `app/layout.tsx` after every group; `Toaster` takes `theme` and stays the primitive and facade, with `toastError`. |
| Frame | none: `(site)/layout.tsx` was the skip link and `main` | `layout/app-main-layout/`, `app-header/`, `app-side-nav/` (`onlyWhen: sidenav`), `app-menu/` (`aria-current="page"`; the path read in `Suspense`, so a catch-all route still prerenders), `app-nav-sheet/` (`Open navigation`, the `Navigation` dialog). |
| Profile | `SignOutButton` (`sign-out-button.tsx`), "Sign out" | `LogoutButton` (`logout-button.tsx`), "Logout". |
| e2e helpers | `fillSignIn`, `fillSignUp`, `signOutThroughUi` | `fillLogin`, `fillSignup`, `logoutThroughUi`. |
| `AGENTS.md` | `layout/` as "app chrome"; The shell: no header | The `layout/` rule (what stays on screen around `main`, and the connected controls it composes), the auth group, the frame per type, rows for a header control, the side nav and a footer (`layout/app-footer/` by need); The shell says the first frontend task's `shell` line restyles or replaces the frame and `shell.spec.ts` changes with it. 6598 words before, 6583 after. |

Tests removed, with their successors:

| Removed | Successor |
| --- | --- |
| `layout/app-account-menu/app-account-menu.test.tsx` (avatar and email, sign-out item, signed-out link) | `layout/app-user-menu/app-user-menu.test.tsx` › `AppUserMenu (the session read)` and `AppUserMenuDropdown` › Logout runs the action |
| `app-user-menu.test.tsx` › theme offers, switches, unresolved theme | `app-theme-menu.test.tsx` (items and standalone) and `app-user-menu.test.tsx` › switches the theme from the menu |
| `app-user-menu.test.tsx` › items slot above the theme choices | `app-user-menu.test.tsx` › the item order signed out, signed in, and with Settings |
| `app/(site)/layout.test.tsx` › no banner, navigation or contentinfo | `app/(main)/layout.test.tsx` › one main, a banner holding a link home, no contentinfo; the Main navigation by type |
| `shell.spec.ts` › the 404's only control is "Back to the start" | the same tests: the 404's control and the header's controls, each 44 px on the phone |

### Added

- Unit tests: `app-menu`, `app-header`, `app-side-nav`, `app-nav-sheet`, `app-toast-host`, `app-user-menu-skeleton`; `folders.test.ts` refuses an auth frame, loading or error in `layout/` and, with auth, checks the auth group whole in `app/(auth)/`.
- `shell.spec.ts`: a banner holds a link to `/`; the `Main` navigation inside the banner (`@nosidenav`) or outside it (`@sidenav`); the banner holds `Account menu` with auth, `Theme` without; on the phone `Open navigation` opens the `Navigation` dialog with the nav entries and choosing one closes it. `auth.spec.ts`: the user menu leads a visitor to the login screen.
- Case `site`: the `site` directory with auth on.
- Icons `MenuIcon`, `SettingsIcon`, `SunMoonIcon`.

## 5.0.0 — 2026-11-24

The generated client follows the server's sample rename: `/api/module` is `/api/entity`, `getApiModule*`, `postApiModule`, `patchApiModuleById` and `deleteApiModuleById` are `getApiEntity*`, `postApiEntity`, `patchApiEntityById` and `deleteApiEntityById`, and `Module`, `ModulePage`, `CreateModuleBody`, `UpdateModuleBody` are `Entity`, `EntityPage`, `CreateEntityBody`, `UpdateEntityBody`. Re-run `bun run api:types` after the server moves. No behaviour change.

The role-change line in `AGENTS.md` names the role list in this package's `.doc/architecture.md` instead of "this file" ([ADR 0019](../../docs/adr/0019-package-docs.md)). A project generated earlier changes "and this file, after the server's roles and the `contract` command" by hand.

### Breaking

- Library facades move into `services/` (ADR 0018): `shared/utils/validation.ts` → `services/validation.ts`, `shared/utils/date.ts` → `services/date.ts`, `shared/utils/cn.ts` → `services/cn.ts`, tests with them. A project generated from 4.x keeps `shared/utils/`; to adopt this, move the three files (and their tests) and change the imports to `@/services/validation`, `@/services/date` and `@/services/cn`. `shared/utils/` keeps only helpers that import no library (`initials.ts`).
- The facade tier: a file in `services/` that `eslint.config.mjs` lists (`FACADES`) as one library's importer is imported by every layer, `shared/` and `core/config` included, and imports its library and the types of `models/` only, never another file of `services/` (a `no-restricted-imports` block on the facade files). Any other `services/` file keeps its rule. `client-server-import` takes the list, so a Client Component may import a facade. `eslint-boundaries.test.ts` gains the cases for it.

## 4.0.0 — 2026-11-12

The layer names of the single-page templates, and their styling system (ADR 0012). `app/` stays as the pages layer, and `widget/`, `feature/`, `entity/` and the Feature-Sliced `shared/` give way to `layout/`, `services/`, `actions/`, `store/`, `models/`, `shared/`, `core/` and `styles/`; Tailwind and the copied shadcn primitives give way to React's kit on a global SCSS tree in cascade layers, with a sibling `.scss` beside every page and component. A project generated from 3.x keeps its tree; there is no migration tool.

### Breaking

| What | Before | Now, and what a project generated before does |
| --- | --- | --- |
| Tree | `app/` for routing, `widget/<section>/`, `feature/<action>/`, `entity/<noun>/`, `shared/{ui,lib,api,auth,config}` | `app/` is the pages layer (a route's own pieces in `app/<route>/_components/`), `layout/app-<name>`, `services/<noun>.ts` (the entity's API calls: `services/auth.ts`, `services/user.ts`), `actions/<noun>/` (one folder per noun: `<noun>.ts`, the `'use server'` file, with its `<noun>.form.ts` (schema) and `<noun>.copy.ts`), `store/` (named, ships no file), `models/<noun>/{interface,type,enum,constant}.ts`, `shared/{components,utils}`, `core/{actions,auth,config}`, `styles/`. |
| Generated client | `src/shared/api/generated/`, `client.ts`, `call.ts`, `index.ts` | `src/services/generated/`, `services/client.ts`, `services/call.ts`; the contract's types reach the rest of the code through `models/<noun>/type.ts`. `openapi-ts.config.ts` writes to the new path: re-run `bun run api:types` after moving. |
| Kit and its API | `shared/ui/*` (shadcn, class lists), `shared/ui/pattern/*`, `shared/ui/form/*` | `shared/components/<name>/` and `shared/components/form/` (with the form controls), ported from `frontend/react/base`, each with its sibling sheet. Only `confirm-dialog`, `error-state`, `toaster` and the `form/` bindings are Client Components. `AuthCard` and the patterns keep their names; `AuthCardSkeleton` is `layout/app-auth-loading`; `SkipLink` is inline in `app/(site)/layout.tsx`; `UserMenu`, `ThemeToggle` and the account menu are `AppUserMenu`, `AppThemeMenu` and `AppAccountMenu` in `layout/`; `NavEntry` is `models/nav/interface.ts`. `Button` variants are `primary`, `secondary`, `ghost`, `danger` and `link` (`default` is `primary`, `destructive` is `danger`, `outline` is gone) and `size` is `sm` or `icon` (`xs`, `lg` and the other icon sizes are gone). |
| Styling system | Tailwind 4 utility classes, one `app/globals.css` with `@theme inline`, `cn` over `tailwind-merge` | Global tree `styles/{styles.scss,setup/,themes/,basics/}` in `@layer setup, themes, basics, kit`; BEM classes composed with `cn` (`clsx`); a sheet under `shared/components/` is in `@layer kit { }`, every other sibling sheet is unlayered and beats it. `app/layout.tsx` imports Inter, `themes/brand.css` and `styles.scss`. An old project keeps Tailwind. |
| Packages | `tailwindcss`, `@tailwindcss/turbopack` (and its loader rule in `next.config.ts`), `tw-animate-css`, `tailwind-merge`, `class-variance-authority`, the shadcn CLI step and `components.json` | Removed. `sass-embedded` arrives; `next.config.ts` sets `sassOptions` with `src/styles` as the load path. |
| Theme attribute | `next-themes` with `attribute="class"`; dark values under `.dark` | `attribute="data-theme"`; dark values under `[data-theme='dark']` in `themes/brand.css`. The generator's brand block is unchanged in content. A product's `dark:` styles must move to `[data-theme='dark']`. |
| Unit tests | All in `tests/unit/` | Beside their source (`src/**/*.test.ts(x)`); `tests/unit/` keeps the tooling checks `eslint-boundaries`, `styles-tree`, `folders`, `density`, `use-cache`, `screen-routes`, `e2e-base-url` and, with a database, `e2e-database-url` (and `proxy-config` with auth). `vitest.config.mts` includes both places. |
| Lint rules | Feature-Sliced element rules; `client-server-import` named `server/` folders | The layer table of `AGENTS.md` (`eslint-plugin-boundaries`, `no-unknown-files` on, `services/generated` an element of its own); `client-server-import` names `services/` and `core/auth/`; new `route-components` (a `_components/` file is imported only from the folder that holds it and the folders below it); a stylesheet import is the owner's sibling, and only `app/layout.tsx` and `app/global-error.tsx` load the global tree; new `style` attribute rule; `fetch(` and `revalidatePath` only in `services/`, `process.env` only in `core/config/env.ts`. |
| `AGENTS.md` | Feature-Sliced layer map, shadcn and Tailwind styling | Rewritten on the new tree under the same five headings: the recipe is file by file (`models/post/type.ts`, `services/post.ts`, `actions/post/post.ts`, a route's `_components/`), Styling states the layers and the two homes. |

### Added

- The sign-up endpoint is `POST /api/auth/signup` (the servers renamed `register`): the regenerated client calls `postApiAuthSignup`, the form extends `zPostApiAuthSignupBody`, and the e2e helper is `signupThroughUi` (was `registerThroughUi`). The `/sign-up` URL is unchanged. A project generated before keeps `postApiAuthRegister` until it regenerates against a server on the new contract.
- `src/styles/` (React's tree: `setup/`, `themes/`, `basics/`) and a sibling `.scss` beside every page, layout and component; `tests/unit/styles-tree.test.ts` (owner, import-last, layer and `app-` scans) and `tests/unit/density.test.ts` (compiled 36, 32 and 44 px), both ported from React.
- `eslint-rules/route-components.mjs`, and lint cases for it, for the `style` attribute and for stylesheet imports.
- `shared/utils/validation.ts`: the one file that imports zod and its form resolver. Every schema, the tests' included, is built and run with its named functions (`text`, `object`, `extend`, `check`, `validate`, `formResolver`, …), and it holds the global message map; lint refuses `zod` and `@hookform/resolvers` anywhere else, so a library switch is that file and the client generator's plugin.
- Every external library behind one facade (after `validation.ts`): `lucide-react` by `shared/components/icons.ts` (`IconComponent` for the type), `sonner` by `toaster/toaster.tsx` (`toastError`), `next-themes` by `shared/components/theme/theme.tsx` (`ThemeProvider`, `useAppTheme`), `next-safe-action` and its form adapter by `core/actions/safe-action.ts`, `core/actions/field-errors.ts` (`returnFieldErrors`, used by `services/call.ts`) and `form/action-form/action-form.ts` (`useServerAction`, `useActionForm`); `clsx` and `date-fns` keep `cn.ts` and `date.ts`. Lint refuses each outside its facade, `radix-ui` outside `shared/components/` and `react-hook-form` outside `shared/components/form/`, with a refused and an allowed case each in `eslint-boundaries.test.ts`. Tests mock the facade, not the library.
- `tests/unit/folders.test.ts`: `models/` holds only `<entity>/{interface,type,enum,constant}.ts`, a component of two or more files is a folder, no top-level `components/`, `actions/` holds one folder per noun.
- `src/store/` as a named layer in the lint and `AGENTS.md`; no file ships.
- The tools skip markers in `src/services/generated` (React and Vue, which share the directory, generate as before).

### Removed

- Tailwind, shadcn and their packages (see Breaking), `components.json`, `app/globals.css`.
- `widget/`, `feature/`, `entity/` and the Feature-Sliced `shared/ui`, `shared/lib`, `shared/api`, `shared/auth` and `shared/config`.
- The `.dark` class selector and `@custom-variant dark`.

## 3.1.0 — 2026-11-11

Generates correctly without a server (ADR 0011). A stack's output is unchanged; a frontend generated alone now carries nothing that reaches a server.

### Added

- `onlyWhen.server` (object form) gates what exists only with a server: `src/shared/api/` (the generated client, `createApi`, `call` and the error-envelope copy), `openapi-ts.config.ts`, and the unit tests of those (`api-client`, `call`, `config-client-ip`). `src/shared/config/env.ts` and `.env.example` stay in every plan; only their API lines (`API_URL`, `CLIENT_IP_HEADER`) carry `@server` markers. It removes the `api:types` script and the `@hey-api/openapi-ts` package.
- `@server` markers in shared files: the API web server of `playwright.config.ts` (its `API_URL` for the app), and the matching lines of `README.md` and `AGENTS.md`. `AGENTS.md › Adding a feature` lists what arrives with a server and says the harness adds it (`scripts/scaffold.mjs`).
- Case `alone` runs its e2e: Playwright starts only the production build; `smoke.spec`, `shell.spec` and `screens.spec` run as in a stack. No spec is gated or removed.

### Changed

- `AGENTS.md` for a lone package: the client-specific parts of the Adding-a-feature recipe (`call(getApiX(...))`), Reads, Mutations, Forms (generated request schema), Errors (the client, `call` and the copy table) and Deployment (Compose service, `API_URL`, client address, production recipe, refresh rotation) are `@server` text; a one-line variant stands where the reader needs one.
- Generated alone, the package carries no `shared/api`, no `api:types` script and no contract command.

### Kept

- The lint rules in `eslint.config.mjs` (and their cases in `eslint-boundaries.test.ts` and `use-cache.test.ts`) still name `shared/api` and `shared/config/env.ts`: they lint invented files and hold when the server's client arrives.

### Fixed

- `Form` renders `method="post"`. Until a page hydrates, a submit is the browser's own, and a form without a method is a GET: a visitor who pressed "Sign in" before the scripts ran got the email and the password in the URL (`/sign-in?email=…&password=…`), so in the browser's history and in access logs. A POST to the page re-renders it. Present since 2.0.0. `auth.spec` proves it with the page's scripts blocked.
- `Form` sets `data-hydrated` once React owns it, and the e2e helpers `fillSignIn` and `fillSignUp` wait for it: a click that won the race against hydration failed a journey at random.

## 3.0.0 — 2026-11-11

No template chrome and no example screen (ADR 0010). A generated app is a skip link, one `main` and an index route of one `h1` and one line of copy. A project generated from 2.x keeps its header, footer and status page as its own code; there is no migration tool.

### Breaking

| What | Before | Now, and what a project generated before does |
| --- | --- | --- |
| Site layout | `(site)/layout.tsx` rendered `AppShell`: skip link, header with the brand, nav and account slot, `main`, footer | The skip link and the one `main`, nothing else. Header, navigation and footer are product code: a component in `shared/ui/pattern/` that the layout renders between `<SkipLink />` and `<main>` (`AGENTS.md › The shell`). An old project keeps its `AppShell`. |
| `shared/ui/pattern/app-shell.tsx`, `mobile-nav.tsx`, `nav-links.tsx` | The shell, the phone sheet, the nav links | Deleted. New: `skip-link.tsx` and `nav-entry.ts` (the `NavEntry` type, which `app/nav.ts` imports; it left `nav-links.tsx`). |
| Page container | `main` carried `max-w-5xl`, gutters and padding | `main` has no width and no padding; `Page` owns them (`mx-auto w-full max-w-5xl px-4 py-6 sm:px-8`). The site group's `loading.tsx`, `error.tsx` and `not-found.tsx` now wrap their content in `Page`, as do the index, profile and forbidden pages. A route that renders without `Page` is full-bleed. An old project that adopts the new `Page` must drop the container from its `main`, or the two stack. |
| Example screen | `entity/health`, `feature/refresh-health`, `widget/system-status` and the home page's status card | Deleted with their five unit tests. The index route is the display name as its one `h1` and "Replace this page with the first screen."; it calls no API. The server keeps `/api/health` for deploy probes. |
| Sign out | A menu item in the header's account menu | The profile page's header carries a Sign out button (`feature/auth/ui/sign-out-button.tsx`, the same action; with the server's auth). `widget/account-menu`, `UserMenu` and `ThemeToggle` stay, tested, rendered by no template file, for the product to place. |
| `AGENTS.md` | The health slices were "the worked example" | `Adding a feature` is a code block per step (a read, a mutation, a widget, a page) and a paragraph, "The shell"; the layer list and `Styling` name `UserMenu` as the control the product places (`ThemeToggle` is its theme items, for a menu the product writes). |
| e2e | `shell.spec.ts` asserted the banner, contentinfo and Primary navigation, the phone menu and the theme menu; `smoke.spec.ts` anchored on Refresh; the auth journeys read the account menu | See the pairs below. `signOutThroughUi` keeps its signature but goes to `/profile`; `openAccountMenu` and `closeAccountMenu` are gone, `expectSignedIn` (the profile page names the email) replaces them. |

### Changed

- `tests/unit/use-cache.test.ts` no longer requires a cached loader to exist: it proves its rule on seeded sources (one refused source per forbidden import, one allowed, two skipped) and still scans the real `src`.
- `tests/unit/eslint-boundaries.test.ts` invents `entity/post`, `feature/rename-post` and `widget/post-list` where it named the deleted health slices; every case is the same.

### Assertions and their successors

No assertion is dropped without a successor; nothing is skipped or focused.

| Dropped | Now covered by |
| --- | --- |
| `shell.spec`: the page has `banner`, `main`, `contentinfo` and a Primary `navigation` | `shell.spec`: exactly one `main` with id `main`; `site-layout.test.tsx`: one `main`, no banner, navigation or contentinfo landmark. The header, footer and navigation are gone with ADR D1. |
| `shell.spec`: an unknown URL answers 404 with the banner visible | `shell.spec`: answers 404 and renders inside `main` |
| `shell.spec`: touch targets are 44 px (menu button, brand, account menu, Refresh), also at compact density | `shell.spec` `@phone`: every visible control on the 404 is at least 44 px, also at compact density (the controls it measured are gone with ADR D1 and D3) |
| `shell.spec`: the phone menu and its Close are 44 px | Gone with the phone menu (ADR D1); `close-button.test.tsx` still pins the sheet and dialog Close at 44 px |
| `shell.spec` `@desktop`: Refresh and the account menu are 36 px, 32 px compact | `shell.spec` `@desktop`: the 404's home control is 36 px, 32 px compact; `button-sizing.test.tsx` pins the icon button sizes |
| `shell.spec`: the theme menu switches to dark and survives a reload | The write: `theme-toggle.test.tsx` (and `user-menu.test.tsx`) prove the toggle asks next-themes for the chosen theme. The read: `screens.spec.ts` stores a theme before the page loads and asserts the `html` class after it, so a stored choice is applied on load. The reload round trip itself is next-themes' behaviour and is no longer asserted end to end. |
| `smoke.spec`: the home page reaches the API and shows its status; Refresh pings it again with a toast | No successor: the behaviour is gone with the example screen (ADR D3), and so is the e2e that reached the API for free. With auth off, no e2e reaches the API until the product's first read; with auth on, the auth journeys do. `smoke.spec` now asserts the index route is one `h1` inside `main` and passes axe; the placeholder's copy is proven by `home-page.test.tsx`. |
| `app-shell.test.tsx`: landmarks, skip link, one `main`, brand link, account slot, nav entries, `aria-current`, the sheet | `site-layout.test.tsx`: skip link first, one `main`, no banner, navigation or contentinfo. The rest is gone with the header and navigation (ADR D1). |
| `health-badge`, `health-loader`, `refresh-health-action`, `refresh-health-button` and `system-status` tests | Gone with the health slices (ADR D3) |
| `use-cache.test.ts`: finds the cached loaders | Seeded sources, and `src` has files to scan |
| `auth.spec`, `auth-support`: the signed-in account menu names the email; the visitor has no Sign in link; the account slot settles before the scan | `expectSignedIn`: `/profile` names the email, so a visible email means signed in; `a signed-in account is kept out of the sign-in screen`; `account-menu.test.tsx` covers the visitor's Sign in link and the menu |
| `auth-support`: sign out through the account menu item | `signOutThroughUi` clicks the profile's Sign out; `profile-page.test.tsx` runs the action from the button, and `account-menu.test.tsx` still runs it from the menu item |

## 2.1.2 — 2026-11-07

### Changed

- `AGENTS.md` states two rules the catalog's frontend contract used to carry: the nav entry shape (`{ href, label }`) and that the generated module-level `client` is never used on the server. The contract now holds only framework-neutral invariants (ADR 0006); generated output is otherwise unchanged.

## 2.1.1 — 2026-10-29

### Fixed

- The root `.gitignore` keeps `.next/` and `next-env.d.ts` in a new `next` section (`shared/gitignore/next.gitignore`), which this template declares beside `node`. Generated output is otherwise unchanged.

## 2.1.0 — 2026-10-29

The screens spec checks what it captures, and signed-in screens join it (plan 016 of the harness).

### Added

- `tests/e2e/screens.spec.ts` runs three checks on every route, theme and project, beside the screenshots (their names are unchanged): no axe violation of the `wcag2a`, `wcag2aa`, `wcag21a` and `wcag21aa` tags (in dark mode this is the contrast measurement), no horizontal scroll, and exactly one `h1`; before scanning, `screenProblems` also waits until the page has no `meta refresh` (a streamed redirect) and a non-empty title, because Next streams both. A failure names the route, theme and project and lists the rule ids and targets (`screenProblems` in `tests/e2e/support.ts`).
- `SIGNED_IN_ROUTES` beside `ROUTES` (with the server's auth): `/profile` and `/forbidden`, captured and checked after signing up through the form. An entry may carry a `setup(account)` for a role-gated route; it receives only the browser-test database URL (a name ending in `_e2e`); against a running stack (`E2E_BASE_URL` set) the entries with a `setup` are left out when the tests are collected, with no registration spent. After a `setup` the spec signs out and signs in again so the session carries the promoted role, and each signed-in test sets its timeout from its number of captures. A route in both `NAV` and `SIGNED_IN_ROUTES` is captured only signed in. `AGENTS.md › Tests` documents it. A container-mode run now registers eight accounts, not six.
- `AGENTS.md › Auth` says what to update when a product renames the roles `user` and `admin`.
- A role setup's `account.databaseUrl` is a required string and the database guard is loaded only when the server has a database, so a project without one offers no setup surface and `auth` off with `database` on lints clean.

### Fixed

- The auth test "a taken email is shown on its field" resolved `getByLabel('Email')` to two elements when `cacheComponents` still held the sign-in form hidden; it now uses the exported `visibleField` of `auth-support.ts`, the visible field, exactly one.
- The Account menu icon button stayed 36 px under `--density compact`; `size="icon"` and the trigger's skeleton now follow the density (32 px on a fine pointer, still 44 px on touch), and the desktop densities test expects it.

## 2.0.1 — 2026-10-28

Fixes for projects generated with non-default brand values; the default brand was unaffected.

### Fixed

- The desktop test "controls keep the shadcn densities on the desktop project" expected 36 px controls, so `--density compact` (32 px Refresh button, as the CSS intends) failed `testE2e`. It now clears `data-density` for the comfortable sizes and sets `compact` for the compact ones, whatever the project was generated with.
- The generator now keeps the primary readable as text (4.5:1) on the page, cards and popovers, because the button's `link` variant paints `text-primary` there. A pale primary such as `--brand-primary '#ea580c'` (3.55:1 on white) made the auth screens fail the axe `color-contrast` check; its lightness now moves until it passes.
- The generator prints a `note:` line when it moves the primary's lightness for contrast (seed, shipped colour, mode), and the theme builder now checks the dark-mode primary against the page, cards and popovers the same way.
- "The theme menu switches to dark and the choice survives a reload" starts from Light, so it proves something when the project was generated with `--theme dark`.
- E2E timing races, thresholds unchanged: the guarded-page test waits for the sign-in heading, and `expectNoSeriousViolations` waits for Next's transient `meta http-equiv=refresh` to go (one that stays still fails); the phone sheet is measured after its slide-in animation settles.

## 2.0.0 — 2026-10-26

Frontend foundation (plan 013). A restructure of the whole package: a project generated from 1.x does not upgrade in place.

### Breaking

- New layers: `app/` (routing only), `widget/<section>/`, `feature/<action>/`, `entity/<noun>/` and `shared/`. The example slices are product-neutral (`entity/health`, `widget/system-status`, `feature/refresh-health`).
- The typed client is generated by Hey API (`@hey-api/openapi-ts` 0.99.0) into `src/shared/api/generated/`; `openapi-typescript` and `openapi-fetch` are gone. Nothing outside a data layer (`*/server/*`) may import it.
- Every action is a next-safe-action action (8.7.3); `ActionResult` is removed. Errors are `ActionError`s built by `call` from the feature's copy table, never the server's text.
- `cacheComponents: true` and `partialPrefetching: true`: a route's data is a request-time hole inside `Suspense`, and uncached request-time data outside `Suspense` fails the build. `revalidatePath` is banned by lint; a mutation calls `updateTag`.
- Lint is `eslint-plugin-boundaries` 7.2.0 (layer direction, no sibling slices, `shared/api` only from `*/server/*`), plus a local rule that keeps a Client Component to `server/action.ts`. Raw `button`, `input`, `select` and `textarea` are errors outside `shared/ui`, as are a bare `fetch(` and `globalThis.fetch(`.
- The Playwright projects are `phone` and `desktop` (were `chromium` and `phone`), and `bun run test:e2e` tests the production build against a fresh API.
- The e2e API gets the browser-test database `app_e2e` when the server has one; the config refuses a database not ending in `_e2e`.

### Added

- Design system: shadcn/ui (CLI 4.21.4, new-york) on `radix-ui` 1.8.0 in `shared/ui`, and patterns in `shared/ui/pattern` (AppShell with a phone sheet, Page, PageHeader, Section, EmptyState, ErrorState, skeletons, AuthCard, FormActions, ConfirmDialog, UserMenu with the theme toggle). Badges by meaning replace `StatusPill`.
- Tokens in OKLCH (shadcn's semantic set plus `success`, `warning`, `info`) written by the generator from the brand; Inter through `@fontsource-variable/inter`; dark mode through `next-themes` (`attribute="class"`). Controls are `h-9 pointer-coarse:h-11`; `compact` density applies to fine pointers only.
- Forms: React Hook Form 7.90.0, `@hookform/resolvers` and the next-safe-action adapter; `shared/ui/form/` bindings (text, textarea, number, select, checkbox, password, date-time) with `aria-invalid` and `aria-describedby`; a form schema extends the generated one. `ignoreNavigation` wraps every submit handler so a redirecting action raises no unhandled rejection, and an error for a field the form does not have becomes a toast.
- Dates: `date-fns` 4.4.0 with `@date-fns/tz`, in `shared/lib/date.ts` (zone-aware, gap times refused, ambiguous times take the earlier instant).
- `createApi({ accessToken, clientHeaders })` and `createRequestApi`. Opt-in `CLIENT_IP_HEADER` forwards the rightmost entry of a header as `X-Forwarded-For`; unset, all visitors share the API's per-address buckets (about 30 active signed-in visitors per 15 minutes; see `AGENTS.md › Deployment`). The package's Compose fragment passes it through.
- Loading and errors: `loading.tsx`, `error.tsx` and `not-found.tsx` per route group, a skeleton per widget, `global-error.tsx`; an unmatched URL keeps the shell.
- With the server's `auth` flag (`onlyWhen: server:auth`): the API's tokens in HttpOnly `access_token` and `refresh_token` cookies; `proxy.ts` refreshes an expired access token (one refresh for concurrent requests; a refusal clears the cookies; an outage changes nothing; static assets are excluded by extension, not by any dot in the path); `readSession`, `requireAccount` and `requireRole`; `signUp`, `signIn` and `signOut`; the `(auth)` screens; `/forbidden`; the guarded `/profile` example. Without the flag none of it is generated.
- E2E journeys: health and Refresh, sign-up, sign-out and sign-in, a wrong password, a taken email, the sign-in redirect, the guarded page, and no `NEXT_REDIRECT` error in the console; `screens.spec.ts` writes a screenshot per route, viewport and theme; `shell.spec.ts` checks 44 px targets (`@phone`) and densities (`@desktop`), selected per project by tag, with no run-time skip. A blank `E2E_BASE_URL` counts as unset.
- Unit tests that pin the structure: the lint rules, the proxy matcher, that no `'use cache'` file reads cookies, headers or the session, and the density CSS.
- Cases: `stack-postgres` (the production e2e also runs against the image) and `python`; `auth-off` generates the stack with the server's `auth` flag off.

### Changed

- `refresh-health` uses `updateTag('health')` instead of `revalidatePath('/')`.
- The account menu button is named `Account menu, <initials>`, so its name contains its visible text (WCAG 2.5.3).
- Sign-in and sign-up clear themselves after a submit, so a kept, hidden page holds no typed password; their email check words every failure itself, whatever format the generated schema carries.
- Hardening: a server-supplied error path cannot reach the prototype; field bindings merge a caller's `aria-describedby`; `wallTimeToInstant` and `instantToWallTime` refuse an unknown zone; the 15 s wait on hashed-password steps in e2e.
- `AGENTS.md` rewritten: layer map, where each addition goes, the Reads, Mutations, Forms, Dates and Auth recipes, Styling, Errors, Tests and Deployment (refresh-token reuse, the per-address cap, the production recipe). `bunx shadcn@4.21.4 add <name>` is the one scaffolder an agent may run.

### Upgrade notes

Move code by hand; there is no codemod.

| 1.x | 2.0.0 |
| --- | --- |
| `src/lib/api/client.ts`, `schema.d.ts` | `src/shared/api/client.ts`, `src/shared/api/generated/` (run `bun run api:types`) |
| `src/env.ts` | `src/shared/config/env.ts` |
| `src/shared/lib/action.ts` (`ActionResult`) | `src/shared/lib/safe-action.ts` (`action`), `ActionError`, `call` |
| `src/feature/health/` | `entity/health/`, `widget/system-status/`, `feature/refresh-health/` |
| `src/shared/ui/app-shell.tsx`, `nav-links.tsx` | `src/shared/ui/pattern/app-shell.tsx`, `nav-links.tsx` |
| `src/shared/ui/status-pill.tsx` | `Badge` by meaning |
| `tests/unit/eslint-zones.test.ts` | `tests/unit/eslint-boundaries.test.ts` |
| `src/app/page.tsx`, `loading.tsx`, `error.tsx` | the same files under `src/app/(site)/` |

## 1.2.0 — 2026-10-25

UI baseline (ADR 0004 U1 to U5).

- App shell: `shared/ui/app-shell.tsx` (skip link, banner, `nav aria-label="Primary"`, the page's one `main`, footer) and the client leaf `nav-links.tsx` (`aria-current="page"`), composed by `app/layout.tsx` from the new `app/nav.ts` table. The home `h1` is now `Home`; `page.tsx`, `loading.tsx`, `error.tsx` and `not-found.tsx` no longer render their own `main`.
- Token scales in `globals.css`: colours (muted, border, input, primary, ring, each with a dark value), spacing documented as Tailwind's default 4 px multiplier (no `--spacing-<n>` keys), type, radius and two shadows.
- `shared/ui/button.tsx`: the one button, a 44 px touch target; `RefreshButton` and the error page use it.
- Playwright: a `phone` project (`Pixel 7`, screenshots on) beside `chromium`; `tests/e2e/shell.spec.ts` checks the landmarks, the skip link, no horizontal overflow and 44 px targets.
- `AGENTS.md`: Adding a feature (nav entry), Styling (mobile first, scales, 44 px, shell) and Tests (phone project, e2e database and data rule).

## 1.1.1 — 2026-10-24

- Fix: the import zones in `eslint.config.mjs` are enforced. The last `no-restricted-imports` block (`src/**`) replaced the zone rules of the earlier blocks, so a cross-feature `ui/` import, `ui/` or `model.ts` importing `app/`, and `shared/` or `lib/` importing `feature/` or `app/` passed lint. The zones are now disjoint and each lists every restriction that applies to it.
- `tests/unit/eslint-zones.test.ts` lints one snippet per zone through the real config and fails if a zone stops being enforced.
- The client ban now also covers `shared/` and `lib/` (outside `lib/api/`): only `feature/*/server/` may import `@/lib/api/client`, as `AGENTS.md` already said.
- `AGENTS.md` gains `## Deployment`: Next is always deployed `split` (its own image and port, the server behind it on loopback with `TRUST_PROXY` `1`, no `STATIC_DIR`). Its import rules tell agents to use `@/` for cross-directory imports, because the relative cross-feature `ui/` patterns cover a bounded depth.

## 1.1.0 — 2026-10-23

- The e2e API web server's command comes from the server package in the stack
  (`__SERVER_DEV_COMMAND__`), so the frontend runs against a server in any language. Alone it
  keeps `bun run dev`.

## 1.0.1 — 2026-10-22

- `AGENTS.md` gains the sections Adding a feature, Styling, Errors and Tests, the conventions an agent follows in this package.
- Harness-only remarks removed from the example env file, `globals.css` and `page.tsx`.

## 1.0.0 — 2026-10-22

Materialised from create-next-app@16.4.2 plus the fullstack-dev-harness `templates/frontend` overlay; lockfile and generated client types committed.
