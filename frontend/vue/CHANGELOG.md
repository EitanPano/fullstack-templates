# Changelog

## 8.0.0 — 2026-12-20

Bun 1.5 is the floor.

### Breaking

- `engines.bun` is `>=1.5.0`, `packageManager` is `bun@1.5.0` and the generator checks `bun` 1.5 or later.
- The `build` stage is `oven/bun:1.5-alpine`.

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
- `vite preview` proxies `/api` to `API_URL` when it is set.
- The provenance file marks the package `e2eIsolated: true` and lists what its suite starts
  under `e2eDependsOn`.

## 7.0.0 — 2026-12-01

Node 26, the active LTS line, is the floor.

### Breaking

- `engines.node` is `>=26.0.0` and the generator checks `node` 26 or later; `@types/node` is 26.x.

## 6.0.0 — 2026-11-29

The shell by frontend type, the auth group in one folder, one term set ([ADR 0022](../../docs/adr/0022-shell-by-type.md); supersedes [ADR 0010](../../docs/adr/0010-no-chrome-no-example-screen.md) D1 and D2). A generated app opens with a frame: the skip link, a header (the display name linking home, theme tokens only; the controls at the end), the `Main` navigation in the header or, for an `app` or `admin` directory, in a side nav, a phone sheet behind `Open navigation`, one `main` and the toast host; no footer. With the server's auth the header holds one user menu; without it the theme and language menus. A project generated from 5.x keeps its tree; there is no migration tool.

### Breaking

All paths are under `src/`.

| What | Before | Now |
| --- | --- | --- |
| Auth frame | `layout/app-auth-layout/app-auth-layout.{vue,scss,spec.ts}` | `pages/auth/auth-layout/auth-layout.{vue,scss,spec.ts}`; it renders `layout/app-toast-host`, the one `layout/` file a page folder's `*-layout.vue` may import (lint). |
| Auth card | `shared/components/auth-card/` | `pages/auth/auth-card/`, a component of the auth page folder. |
| Auth routes | `pages/auth/auth.routes.ts` returned the screens; `app/routes.ts` mounted them under `AppAuthLayout` at `/auth` | `auth.routes.ts` returns the group whole (`/auth` with the lazy `auth-layout` and the screens as children); `app/routes.ts` spreads it and imports nothing else of the group. Routes stay `/auth/login`, `/auth/signup`, `/auth/verify-otp`. |
| Main layout | `app-main-layout`: skip link, `main`, toast host | The frame above; it takes the nav table as a required `nav` prop, which `app/routes.ts` passes (`props: { nav: NAV }`). `layout/app-main-layout/parts.ts` brings the side nav on `sidenav`. |
| New in `layout/` | | `app-header/` (with `parts.ts`, the controls a flag or auth brings), `app-menu/` (the nav table as a prop, `roles` honoured through `ROLES_KEY`, `aria-current` on the current entry), `app-side-nav/` (`onlyWhen: sidenav`), `app-user-menu/` (`server:auth`; with `parts.ts` for the language group), `app-theme-menu/`, `app-language-menu/` (`i18n`). |
| Account menu | `layout/app-account-menu/` (a sign-in link for a visitor; avatar, email, Profile and Sign out for an account, a hand-built panel) | `layout/app-user-menu/` on `dropdown-menu`: a button named `Account menu` (signed in `Account menu, <initials>`, the initials visible); signed out Login, Signup, Theme, Language; signed in the email, Settings only with a `settingsTo` prop (none passed), Theme, Language, Logout. The Profile link is gone; `/profile` keeps its Logout button. |
| Theme and language | `layout/app-theme-toggle/` (one button cycling the theme), `layout/app-language-toggle/` (one button switching to the next language) | `layout/app-theme-menu/` and `layout/app-language-menu/`: a `Theme` or `Language` button opening radio items (Light, Dark, System; each language named in itself), or with `items` the same group inside the user menu. The language store exposes `languages`. |
| Kit | | `shared/components/dropdown-menu/` (`dropdown-menu`, `-item`, `-label`, `-radio-group`, `-radio-item`, `-separator`) on Reka DropdownMenu and `shared/components/base-sheet/` on Reka Dialog; icons `user` and `languages`. |
| Styles | `.shell` a column, `.main` filling it | `.shell__body` (side nav and `main`) fills the column; `.main` gets `min-inline-size: 0`. |
| Words | Sign in, Create account, Sign out; `signOut()`, keys `auth.menu.signIn`, `auth.menu.signOut`, `auth.menu.profile`, `theme.toggle`, `theme.current`, `language.toggle`, `language.current`; e2e helpers `fillSignIn`, `fillSignUp`, `signOutThroughUi` | Login, Signup, Logout in titles, buttons, links and menu items (both copy tables); `logout()`, keys `auth.menu.login`, `.signup`, `.logout`, `.settings`, `.labelSignedIn`, `theme.label`, `language.label`, `nav.label`, `nav.open`, `nav.sheet`; `errors.unauthenticated` reads "Log in again."; helpers `fillLogin`, `fillSignup`, `logoutThroughUi`; comments and test names say login, signup, logout. |
| Constants | `LOGIN_PATH` | Also `SIGNUP_PATH` (`server:auth`). |
| Lint and tests | | `eslint.config.mjs`: a page folder's `*-layout.vue` is a screen and may import `layout/app-toast-host`; `eslint-boundaries.spec.ts` has a refused and an allowed case for it. `tests/unit/folders.spec.ts` gains rule 4 (the auth group whole in `pages/auth/`, no auth frame, loading or error in `layout/`, `app/routes.ts` through `auth.routes` only) with seeded cases. `renderWithApp` takes `provide`. |
| `template.yaml` | | `onlyWhen.sidenav: [src/layout/app-side-nav]`; `server:auth` names `src/layout/app-user-menu` and no longer the moved files; `i18n` names `src/layout/app-language-menu`. |
| Cases | | `platform` (`vue-bun-express`, `platform=frontend/vue`, auth on). |

### Tests removed, and their successors

| Removed | Successor |
| --- | --- |
| `app-account-menu.spec` › offers a visitor a link to sign in and nothing else | `app-user-menu.spec` › signed out: a button named Account menu with Login, Signup, Theme and Language |
| › shows an account an avatar button, named by its label alone and closed | › signed in: named with the initials it shows, the email, Theme, Language and Logout |
| › opens a panel with the email, the profile link and sign out | the same, and › lists Settings after the email only when it receives a settings route; › leaves Settings out signed out |
| › closes on Escape and returns the focus to the trigger | `dropdown-menu.spec` › closes on Escape and hands focus back to the trigger |
| › closes when focus leaves the menu | `dropdown-menu.spec` › closes on a click outside it |
| › closes after the profile link is followed | `dropdown-menu.spec` › follows a link item through the router (and closes) |
| › signs out through the API, clears the hint and goes home | `app-user-menu.spec` › logs out through the API from Logout, clears the hint and goes home |
| › stays signed in, on the page, when sign-out fails | › stays signed in, on the page, when logout fails |
| › swaps to the sign-in link when the session is lost under it | › turns back to the signed-out button when the session is lost under it |
| `app-theme-toggle.spec` › cycles the theme from the toggle and names the current and next choice | `app-theme-menu.spec` › standalone: a Theme button opening Light, Dark and System, the current one checked; › sets the theme chosen and closes; `shell.spec` › a theme chosen in the header applies and survives a reload |
| › wraps from system back to light | `theme.store.spec` › cycles light, dark, system, light (the store keeps `cycle`) |
| › puts a class passed to it on its one root, with no Vue warning | `app-theme-menu.spec` › puts a class passed to it on its trigger, with no Vue warning |
| `app-language-toggle.spec` › shows the other language as the toggle and announces the current one | `app-language-menu.spec` › standalone: a Language button opening each language named in itself, the current checked |
| › switches the language and the direction from the toggle | › switches the language and the direction from the menu |
| › stays on the current language when the table cannot be loaded; › puts a class … | the same names in `app-language-menu.spec` (the class lands on the trigger) |
| `app-main-layout.spec` › has the skip link first in the tab order, then the one main, and no other landmark | › has the skip link first in the tab order, then the banner, then the one main; › has one main navigation: in the banner, or beside main for a side-nav type |
| `not-found.routes.spec` › … expected the main layout to take no props | › sits inside the main layout of the route table (its props are `{ nav: NAV }`) |
| `shell.spec` › the 404 control is a 44 px touch target; › compact density does not shrink the 404 control | › the 404 and header controls are 44 px touch targets; › compact density does not shrink the 404 and header controls (the count follows the header's controls) |

Moved with their files, unchanged but for the words: `auth-layout.spec`, `auth-card.spec`. Renamed only: the login, signup and profile page specs and `auth.spec` journeys (sign in, sign up, sign out → login, signup, logout).

### Added

- `shell.spec`: the banner holds a link home; the `Main` navigation in the banner (`@nosidenav`) or outside it (`@sidenav`) with the nav table's entries and `aria-current`; the banner holds `Account menu` (`@server:auth`) or `Theme` (`@noserver:auth`); the theme chosen in the header survives a reload; `@phone`: `Open navigation` opens the `Navigation` dialog with the nav table's links, and an entry closes it.
- Unit specs for `app-header`, `app-menu`, `app-side-nav`, `app-user-menu`, `app-theme-menu`, `app-language-menu`, `dropdown-menu`, `base-sheet`; `auth.routes.spec` checks the group's shape.

## 5.0.0 — 2026-11-24

The server templates name their sample `entity` ([ADR 0018](../../docs/adr/0018-entity-term-and-service-facades.md)), and the generated client follows. Markup, copy, routes and behaviour are unchanged.

### Breaking

- `src/services/generated/` is regenerated from the renamed contract: `/api/module` is `/api/entity`; `getApiModule`, `getApiModuleById`, `postApiModule`, `patchApiModuleById` and `deleteApiModuleById` are `getApiEntity`, `getApiEntityById`, `postApiEntity`, `patchApiEntityById` and `deleteApiEntityById`; `Module`, `ModulePage`, `CreateModuleBody` and `UpdateModuleBody` (and their `z` schemas) are `Entity`, `EntityPage`, `CreateEntityBody` and `UpdateEntityBody`. A project generated before regenerates its client with `contract` against a 5.x server.
- `shared/utils/validation.ts` (and its spec) is `services/validation.ts`: the file that wraps `zod` is a facade, flat in `services/`. Lint adds a facade tier: every layer may import a listed facade, `shared/` and `core/config` included; a facade imports `zod` and `models/` types only, and no other file of `services/`; `shared/` still cannot import an entity's service. Imports of `@/shared/utils/validation` become `@/services/validation`; `tests/unit/main-imports.spec.ts`, `validation-first.spec.ts` and `eslint-boundaries.spec.ts` name the new path, and the last gains three cases. A project generated before moves the file and edits its imports.

### Changed

- Wording: `AGENTS.md`, the lint messages and their tests say "entity" for what a server serves (`services/<entity>.service.ts`, one service per entity), "page folder" for a directory under `pages/`, and "service" for an entity's file in `services/`; "facade" names only a file that wraps an external library.

## 4.0.0 — 2026-11-12

The owner's folder rules ([ADR 0012](../../docs/adr/0012-next-spa-tree-colocated-scss.md)): `models/` holds one folder per noun with four file names, one folder is named `components`, and a component of two or more files is a folder. Markup, class names, copy, routes, URLs and behaviour are unchanged. A project generated from 3.x keeps its tree; there is no migration tool.

### Breaking

All paths are under `src/`.

| What | Before | Now, and what a project generated before does |
| --- | --- | --- |
| App chrome | `components/app-*.{vue,scss,spec.ts}`, `components/rtl.spec.ts` | `layout/app-*/app-*.{vue,scss,spec.ts}` (a folder per component), `layout/rtl.spec.ts`. The lint element `components` is now `layout`, and its messages say so. |
| Page screens | `pages/<module>/<name>-page.{vue,scss,spec.ts}` | `pages/<module>/<name>-page/<name>-page.{vue,scss,spec.ts}`; the `*.routes.ts` lazy imports and the lint's page patterns follow. A page's own component is a `.vue` beside its pages that is not a `*-page.vue` (the old `pages/<module>/components/` is gone). |
| Shared components | `shared/components/<name>.{vue,scss,spec.ts}` | `shared/components/<name>/<name>.{vue,scss,spec.ts}`; imports name the file (`@/shared/components/base-button/base-button.vue`). |
| Form controls | `shared/components/{base-input,base-textarea,base-checkbox,base-select,form-field,form-actions}.*`, `form-field-context.ts`, `controls.scss` | `shared/components/form/`: `form-field/` and `form-actions/` are folders; the four controls stay files beside `controls.scss`, the sheet they share, and their four specs are one `form-controls.spec.ts` (every test kept). `form-field-context.ts` sits in `form/`. |
| `models/user/` | `interface.ts` (re-exports, `Role`), `constants.ts`, `constants.spec.ts` | `type.ts`, `constant.ts` (singular); the spec of the constants is `tests/unit/user-constant.spec.ts`. |
| `models/api/` | `response.ts` (types, `isApiError`, `toApiError`), `error-copy.ts`, and their specs | `type.ts` holds the types. `isApiError` and `toApiError` are `services/api-error.ts`; `ERROR_CODES` and `errorMessageKey` are `core/config/error-copy.ts` (a page and a store both read it, and neither may import the other's layer). Specs moved with their code. |
| `models/nav/`, `models/notification/` | One `interface.ts` of type aliases | `models/nav/interface.ts` declares `interface NavEntry`; `models/notification/` splits into `type.ts` (`ToastKind`, `ToastParams`) and `interface.ts` (`Toast`, `ToastAction`). Lint checks the keyword per file kind. |
| `confirm-dialog` | Its `<style>` block pointed at `base-modal.scss`, the sheet it shared with `base-modal` | The block is gone: it renders `BaseModal`, which loads that sheet, so the CSS is the same. The sheet has one owner. |
| Lint and tests | | `eslint.config.mjs`: element `layout`; page screens and page components told apart by file name; `consistent-type-definitions` is `interface` in `models/*/interface.ts`. New `tests/unit/folders.spec.ts` (the `models/` file names, the component-folder rule, one `components` folder). `styles-tree.spec.ts` and `eslint-boundaries.spec.ts` re-pathed; each rule keeps a refused and an allowed case. |
| `template.yaml` | `onlyPaths` and `onlyWhen` named the old paths | Re-pathed; `core/config/error-copy.*`, `services/api-error.*` are gated on `server`, `tests/unit/user-constant.spec.ts` on `server:auth`. |
| Sign-up flow | `POST /api/auth/register` (`postApiAuthRegister`), `/auth/register`, `pages/auth/register-page/`, `authService.register`, `auth.register`, `registerForm`, keys `auth.register.*` and `auth.login.registerLink` | `POST /api/auth/signup` (`postApiAuthSignup`, the generated types and zod names with it), `/auth/signup`, `pages/auth/signup-page/`, `authService.signup`, `auth.signup`, `signupForm`, keys `auth.signup.*` and `auth.login.signupLink` (both language files; the copy is unchanged). The public list of `auth.interceptor.ts`, guards, `next-path`, `screen-routes` and the e2e support follow. |
| `AGENTS.md`, `README.md` | The old layer names and paths | Only the sentences that named a moved path or a changed rule. |
| External libraries | `zod` imported by `core/config/env.ts`, `pages/user/user.form.ts`, `shared/validators/zod-config.ts` and `zod-form.ts`; `reka-ui` by `layout/app-toast-host`; schemas built with `z.object(...).shape.x.or(...)`, `.pick(...)` | One facade per library, and lint refuses the library elsewhere (a refused and an allowed case each). `shared/utils/validation.ts` is the only file that imports `zod` (`text`, `number`, `flag`, `literal`, `object`, `field`, `pick`, `either`, `validate`, `isValid`, `parse`, `isEvalFree`, `Schema`, `Input`, `Output`, `Issue`, `Result`) and holds the jitless configuration. `shared/validators/zod-config.*` is deleted; `zod-form.*` is `schema-form.*` and `useZodForm` is `useSchemaForm`, which reads `validate`'s classified issues. A module that imports `@/services/generated/zod.gen` begins `import '@/shared/utils/validation'` (`tests/unit/zod-config.spec.ts` is `validation-first.spec.ts`). `reka-ui` is imported under `shared/components/` only: `base-toast-host.vue` wraps the toast provider and viewport, and `app-toast-host` renders it with the same markup. `lucide-vue-next` stays in `shared/components/icons.ts`, `virtual:pwa-register` (the `workbox-window` entry) in `store/app-update.store.ts`; both are lint-restricted. A project generated before keeps its own imports. |

## 3.1.0 — 2026-11-11

A frontend generated without a server ([ADR 0011](../../docs/adr/0011-frontend-without-a-server.md)) carries nothing that reaches one. A stack's output is unchanged, byte for byte.

### Added

- `alone-lean` case: the frontend alone with `i18n` and `pwa` off. The `alone` case now runs its e2e.

### Changed

- Gated on `server` (`onlyWhen.server` and bare `@server` markers; absent without a server): `openapi-ts.config.ts`, `src/services/generated/`, `core/config/api-client.*`, `core/interceptors/{error,http.provider,loading}.interceptor.*`, `models/api/`, `store/request-status.*`, `store/loading.store.*`, `shared/validators/server-errors.*`, `testing/stub-api.*`; the `api:types` script and the `@hey-api/openapi-ts` package; `installInterceptors` in `app/plugins.ts`; the dev and preview proxy in `vite.config.ts` and the service worker's `/api` rules (`navigateFallbackDenylist`, the runtime-cache note); nginx's `/api` upstream and resolver; the Playwright config's API web server; the API sentences of `.env.example`, `env.ts` and `AGENTS.md`.
- Gated specs, each with its successor: `smoke.spec.ts` › "the API answers on the page origin" (`GET /api/health`) is gated; the index route's `h1` and axe test stays and is the lone frontend's smoke. `plugins.spec.ts` › "registers the error interceptor on the generated client" and `zod-form.spec.ts` › "writes a server field error by path" are gated with the code they test. `shell.spec.ts` and `screens.spec.ts` run unchanged.
- `en.json` keeps its `errors.*` copy keys: JSON takes no markers, `he.json` must match them, and `zod-form` and the stores that arrive with a server read them.
- Kept in a lone frontend, because they take no markers or are one policy for both outputs: `eslint.config.mjs` and `tests/unit/eslint-boundaries.spec.ts` (the layer fences, so a server added later arrives inside them), `.prettierignore` and `tsconfig.node.json`.
- `AGENTS.md` (`@server` markers; a short no-server text where a reader needs one): gated are the generated-runtime and fetch-wrapper rules, the data steps of `Adding a feature` (contract, service, store, page, route, specs; a no-server recipe replaces them), the guarding and session-hint paragraphs, the form recipe, the `Errors` body, the stub and the two-mode e2e bullets, the `smoke.spec` sentence, and the Deployment lines for the dev proxy, `/api` routing, the service worker's `/api` rules, the deploy modes, nginx's `/api` upstream, Compose, `TRUST_PROXY`, cookies and body size. A list under `Adding a feature` names what arrives with a server and says the harness adds it (`scripts/scaffold.mjs`). The layer map keeps naming the data layer.

## 3.0.0 — 2026-11-11

No template chrome and no example screen ([ADR 0010](../../docs/adr/0010-no-chrome-no-example-screen.md)). A generated app is a skip link, one `main` and an index route of one `h1` and one line of copy. A project generated from 2.x keeps its header, footer, side nav and status page as its own code; there is no migration tool.

### Breaking

All paths are under `src/`.

| What                                                                                                   | Before                                                                                                                                                                 | Now, and what a project generated before does                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main layout                                                                                            | `components/app-main-layout.vue` took a `nav` prop and rendered the skip link, `AppHeader`, `AppSideNav`, `main`, `AppFooter` and the toast host                       | The skip link, the one `main` and the toast host inside a `.shell` root, a column at least `100dvh` high with `main` (itself a column) taking the rest; nothing else; no `nav` prop (`app/routes.ts` passes no props). Header, navigation and footer are product code: an `app-*` component in `components/` that the layout renders between the skip link and `main` (`AGENTS.md › The shell`). The layout owns the theme store, as the auth layout does. An old project keeps its layout.                                |
| `components/app-header.*`, `app-footer.*`, `app-side-nav.*`, `app-nav-links.vue`, `slots.ts` (+ specs) | The banner, the footer, the drawer and the column nav, the nav links, and the resolver of the header's optional parts                                                  | Deleted. There is no slot resolver: it had one caller, the header. The product imports the concrete component, and a plan that adds auth later names that edit. The `.shell` grid, `$header-height`, `$side-nav-width` and the `drawer` stacking layers left `styles/` with them, and so did the global `.container` helper (the page container replaced it).                                                                                                                                                              |
| Auth layout                                                                                            | A skip link, the brand, one `main` and `AppFooter`                                                                                                                     | The same without the footer (the footer is deleted); its grid has two rows.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Page container                                                                                         | `.main` carried the container width, the gutters and the compact padding                                                                                               | `main` has no width and no padding. New `shared/components/page-container.vue` (`PageContainer`, with its spec and sheet) owns them, and the root `<section>` of every routed page (`home`, `not-found`, with auth `user` and `forbidden`) is wrapped in it. A full-bleed page leaves it out. An old project that adopts `PageContainer` must drop the container from its `main`, or the two stack.                                                                                                                        |
| Components the product places                                                                          | The header rendered the theme toggle and, through `slots.ts`, the account menu, the language toggle and the install button                                             | New `components/app-theme-toggle.vue` (extracted from the header, with its spec); `app-account-menu` (auth), `app-language-toggle` (`i18n`) and `app-install-button` (`pwa`) stay, tested, rendered by no template file. The theme and language toggles each have one root element (a `span` with the class `theme-toggle` or `language-toggle`, holding the button and its status text), so a `class` a product passes lands on it without a fallthrough warning; the language button's `header__language` class is gone. |
| Example screen                                                                                         | `pages/health/`, `services/health.service.*`, `store/health.store.*`, `models/health/` and the Workbox `api-health` runtime cache; the index route was the status page | Deleted with their specs. `pages/home/` (`home.routes.ts`, `home-page.vue`, `home-page.scss`, specs) is the index route: the display name as its one `h1` through `PageHeader` and "Replace this page with the first screen.", no data call. The service worker caches no API response. The server keeps `/api/health` for deploy probes.                                                                                                                                                                                  |
| Copy keys                                                                                              | `health.*`, `shell.*`, `nav.open`, `nav.close`, `nav.primary`, `nav.menu`                                                                                              | Deleted from `en.json` and `he.json` (the parity spec stays green). `nav.home` stays; `home.description` is new. `errors.offline` stays: a store method that mutates still checks `network.online`.                                                                                                                                                                                                                                                                                                                        |
| Offline badge                                                                                          | `<Transition>` on the header's offline badge was the motion example                                                                                                    | Gone with the header (ADR D3); `network.store` stays, tested.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Sign out                                                                                               | The profile page and the account menu                                                                                                                                  | Unchanged: the profile page's header carries the Sign out button. `signOutThroughUi` keeps its signature but works on `/profile`; `openAccountMenu` is gone, `expectSignedIn` replaces it.                                                                                                                                                                                                                                                                                                                                 |
| `AGENTS.md`                                                                                            | The health files were "the worked example"; the header's optional parts followed `slots.ts`                                                                            | `Adding a feature` is a code block per step (a read, a mutation, a page) and a paragraph, "The shell"; the layer list and `Styling` name the components the product places.                                                                                                                                                                                                                                                                                                                                                |
| e2e                                                                                                    | `shell.spec.ts` asserted the banner, contentinfo and Primary navigation, the drawer, the theme toggle and the language toggle; `smoke.spec.ts` anchored on Refresh     | See the pairs below. The console, theme-script and CSP checks stay in `shell.spec.ts`. `support.ts` loses `isPhone` and `settled` (their last callers were the drawer); `expectTouchTargets` takes the number of controls the screen really has.                                                                                                                                                                                                                                                                           |

### Added

- `tests/unit/density.spec.ts` asserts the page container's block padding (24 px, 16 px compact) and that `main` has none; `shell.spec.ts` reads the same two numbers off the 404's container.
- `shell.spec.ts` asserts `main` reaches the bottom of the viewport on a short page, so a full-bleed screen fills the viewport and a footer a product adds sits at the bottom.
- `smoke.spec.ts` asserts `GET /api/health` answers 200 on the page's origin (a request through the proxy, not a screen).

### Assertions and their successors

No assertion is dropped without a successor; nothing is skipped or focused.

| Dropped                                                                                                                                          | Now covered by                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shell.spec`: the page has `header`, `main#main`, `footer`, `banner`, `contentinfo` and a Primary `navigation`                                   | `shell.spec`: exactly one `main` with id `main`; `app-main-layout.spec.ts`: the skip link is the first link and precedes the one `main`, and there is no banner, navigation or contentinfo. The header, footer and navigation are gone with ADR D1.                                                                                                                                                                                                                                 |
| `shell.spec`: the header names the product and links home                                                                                        | Gone with the header (ADR D1)                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `shell.spec`: the skip link works on a nested screen too                                                                                         | `shell.spec` runs the skip link on `/` and checks the URL does not change; `app-main-layout.spec.ts` follows the link without leaving the route. The 404 has no other layout.                                                                                                                                                                                                                                                                                                       |
| `shell.spec`: an unknown URL renders not-found inside the shell (banner visible)                                                                 | `shell.spec`: the 404 renders inside `main`                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `shell.spec`: every control is 44 px, the drawer's too, also at compact density                                                                  | `shell.spec` `@phone`: the 404's one control is at least 44 px, also at compact density (the header and drawer controls it measured are gone with ADR D1 and D3; the count of one fails the test if the control disappears)                                                                                                                                                                                                                                                         |
| `shell.spec` `@desktop`: Refresh and the theme button are 36 px, 32 px compact                                                                   | `shell.spec` `@desktop`: the 404's home control is 36 px, 32 px compact; `density.spec.ts` still pins `.button--icon` at 2.25 rem, 2 rem compact                                                                                                                                                                                                                                                                                                                                    |
| `shell.spec`: the drawer traps focus, closes on Escape and gives focus back                                                                      | Gone with the drawer (ADR D1); `base-modal.spec.ts` still keeps Tab inside a Reka dialog and closes it on Escape                                                                                                                                                                                                                                                                                                                                                                    |
| `shell.spec`: the theme toggle switches to dark and the choice survives a reload                                                                 | The write: `app-theme-toggle.spec.ts` proves the control asks the theme store for the next theme, and `theme.store.spec.ts` that the store persists it. The read: `screens.spec.ts` stores a theme before the page loads and asserts `data-theme` after it, so a stored choice is applied on load. The reload round trip itself is no longer asserted end to end.                                                                                                                   |
| `shell.spec`: the language toggle flips `lang` and `dir`, the page has no overflow and no axe violation in RTL, and the choice survives a reload | The write: `app-language-toggle.spec.ts` proves the toggle asks the language store to switch, and `language.store.spec.ts` that the store sets `lang` and `dir` and persists the choice. The read: `shell.spec` (with `i18n`) stores Hebrew the way the store persists it before the page loads, and asserts `dir="rtl"`, no horizontal overflow and no axe violation. The click-then-reload round trip is no longer asserted end to end: the toggle is on no page of the template. |
| `shell.spec`: the page logs no console error or warning; the theme script is served as JavaScript; the bundle runs under a CSP that forbids eval | The same three tests, kept in `shell.spec.ts` under their titles and on both projects, now on the index route and the 404 (with auth, the CSP test also parses a form through zod on the register screen, which the health screen never did)                                                                                                                                                                                                                                        |
| `smoke.spec`: the home screen reaches the API and shows its status; Refresh asks again; a failing API shows our copy with a retry                | Gone with the example screen (ADR D3). `smoke.spec`: the index route is one `h1` inside `main` and passes axe, and the API answers on the page's origin. The placeholder's words (the display name, the copy line) are proven by `home-page.spec.ts`, which a product replaces with the page. The failure copy and its retry stay covered by `error-state.spec.ts` and the stores' failure specs.                                                                                   |
| `auth.spec`, `auth-support`: the account menu names the email; no Sign in link after sign-up or sign-in; the profile is reached from the menu    | `expectSignedIn`: `/profile` names the email inside `main`, so a visible email means signed in; `a signed-in visitor on the sign-in screen is sent home` uses it too                                                                                                                                                                                                                                                                                                                |
| `auth-support`: sign out through the account menu, the Sign in link comes back                                                                   | `signOutThroughUi` clicks the profile's Sign out, lands on `/` and checks that `/profile` now redirects to sign-in; `profile-page.spec.ts` runs the action from the button, `app-account-menu.spec.ts` still runs it from the menu                                                                                                                                                                                                                                                  |
| `auth.spec`: two calls that expire together share one refresh (it clicked the health Refresh twice)                                              | `auth.interceptor.spec.ts`: shares one refresh between concurrent 401s and retries each. The browser-level run left with the example screen (ADR D3).                                                                                                                                                                                                                                                                                                                               |
| `app-header.spec`: banner and brand link, the nav toggle, the offline badge, its `<Transition>`, empty slots                                     | Gone with the header and the slot resolver (ADR D1, D2, D3); `network.store.spec.ts` still covers the store the badge read                                                                                                                                                                                                                                                                                                                                                          |
| `app-header.spec`: the theme toggle cycles and names the current and next choice                                                                 | `app-theme-toggle.spec.ts` (and the wrap from system back to light)                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `app-footer.spec`, `app-side-nav.spec`, `slots.spec`                                                                                             | Gone with the footer, the side nav and the resolver (ADR D1, D2). Filtering a navigation by `NavEntry.roles` left with the side nav; `has-role.spec.ts` and `plugins.spec.ts` still cover the directive and `ROLES_KEY`.                                                                                                                                                                                                                                                            |
| `app-main-layout.spec`: landmarks, the drawer and inert `main`                                                                                   | `app-main-layout.spec.ts`: skip link first, one `main`, no other landmark, the routed page inside `main`, focus to `main`, toasts, the saved theme applied                                                                                                                                                                                                                                                                                                                          |
| `health-badge`, `health-status-page`, `health.routes`, `health.service`, `health.store` specs                                                    | Gone with the health slice (ADR D3); `home-page.spec.ts` and `home.routes.spec.ts` cover the index route                                                                                                                                                                                                                                                                                                                                                                            |
| `rtl.spec`: the header, footer, side nav and layout under `dir="rtl"`                                                                            | `rtl.spec.ts` renders the layout, the theme and language toggles, the toast host, the home page and the 404 in Hebrew                                                                                                                                                                                                                                                                                                                                                               |
| `density.spec`: `.header__brand` and `.side-nav__link` are floored at 44 px                                                                      | `.button--sm` stays; the two controls are gone with the header and the side nav                                                                                                                                                                                                                                                                                                                                                                                                     |

## 2.0.0 — 2026-11-09

The template's tree on `pages/`, `components/` and co-located styles
([ADR 0009](../../docs/adr/0009-pages-components-colocated-styles.md)). A breaking move: the
routed pages sit flat in `pages/<module>/`, the app-wide components in `components/` with the
`app-` prefix, the primitives are `Base*`, and every stylesheet sits beside the page or component
that owns it, on a global token tree in `src/styles/`. No behaviour changes except the addition
below. A project generated from 1.x does not upgrade in place: the tables are the migration.

### Breaking

All paths are under `src/`. A file whose spec moved with it carries the spec in the same row.

| Old path                                                                                                                      | New path                                                                |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `layout/main-layout/main-layout.vue` (+ spec)                                                                                 | `components/app-main-layout.vue` (+ spec)                               |
| `layout/auth-layout/auth-layout.vue` (+ spec), with auth                                                                      | `components/app-auth-layout.vue` (+ spec)                               |
| `layout/components/app-header.vue`, `app-footer.vue` (+ specs)                                                                | `components/app-header.vue`, `app-footer.vue` (+ specs)                 |
| `layout/components/side-nav.vue` (+ spec)                                                                                     | `components/app-side-nav.vue` (+ spec)                                  |
| `layout/components/nav-links.vue`                                                                                             | `components/app-nav-links.vue`                                          |
| `layout/components/toast-host.vue` (+ spec)                                                                                   | `components/app-toast-host.vue` (+ spec)                                |
| `layout/components/account-menu.vue` (+ spec), with auth                                                                      | `components/app-account-menu.vue` (+ spec)                              |
| `layout/components/install-button.vue` (+ spec), with `pwa`                                                                   | `components/app-install-button.vue` (+ spec)                            |
| `layout/components/language-toggle.vue` (+ spec), with `i18n`                                                                 | `components/app-language-toggle.vue` (+ spec)                           |
| `layout/components/slots.ts` (+ spec), `layout/rtl.spec.ts`                                                                   | `components/slots.ts` (+ spec), `components/rtl.spec.ts`                |
| `features/health/pages/health-status-page.vue` (+ spec)                                                                       | `pages/health/health-status-page.vue` (+ spec)                          |
| `features/health/components/health-badge.vue` (+ spec)                                                                        | `pages/health/components/health-badge.vue` (+ spec)                     |
| `features/health/health.routes.ts` (+ spec)                                                                                   | `pages/health/health.routes.ts` (+ spec)                                |
| `features/not-found/pages/not-found-page.vue` (+ spec), `not-found.routes.ts` (+ spec)                                        | `pages/not-found/` (same names, the page beside the routes)             |
| `features/auth/pages/login-page.vue`, `register-page.vue`, `verify-otp-page.vue` (+ specs), with auth                         | `pages/auth/` (same names)                                              |
| `features/auth/auth.routes.ts`, `auth.form.ts` (+ specs), with auth                                                           | `pages/auth/` (same names)                                              |
| `features/user/pages/profile-page.vue` (+ spec), `user.routes.ts`, `user.form.ts` (+ specs), with auth                        | `pages/user/` (same names, the page beside the routes)                  |
| `features/forbidden/pages/forbidden-page.vue` (+ spec), `forbidden.routes.ts` (+ spec), with auth                             | `pages/forbidden/` (same names, the page beside the routes)             |
| `shared/components/app-button`, `app-checkbox`, `app-icon`, `app-input`, `app-modal`, `app-select` (`.vue` + spec)            | `shared/components/base-<name>.vue` (+ spec)                            |
| `shared/components/app-skeleton`, `app-spinner`, `app-textarea`, `app-toast` (`.vue` + spec)                                  | `shared/components/base-<name>.vue` (+ spec)                            |
| `styles/components/_header.scss` (also holds `.badge`)                                                                        | `components/app-header.scss`                                            |
| `styles/components/_footer.scss`                                                                                              | `components/app-footer.scss`                                            |
| `styles/components/_side-nav.scss` (also holds `.shell__nav`, the nav-link rules)                                             | `components/app-side-nav.scss`                                          |
| `styles/components/_account-menu.scss`, with auth                                                                             | `components/app-account-menu.scss`                                      |
| `styles/components/_auth-layout.scss`, with auth                                                                              | `components/app-auth-layout.scss`                                       |
| `styles/components/_toast.scss` (the viewport rules)                                                                          | `components/app-toast-host.scss`                                        |
| `styles/components/_toast.scss` (the `.toast` rules)                                                                          | `shared/components/base-toast.scss`                                     |
| `styles/components/_button`, `_icon`, `_modal`, `_skeleton`, `_spinner` (`.scss`)                                             | `shared/components/base-<name>.scss`                                    |
| `styles/components/_controls.scss`                                                                                            | `shared/components/controls.scss`, referenced by the four form controls |
| `styles/components/_auth-card`, `_data-table`, `_empty-state`, `_error-state`, `_form-actions`, `_form-field`, `_page-header` | `shared/components/<name>.scss`, beside the component                   |
| `styles/views/_health-status.scss` (the `.health-status` rules)                                                               | `pages/health/health-status-page.scss`                                  |
| `styles/views/_health-status.scss` (the `.health-badge` rules)                                                                | `pages/health/components/health-badge.scss`                             |
| `styles/views/_login`, `_register`, `_verify-otp` (`.scss`), with auth                                                        | `pages/auth/<name>-page.scss`                                           |
| `styles/views/_not-found.scss`, `_profile.scss`, `_forbidden.scss`                                                            | `pages/<module>/<name>-page.scss`                                       |
| `styles/views/_index.scss`, `styles/components/_index.scss`                                                                   | deleted; there is no forwarding index                                   |

Renames inside the files, repeated in every template, import and spec:

| Old                                                                                                                                | New                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppButton`, `AppCheckbox`, `AppIcon`, `AppInput`, `AppModal`, `AppSelect`, `AppSkeleton`, `AppSpinner`, `AppTextarea`, `AppToast` | `BaseButton`, `BaseCheckbox`, `BaseIcon`, `BaseInput`, `BaseModal`, `BaseSelect`, `BaseSkeleton`, `BaseSpinner`, `BaseTextarea`, `BaseToast` |
| `MainLayout`, `AuthLayout`, `SideNav`, `NavLinks`, `ToastHost`, `AccountMenu`, `InstallButton`, `LanguageToggle`                   | the same names with the `App` prefix                                                                                                         |
| `@/layout/…`, `@/features/<m>/pages/<p>`, `@/features/<m>/…`                                                                       | `@/components/…`, `@/pages/<m>/<p>`, `@/pages/<m>/…`                                                                                         |

The styles rule changed with the move: a page or component that needs rules owns a sibling `.scss`
with its stem and references it with an empty `<style lang="scss" src="./<stem>.scss"></style>` block,
the last block of the file; a partial two components share is referenced by each of them. `scoped`
and a `<style>` body are refused. `src/styles/` is exactly `styles.scss`, `setup/`, `themes/` and
`basics/`, in cascade layers (`@layer setup, themes, basics;`); the sibling sheets are never layered,
so a page or component wins over the global tree at any specificity. `.icon` stays in
`shared/components/base-icon.scss`.

### Added

- The offline badge in the header enters and leaves through `<Transition name="status">`, with a
  `prefers-reduced-motion` rule that switches the motion off. The toast list stays on Reka's own
  `data-state` motion: Reka portals each toast into its viewport, so a `<TransitionGroup>` on the
  list would wrap a Teleport and animate nothing.
- `tests/unit/styles-tree.spec.ts` scans for stylesheet owners: `src/styles/` is exactly four
  entries; every sheet outside it has a sibling `.vue` with its stem whose `<style lang="scss" src>`
  block is empty and last, or two sibling referencers; no `scoped`, no `<style>` body, no `style`
  attribute; `.vue` files directly in `components/` start with `app-` and none in
  `shared/components/` does; the global partials sit in their `@layer` and no sibling sheet does.
  Each rule has a seeded negative case.

### Changed

- The boundaries lint reads the new tree: the element types are `components` (`src/components`)
  and `page` (`src/pages/<module>`), a page module never imports another, every message names
  `components/`, `pages/` or "a page". `vue/block-lang` pins `lang="scss"` on a `<style>` block
  (the empty `src` block passes) and `vue/no-restricted-block` for `style` is gone.
  `vue/no-restricted-html-elements` points to the `Base` wrapper.
- `density.spec.ts` and `rtl-styles.spec.ts` compile and scan `styles.scss` plus every `.scss`
  outside `styles/`.
- `template.yaml`: the `server:auth`, `i18n` and `pwa` lists name the new paths and carry the
  moved sheets.

## 1.0.0 — 2026-11-08

First release (ADR 0008).

### Added

- Vue 3 single-page app on Vite, `<script setup lang="ts">` and the Composition API only, with Vue
  Router 5 route tables, Pinia 4 setup stores, a facade per server module over Hey API's generated
  fetch client and flat SDK, zod-validated forms (`useZodForm`) and global SCSS in `src/styles/`.
- A layer map enforced by `eslint-plugin-boundaries`, with a lint test per rule.
- The shell: main and auth layouts, header, side-nav drawer, skip link, theme and density, and the
  shared components on Reka UI primitives (button, form controls, modal, toast, data table and the
  state patterns).
- The `i18n` flag (default on): vue-i18n with English and Hebrew (RTL), a language toggle and a
  translation parity test.
- The `pwa` flag (default on): web manifest, icons, the Workbox service worker through
  `vite-plugin-pwa`, update and install prompts.
- Session glue behind the server's `auth` flag: HttpOnly-cookie session with a
  `localStorage` session hint, guards, one refresh and one replay on a 401, sign-in, sign-up, OTP
  and profile screens.
- Playwright and axe e2e (shell, screens, smoke, auth), and the `dist` and `serve` Docker targets
  with the `split` mode's nginx and Compose fragment.
