# Changelog

## 10.0.0 — 2026-12-20

Bun 1.5 is the floor.

### Breaking

- `engines.bun` is `>=1.5.0`, `packageManager` is `bun@1.5.0` and the generator checks `bun` 1.5 or later.
- The `build` stage is `oven/bun:1.5-alpine`.

## 9.2.0 — 2026-12-08

A complete default set of design tokens ([ADR 0024](../../docs/adr/0024-design-token-defaults.md)). No file of a generated project moves and no existing token changes.

### Added

- `setup/_typography.scss`: `--text-4xl`, `--text-5xl`, `--leading-heading`, `--tracking-tight`, `--weight-bold`, `--measure`; the radius steps `--radius-sm`, `-md`, `-lg`, `-pill` derived from the brand's `--radius`; motion `--duration-fast`, `-base`, `-slow` and `--ease-out`, `-in`, `-in-out`; `--section-gap` (48 px, 64 px from `lg`).
- `--shadow-3` in the light and dark themes, for an overlay or dialog.

### Changed

- The shipped sheets use the tokens instead of literal durations, easings, `999px`, `calc(var(--radius) - 2px)` and the dialog's `--shadow-2`; the dialog now casts `--shadow-3`, and some entrance and exit timings land on the new scale.

## 9.1.0 — 2026-12-08

The e2e suite can run beside another package's suite ([ADR 0023](../../docs/adr/0023-e2e-suites-side-by-side.md)).

### Added

- `E2E_API_PORT`: set to a port, the suite starts its API there (`PORT`), on a database of its
  own named after the port (`app_e2e` becomes `app_<port>_e2e`; an explicit `E2E_DATABASE_URL`
  still wins), and every address that names the API follows. Unset, nothing changes;
  `E2E_BASE_URL` ignores it.
- `vite preview` proxies `/api` to `API_URL` when it is set.
- The provenance file marks the package `e2eIsolated: true` and lists what its suite starts
  under `e2eDependsOn`.

## 9.0.0 — 2026-12-01

Node 26, the active LTS line, is the floor.

### Breaking

- `engines.node` is `>=26.0.0` and the generator checks `node` 26 or later; `@types/node` is 26.x.

## 8.0.0 — 2026-11-29

The shell by frontend type, the auth group in one folder and one term set ([ADR 0022](../../docs/adr/0022-shell-by-type.md); supersedes ADR 0010 D1 and D2). A generated app opens with a frame: the skip link, a header (the display name as the home link, theme tokens only, no logo), the one `main`. At a directory of type `site`, `platform` or any other name (`frontend`) the header holds the Main navigation; at `app`, `app-<tool>` and `admin` a side nav beside `main` holds it (the `sidenav` selection). On a phone the navigation is hidden and the header's Open navigation button shows it in a sheet that closes when an entry is chosen. With the server's auth the header's control is the user menu; without it, a standalone Theme button. Still no footer and no example screen. A project generated from 7.x keeps its tree; there is no migration tool, the tables are the migration. Paths are under `src/`.

### Breaking

| Before | Now |
| --- | --- |
| `layout/app-auth-layout/app-auth-layout.{tsx,scss}` (`AppAuthLayout`) | `pages/auth/auth-layout/auth-layout.{tsx,scss}` (`AuthLayout`) |
| `layout/app-auth-loading.tsx`, `layout/app-auth-error.tsx` (`AppAuthLoading`, `AppAuthError`) | `pages/auth/auth-loading.tsx`, `pages/auth/auth-error.tsx` (`AuthLoading`, `AuthError`) |
| `shared/components/auth-card/` | `pages/auth/auth-card/` (a page's own component) |
| `app/routes.tsx` wires the auth layout, loading and error | `authRoutes(store)` returns the whole group; `app/routes.tsx` spreads it |
| `pages/auth/sign-in-page.tsx`, `sign-in-form/` (`SignInForm`) | `pages/auth/login/login-page.tsx`, `login/login-form/` (`LoginForm`) |
| `pages/auth/sign-up-page.tsx`, `sign-up-form/` (`SignUpForm`) | `pages/auth/signup/signup-page.tsx`, `signup/signup-form/` (`SignupForm`) |
| routes `/sign-in`, `/sign-up` | `/login`, `/signup` |
| `SIGN_IN_PATH` | `LOGIN_PATH`, and `SIGNUP_PATH` beside it |
| `SIGN_IN_COPY`, `SIGN_UP_COPY`, `signInSchema`, `signUpSchema`, `SignInInput`, `SignUpInput` | `LOGIN_COPY`, `SIGNUP_COPY`, `loginSchema`, `signupSchema`, `LoginInput`, `SignupInput` |
| `store/use-sign-out.ts` (`useSignOut`) | `store/use-logout.ts` (`useLogout`) |
| `pages/user/sign-out-button/` (`SignOutButton`, "Sign out") | `pages/user/logout-button/` (`LogoutButton`, "Logout") |
| `layout/app-account-menu/` (`AppAccountMenu`) and `AppUserMenu`'s `children`, `initials`, `email` props | `layout/app-user-menu/` (`AppUserMenu`, one optional `settingsTo` prop; it reads the session itself), placed in the header |
| `layout/app-main-loading/`, `layout/app-main-error.tsx` | `layout/app-main-layout/app-main-loading.tsx`, `app-main-error.tsx`; `.main-loading` is in `app-main-layout.scss` |
| `AppMainLayout` (no props) | `AppMainLayout({ nav })`; `app/routes.tsx` passes `NAV` |
| `ConnectedToaster` in `app/providers.tsx` | `layout/app-toast-host/` (`AppToastHost`), still mounted once by `AppProviders`; `shared/components/toaster/` is unchanged |
| `AppThemeMenu` (menu items only) | `AppThemeMenu({ standalone })`: the items, or the header's Theme button with its own menu |

New: `layout/app-header/`, `layout/app-side-nav/` (`onlyWhen: sidenav`), `layout/app-menu/`, `layout/app-toast-host/`; `MenuIcon` and `SunMoonIcon` in `shared/components/icons.ts`; `.shell__body` in `styles/basics/_layout.scss`.

Copy: Login, Signup and Logout in titles, headings, buttons and menu items. The login button reads "Login" ("Logging in…"), its link "Signup"; the signup heading and button read "Signup", its link "Login". "Too many login attempts", "Too many signup attempts", "That email is already registered. Use Login instead.", and the 401 default "Your session has expired. Login again." The user menu lists Login, Signup and the theme group for a visitor; the email, Settings (only with `settingsTo`), the theme group and Logout for an account.

### Changed

- `template.yaml`: `server:auth` lists `src/layout/app-user-menu` and `src/store/use-logout.ts` and drops the moved paths; a new `sidenav` entry holds `src/layout/app-side-nav`. `// @sidenav` markers in `app-header.tsx`, `app-main-layout.tsx` and their tests.
- `eslint.config.mjs`: the dead `app-account-slot.tsx` block is gone. The zones are unchanged: the auth group is a page folder, so it never imports `layout/`.
- `AGENTS.md`: the `layout/` rule (what stays on screen around `main`, and the connected controls it composes; `shared/components/` stays presentational), the auth group, the frame per type, the header, side nav and footer rows, and `The shell`; the login, signup and logout words.
- `nginx/default.conf`: one comment reworded.

### Tests

New: unit tests for `AppHeader` (brand link first, the Main navigation or none by type, the control by auth, the sheet opens and closes on navigation or Close), `AppMenu` (every entry, the current one, an empty table, `onNavigate`), `AppSideNav`, `AppToastHost`, the standalone `AppThemeMenu`, `AppUserMenu`'s Settings rule; `folders.test.ts` rule 4 (no auth frame, loading or error in `layout/`; the auth group whole in `pages/auth/`; `app/routes.tsx` reaches it through `auth.routes` only), with seeded trees. `shell.spec.ts`: the banner's home link and control, the Main navigation in or outside the banner by type (`@desktop`), the phone sheet (`@phone`). `auth.spec.ts`: the user menu leads a visitor to login and logs an account out.

Removed, each with its successor:

| Removed | Successor |
| --- | --- |
| `app-account-menu.test.tsx` "keeps the trigger size while the account loads" | `app-user-menu.test.tsx` "keeps the trigger size while the session loads" |
| `app-account-menu.test.tsx` "shows a visitor a sign-in link and the theme menu" | `app-user-menu.test.tsx` "shows a visitor Login, Signup and the theme group, and no Logout" |
| `app-account-menu.test.tsx` "shows an account its menu with the email inside it" | `app-user-menu.test.tsx` "shows an account its email, the theme group and Logout" and "keeps the email out of the trigger" |
| `app-account-menu.test.tsx` the two Sign out cases | `app-user-menu.test.tsx` the two Logout cases |
| `app-user-menu.test.tsx` "is named Account menu and opens to the three theme choices", "appends the initials" | the visitor case and the `Account menu, AD` trigger of the account cases |
| `app-user-menu.test.tsx` "shows the email inside the menu, not in the header trigger" | "keeps the email out of the trigger" |
| `app-user-menu.test.tsx` "renders the items slot above the theme choices", "has no separator without an email or items" (the slot is gone) | the entry-order assertions of the visitor, account and Settings cases |
| `app-main-layout.test.tsx` "has exactly one main and no banner, navigation or contentinfo landmark" | "has exactly one main and one Main navigation, and no contentinfo landmark", the banner-order case and the navigation-placement case |
| `sign-out-button.test.tsx`, `sign-in-form.test.tsx`, `sign-up-form.test.tsx` | `logout-button.test.tsx`, `login-form.test.tsx`, `signup-form.test.tsx`, the same cases renamed |
| `shell.spec.ts` touch targets: the 404's one control | the 404's control and the header's brand, control and Open navigation button, each 44 px |
| `routes.test.tsx` "no data call" (with auth) | the same case allowing exactly the user menu's `GET /api/user/me` |

## 7.0.0 — 2026-11-24

The generated client follows the server's sample rename: `/api/module` is `/api/entity`, `getApiModule*`, `postApiModule`, `patchApiModuleById` and `deleteApiModuleById` are `getApiEntity*`, `postApiEntity`, `patchApiEntityById` and `deleteApiEntityById`, and `Module`, `ModulePage`, `CreateModuleBody`, `UpdateModuleBody` are `Entity`, `EntityPage`, `CreateEntityBody`, `UpdateEntityBody`. Re-run `bun run api:types` after the server moves. The agents file says "entity" for the server's noun (`services/<entity>.api.ts`) and "page folder" for a directory under `pages/` (`pages/<name>/`, `<name>.routes.tsx`, `<name>.form.ts`); the lint messages follow. No behaviour change.

The role-change line in `AGENTS.md` names the role list in this package's `.doc/architecture.md` instead of "this file" ([ADR 0019](../../docs/adr/0019-package-docs.md)). A project generated earlier changes "and this file, after the server's roles" by hand.

### Breaking

A file that wraps one npm package is a facade and lives flat in `services/` (ADR 0018). Paths are under `src/`; each test moves with its file, and imports change from `@/shared/utils/<name>` to `@/services/<name>`.

| Before | Now |
| --- | --- |
| `shared/utils/validation.ts` (zod) | `services/validation.ts` |
| `shared/utils/date.ts` (`date-fns`) | `services/date.ts` |
| `shared/utils/cn.ts` (`clsx`) | `services/cn.ts` |

`eslint.config.mjs` gains the facade tier: the files in `FACADES` may be imported by every layer, `shared/` and `core/config` included, and import their library and `models/` types only (no other file of `services/`; lint refuses it). Any other file in `services/` stays closed to `shared/`. A facade you add is listed there.

## 6.0.0 — 2026-11-12

The owner's folder rules on the tree: `models/` holds one folder per entity and only declarations, the app chrome is `layout/`, there is one `components` folder (`shared/components/`), the form controls sit in `shared/components/form/`, and a component of two or more files is a folder named for it. A breaking move: no behaviour, markup, class name, copy or route changes. A project generated from 5.x keeps its tree; there is no migration tool, the table is the migration. All paths are under `src/`.

### Breaking

| Before | Now |
| --- | --- |
| `components/app-<name>.{tsx,scss,test.tsx}` | `layout/app-<name>/app-<name>.{tsx,scss,test.tsx}` for `app-account-menu`, `app-auth-layout`, `app-main-layout`, `app-main-loading`, `app-theme-menu`, `app-user-menu` |
| `components/app-auth-error.tsx`, `app-auth-loading.tsx`, `app-main-error.tsx` (one file each) | `layout/app-auth-error.tsx`, `layout/app-auth-loading.tsx`, `layout/app-main-error.tsx` |
| `app/root-error.{tsx,scss}` | `app/root-error/root-error.{tsx,scss}` |
| `pages/<module>/<name>-page.{tsx,scss,test.tsx}` (`home`, `not-found`, `forbidden`, `user/profile-page`) | `pages/<module>/<name>-page/<name>-page.{tsx,scss,test.tsx}`; the `lazy` imports in `*.routes.tsx` name the new path |
| `pages/auth/components/sign-in-form.*`, `sign-up-form.*` | `pages/auth/sign-in-form/`, `pages/auth/sign-up-form/` |
| `pages/user/components/profile-card.tsx` | `pages/user/profile-card.tsx` |
| `pages/user/components/sign-out-button.*` | `pages/user/sign-out-button/sign-out-button.{tsx,test.tsx}` |
| `shared/components/<name>.{tsx,scss,test.tsx}` for `alert`, `auth-card`, `avatar`, `badge`, `button`, `card`, `confirm-dialog`, `dialog`, `dropdown-menu`, `empty-state`, `error-state`, `page`, `separator`, `sheet`, `skeleton`, `spinner`, `tabs`, `toaster`, `tooltip` | `shared/components/<name>/<name>.*` (`skeletons.tsx` stays a file) |
| `shared/components/{checkbox,radio-group,select,switch,label,form-actions}.*`, `input.tsx`, `textarea.tsx`, `controls.scss` | `shared/components/form/<name>/<name>.*` for the first six; `form/input.tsx`, `form/textarea.tsx`, `form/controls.scss` |
| `shared/components/form/{date-time-field,field-frame,report-failure}.*` | `form/<name>/<name>.*` |
| `models/nav.ts` (`type NavEntry`) | `models/nav/interface.ts` (`interface NavEntry`) |
| `models/api-error.ts` (types) | `models/api-error/type.ts` (`ApiError`, `ErrorCode`, `CopyTable`, `WithCopyOptions`) |
| `models/api-error.ts` `isApiError` and its test | `shared/utils/is-api-error.ts` (+ test); `shared/` cannot import `services/` |
| `models/api-error.ts` `withCopy` and its test | `services/with-copy.ts` (+ test) |
| `models/user.ts` types `User`, `Role` | `models/user/type.ts` |
| `models/user.ts` `ROLES` | `models/user/constant.ts` |
| `models/user.ts` `isUser`, `initials`; `models/user.test.ts` | `shared/utils/is-user.ts`, `shared/utils/initials.ts` with their tests; `initials` takes `{ email: string }` |

### Every external library behind one facade

`zod` and `@hookform/resolvers` are imported by `shared/utils/validation.ts` only (named functions, no method called on a schema elsewhere; the generated `zod.gen` schemas included); `lucide-react` by `shared/components/icons.ts`; `sonner` by `shared/components/toaster/toaster.tsx` (`showErrorToast`, `showWarningToast`, `showSuccessToast`); `react-hook-form` by `shared/components/form/` (pages build a form with `useSchemaForm`); `radix-ui`, `clsx`, `date-fns` and `@date-fns/tz` keep their facades. `eslint.config.mjs` refuses each library outside its facade; the store may import the toast facade.

| Before | Now |
| --- | --- |
| `shared/utils/zod-messages.ts` | merged into `shared/utils/validation.ts` (message map, `jitless`); `main.tsx` imports it first |
| `tests/unit/zod-config.test.ts` | the `jitless` case in `shared/utils/validation.test.ts`, which now watches `new Function` instead of reading the config |
| `import { z } from 'zod'`, `zodResolver`, `useForm` in a page | `object`, `text`, `extend`, `check`, `formResolver`, `useSchemaForm` |
| `import { toast } from 'sonner'` | `showErrorToast(message, description?)`, `showWarningToast`, `showSuccessToast`; tests mock `shared/components/toaster/toaster` |
| `LucideIcon` | `IconComponent` from `shared/components/icons` |

### Sign-up is `signup`, not `register`

The servers' endpoint is `POST /api/auth/signup`. The committed client follows (`postApiAuthRegister` → `postApiAuthSignup`, with its zod and type names); the public-path list in `core/config/api-client.ts`, the RTK Query endpoint `register` → `signup` and its hook `useRegisterMutation` → `useSignupMutation`, the `'POST /api/auth/register'` test stubs and the e2e helper `registerThroughUi` → `signupThroughUi` follow. The `/sign-up` URL, `signUpSchema` and `sign-up-form` keep their names; the copy is unchanged.

### Changed

- `eslint.config.mjs`: the `components` element is `layout` (`src/layout`) and its messages say so; the `RAW_CONTROLS` messages name `@/shared/components/button/button`, `form/input`, `form/select/select`, `form/textarea`; `@typescript-eslint/consistent-type-definitions` is `interface` in `src/models/*/interface.ts` and `type` everywhere else.
- `template.yaml`: the `server` and `server:auth` file lists name the new paths; `src/models/api-error`, `src/models/user`, `src/layout/app-account-menu`, `src/layout/app-auth-layout` and `src/shared/components/auth-card` are folders.
- `AGENTS.md`: the layer list, "Where does X go", the import table and the feature steps name the new paths.

### Tests

- New `tests/unit/folders.test.ts`: the `models/` file names, a component of several files in a folder named for it (`app/`, `layout/`, `pages/`, `shared/components/`; route tables, form schemas and copy tables are not components), one `components` folder. Seeded trees prove each rule refused and allowed.
- `eslint-boundaries.test.ts`: re-pathed, plus the interface/type keyword rule (refused and allowed). `styles-tree.test.ts`: the `app-` prefix rule reads `layout/` entries.
- The `isUser`, `initials`, `isApiError` and `withCopy` cases moved with their code; none was dropped.

## 5.1.0 — 2026-11-11

The package generates without a server ([ADR 0011](../../docs/adr/0011-frontend-without-a-server.md)). A stack's output is unchanged (provenance records the new version, nothing else differs); generated alone, everything that reaches the server is left out and the package still passes `check` and its e2e suite. The harness adds the parts later (`scripts/scaffold.mjs`).

### Gated on `server` (absent when generated alone)

- Files: `openapi-ts.config.ts`, `src/services/generated/`, `src/services/api.ts` and `call.ts` with their tests, `src/models/api-error.ts` with its test, `src/core/config/api-client.ts` with its test, `src/shared/components/form/report-failure.ts` with its test.
- The `api:types` script and the `@hey-api/openapi-ts` dependency (lockfile pruned at install).
- Markers: `store/index.ts` (the API reducer and middleware, so the store builds without them), `components/app-main-error.tsx` (the boundary shows its generic line), `vite.config.ts` (the dev and preview `/api` proxy), `playwright.config.ts` (the API web server; only the production build starts), `.env.example`, `src/core/config/env.ts` and `README.md` (API comments and lines), `AGENTS.md` (gated with `@server`: the data-flow intro and steps 1-6 of `Adding a feature`, Reads, Mutations, Forms, the Errors client paragraphs and table, the API test and e2e paragraphs, container mode, the data rule, the client-address, cookies, two-modes, Compose and TLS deployment paragraphs, the `services/`, `models/` and `core/config` layer-map lines, the `fetch` lint bullet and the nginx `/api/` notes; a short list under `Adding a feature` says what arrives with a server and that the harness adds it).

### Tests

- New case `alone` runs its e2e: the index route's one `h1` and axe, `shell.spec`, `screens.spec`.
- Gated, with no successor needed (they assert the server): `smoke.spec`'s "the API answers through the page origin"; `form-fields.test`'s "focuses the select trigger when a server error lands on it" (it drives `reportFailure`); the `routes.test` group-boundary tests assert the generic line when generated alone and the `ApiError` copy with a server.
- `eslint.config.mjs`, `tests/unit/eslint-boundaries.test.ts`, `.prettierignore` and `tsconfig.node.json` keep their rules and paths about `services/generated` and `openapi-ts.config.ts`: the layer rules are the contract for the data layer the harness adds.

## 5.0.0 — 2026-11-11

No template chrome and no example screen ([ADR 0010](../../docs/adr/0010-no-chrome-no-example-screen.md)). A generated app is a skip link, one `main` and an index route of one `h1` and one line of copy. A project generated from 4.x keeps its header, footer and status page as its own code; there is no migration tool.

### Breaking

All paths are under `src/`.

| What | Before | Now, and what a project generated before does |
| --- | --- | --- |
| Main layout | `components/app-main-layout.tsx` took a `nav` prop and rendered the skip link, `AppHeader` with the account slot, `main` and `AppFooter` | `AppMainLayout` takes no prop and renders the skip link and the one `main`, nothing else. Header, navigation and footer are product code: a component in `components/` that the layout renders between the skip link and `main` (`AGENTS.md › The shell`). An old project keeps its layout. |
| `components/app-header`, `app-footer`, `app-nav-links`, `app-mobile-nav`, `app-account-slot` | The header (brand, inline nav, offline badge, account slot), the footer, the nav links, the phone sheet, the slot that chose the account menu or the theme menu | Deleted with their stylesheets and tests. `app-user-menu`, `app-theme-menu` and, with auth, `app-account-menu` stay, tested, rendered by no template file, for the product to place. There is no account slot: a product that adds auth later swaps `AppUserMenu` for `AppAccountMenu` in its own header. |
| Page container | `.main` (`styles/basics/_layout.scss`) carried the width, centring, gutters and padding; the compact-density padding sat in `_base.scss` | `.main` is `flex: 1` and nothing else. `Page` (`shared/components/page.scss`) owns the width, gutters and padding, and the compact-density override beside it (`[data-density='compact'] .page`, unlayered because `.page` is). Every route that renders in `main` is wrapped in `Page`: the pages, the 404 (with `inline-size: 100%` on `.not-found`, since a centred child of the column shrinks to its content), the group's error screen. A route that renders without it is full-bleed. An old project that adopts the new `Page` must drop the container from its `.main`, or the two stack. |
| Example screen | `pages/health/` (`health.routes`, `home-page`, the status card and its refresh button), `services/health.api.ts`, `models/health.ts`, the `Health` tag | Deleted with their tests. The index route is `pages/home/` (`home.routes.tsx`, `home-page.tsx`, `home-page.scss`): the display name as its one `h1` and "Replace this page with the first screen."; no loader, no data call. The server keeps `/api/health` for deploy probes. |
| Sign out | A menu item in the account menu in the header | The profile page's header carries a Sign out button (`pages/user/components/sign-out-button.tsx`). Both it and the menu item run `useSignOut` (`store/use-sign-out.ts`, new, with auth). |
| Hooks | `use-online-status` and `use-media-query` were called by the header and the phone menu | The hooks stay, with their tests; no template file calls them. |
| `AGENTS.md` | The health files were "the worked example" | `Adding a feature` is a code block per step (a read and a mutation, the routes, a page, a component) and a paragraph, "The shell"; the layer list and `Styling` name `AppUserMenu` as the control the product places (`AppThemeMenu` is its theme items, for a menu the product writes) and `Page` as the container. |
| e2e | `shell.spec.ts` asserted the banner, contentinfo and Primary navigation, the phone menu and the theme menu; `smoke.spec.ts` anchored on Refresh; the auth journeys read the account menu | See the pairs below. `signOutThroughUi` keeps its signature but goes to `/profile`; `openAccountMenu`, `closeAccountMenu`, `settled` and `isPhone` are gone, `expectSignedIn` (the profile page names the email) replaces the first two. |

### Changed

- `tests/unit/eslint-boundaries.test.ts` invents `pages/post`, `models/post` and `services/post.api` where it named the deleted health files; every case is the same.
- The global `.container` helper and its compact rule, and the `$header-height` variable, are removed: nothing used them and `Page` is the container.
- `tests/unit/density.test.ts` no longer floors `.header__brand` and `.nav-links__link`; `.button--sm` and the button floors stay.
- `shell.spec.ts` gains "main reaches the bottom of the viewport on a short page" (both projects: a full-bleed screen fills the viewport) and a `@desktop` check that compact density tightens the page container's vertical padding from 24 px to 16 px: the values `main` carried before, now read from `main > .page` (`main` itself reads 0).

### Assertions and their successors

No assertion is dropped without a successor; nothing is skipped or focused.

| Dropped | Now covered by |
| --- | --- |
| `shell.spec`: the page has the `banner`, `main` and `contentinfo` landmarks and a Primary `navigation` | `shell.spec`: exactly one `main` with id `main`; `app-main-layout.test.tsx`: the skip link is first and precedes the one `main`, and there is no banner, navigation or contentinfo landmark. The header, footer and navigation are gone with ADR D1. |
| `shell.spec`: an unknown URL renders not-found with the banner visible | `shell.spec`: renders inside `main`; `routes.test.tsx`: the 404 is a `Page` inside `main` |
| `shell.spec`: touch targets are 44 px (menu button, brand, account menu, Refresh), also at compact density | `shell.spec` `@phone`: the 404's one control, "Back to the start", is at least 44 px, also at compact density (the controls it measured are gone with ADR D1 and D3) |
| `shell.spec`: the phone menu and its Close are 44 px | Gone with the phone menu (ADR D1). `density.test.ts` still floors `.button` and the icon button at 44 px under a coarse pointer. |
| `shell.spec` `@desktop`: Refresh and the account menu are 36 px, 32 px compact | `shell.spec` `@desktop`: the 404's home control is 36 px, 32 px compact; `density.test.ts` pins the icon button's 2.25 rem and 2 rem squares |
| `shell.spec`: the theme menu switches to dark and the choice survives a reload | The write: `app-theme-menu.test.tsx` proves the menu dispatches the chosen theme and sets `data-theme`. The read: `screens.spec.ts` stores a theme before the page loads and asserts `data-theme` after it, so a stored choice is applied on load. The reload round trip itself is no longer asserted end to end. |
| `smoke.spec`: the home page reaches the API and shows its status; Refresh pings it again with a toast | Gone with the example screen (ADR D3). `smoke.spec`: the index route is one `h1` inside `main` and passes axe, without pinning the placeholder's words; `GET /api/health` answers 200 through the page's origin (a request, not UI). The display name as the `h1` and the copy line are proven by `pages/home/home-page.test.tsx`, which a product replaces with the page. |
| `app-main-layout.test`: banner, main and contentinfo; the account slot in the banner; the nav prop in the Primary navigation with `aria-current`; the Menu dialog | `app-main-layout.test.tsx`: skip link first, one `main`, no banner, navigation or contentinfo, a focusable `main` the skip link points at. The rest is gone with the header and phone menu (ADR D1). |
| `app-header.test`, `app-mobile-nav.test` | Gone with the header and the phone menu (ADR D1). `use-online-status.test.ts` and `use-media-query.test.ts` still test the hooks. |
| `health-badge`, `refresh-health-button`, `system-status` and `health.api` tests | Gone with the health screen (ADR D3) |
| `routes.test`: the home route with the heading, the status badge and exactly one fetch | `routes.test.tsx`: the home route is one `h1` and the copy line, and makes no request |
| `routes.test`: the group boundary on a 503 inside the shell without the server text; Try again renders the page | `routes.test.tsx` "the group error boundary": a loader that fails once shows the ApiError's own copy inside `main` in a `Page`, never the server's text, and Try again renders the page |
| `routes.test`: a rejected read inside the cache window is refetched | `services/api.test.ts` pins `refetchIfRejected`. The end-to-end path through a loader left with the health loader (ADR D3); `getMe` (with auth) uses the same helper. |
| `user.routes.test`: a visitor costs one session request and the header shows Sign in | `user.routes.test.tsx`: a visitor on `/profile` costs one session request and reaches sign-in; `app-account-menu.test.tsx` still covers the visitor's Sign in link |
| `user.routes.test`: the forbidden page inside the shell (Primary navigation); sign-out from the account menu on `/profile`; the session count waiting for the account menu | The forbidden page inside `main`; `sign-out-button.test.tsx` and `user.routes.test.tsx` sign out from `/profile` with the button; the count no longer waits for a menu |
| `auth.routes.test`: no banner on the auth screens | No skip link on the auth screens: they have no shell |
| `auth.spec`, `auth-support`: the signed-in account menu names the email; the visitor has no Sign in link | `expectSignedIn`: `/profile` names the email inside `main`, so a visible email means signed in; `a signed-in account is kept out of the sign-in screen`; `app-account-menu.test.tsx` covers the visitor's Sign in link and the menu |
| `auth-support`: sign out through the account menu item | `signOutThroughUi` clicks the profile's Sign out; `sign-out-button.test.tsx` runs the action from the button (revoked and failed), `app-account-menu.test.tsx` still runs it from the menu item |

## 4.0.0 — 2026-11-09

The template's tree on `pages/`, `components/` and co-located styles
([ADR 0009](../../docs/adr/0009-pages-components-colocated-styles.md)). A breaking move: the
routed pages sit flat in `pages/<module>/`, the app-wide components in `components/` with the
`app-` prefix, and every stylesheet beside the page or component that owns it, on a global token
tree in `src/styles/`. No behaviour changes except the two additions below. A project generated
from 3.x does not upgrade in place: the table is the migration.

### Breaking

All paths are under `src/`. A file whose test moved with it carries the test in the same row.

| Old path                                                                                                                                                                                                                                                                                    | New path                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `layout/main-layout/main-layout.tsx` (+ `.test.tsx`)                                                                                                                                                                                                                                        | `components/app-main-layout.tsx` (+ test)                                                 |
| `layout/main-layout/main-loading.tsx`                                                                                                                                                                                                                                                       | `components/app-main-loading.tsx`                                                         |
| `layout/main-layout/main-error.tsx`                                                                                                                                                                                                                                                         | `components/app-main-error.tsx`                                                           |
| `layout/components/header.tsx`                                                                                                                                                                                                                                                              | `components/app-header.tsx`                                                               |
| `layout/components/nav-links.tsx`                                                                                                                                                                                                                                                           | `components/app-nav-links.tsx`                                                            |
| `layout/components/mobile-nav.tsx`                                                                                                                                                                                                                                                          | `components/app-mobile-nav.tsx`                                                           |
| `layout/components/footer.tsx`                                                                                                                                                                                                                                                              | `components/app-footer.tsx`                                                               |
| `layout/components/user-menu.tsx` (+ test)                                                                                                                                                                                                                                                  | `components/app-user-menu.tsx` (+ test)                                                   |
| `layout/components/theme-menu.tsx` (+ test)                                                                                                                                                                                                                                                 | `components/app-theme-menu.tsx` (+ test)                                                  |
| `layout/components/account-slot.tsx`                                                                                                                                                                                                                                                        | `components/app-account-slot.tsx`                                                         |
| `layout/components/account-menu.tsx` (+ test), with auth                                                                                                                                                                                                                                    | `components/app-account-menu.tsx` (+ test)                                                |
| `layout/auth-layout/auth-layout.tsx`, with auth                                                                                                                                                                                                                                             | `components/app-auth-layout.tsx`                                                          |
| `layout/auth-layout/auth-loading.tsx`, with auth                                                                                                                                                                                                                                            | `components/app-auth-loading.tsx`                                                         |
| `layout/auth-layout/auth-error.tsx`, with auth                                                                                                                                                                                                                                              | `components/app-auth-error.tsx`                                                           |
| `features/health/pages/home-page.tsx`                                                                                                                                                                                                                                                       | `pages/health/home-page.tsx`                                                              |
| `features/health/components/*` (`health-badge`, `refresh-health-button`, `system-status`, `system-status-skeleton`, with their tests)                                                                                                                                                       | `pages/health/components/*`                                                               |
| `features/health/health.routes.tsx`, `health.copy.ts`                                                                                                                                                                                                                                       | `pages/health/health.routes.tsx`, `health.copy.ts`                                        |
| `features/not-found/pages/not-found-page.tsx` (+ test)                                                                                                                                                                                                                                      | `pages/not-found/not-found-page.tsx` (+ test)                                             |
| `features/not-found/not-found.routes.tsx`                                                                                                                                                                                                                                                   | `pages/not-found/not-found.routes.tsx`                                                    |
| `features/auth/pages/sign-in-page.tsx`, `sign-up-page.tsx`                                                                                                                                                                                                                                  | `pages/auth/sign-in-page.tsx`, `sign-up-page.tsx`                                         |
| `features/auth/components/*` (`sign-in-form`, `sign-up-form`, with their tests)                                                                                                                                                                                                             | `pages/auth/components/*`                                                                 |
| `features/auth/auth.routes.tsx` (+ test), `auth.form.ts`, `auth.copy.ts`                                                                                                                                                                                                                    | `pages/auth/` (same names)                                                                |
| `features/user/pages/profile-page.tsx`                                                                                                                                                                                                                                                      | `pages/user/profile-page.tsx`                                                             |
| `features/user/components/profile-card.tsx`                                                                                                                                                                                                                                                 | `pages/user/components/profile-card.tsx`                                                  |
| `features/user/user.routes.tsx` (+ test)                                                                                                                                                                                                                                                    | `pages/user/user.routes.tsx` (+ test)                                                     |
| `features/forbidden/pages/forbidden-page.tsx`                                                                                                                                                                                                                                               | `pages/forbidden/forbidden-page.tsx`                                                      |
| `features/forbidden/forbidden.routes.tsx`                                                                                                                                                                                                                                                   | `pages/forbidden/forbidden.routes.tsx`                                                    |
| `styles/components/_root-error.scss`                                                                                                                                                                                                                                                        | `app/root-error.scss`                                                                     |
| `styles/components/_main-loading.scss`                                                                                                                                                                                                                                                      | `components/app-main-loading.scss`                                                        |
| `styles/components/_header.scss` (also holds the `.nav-links` rules)                                                                                                                                                                                                                        | `components/app-header.scss`                                                              |
| `styles/components/_mobile-nav.scss`                                                                                                                                                                                                                                                        | `components/app-mobile-nav.scss`                                                          |
| `styles/components/_footer.scss`                                                                                                                                                                                                                                                            | `components/app-footer.scss`                                                              |
| `styles/components/_user-menu.scss`                                                                                                                                                                                                                                                         | `components/app-user-menu.scss`                                                           |
| `styles/components/_account-menu.scss`, with auth                                                                                                                                                                                                                                           | `components/app-account-menu.scss`                                                        |
| `styles/components/_auth-layout.scss` (also holds `.auth-loading`), with auth                                                                                                                                                                                                               | `components/app-auth-layout.scss`                                                         |
| `styles/views/_home.scss`                                                                                                                                                                                                                                                                   | `pages/health/home-page.scss`                                                             |
| `styles/views/_not-found.scss`                                                                                                                                                                                                                                                              | `pages/not-found/not-found-page.scss`                                                     |
| `styles/views/_profile.scss`                                                                                                                                                                                                                                                                | `pages/user/profile-page.scss`                                                            |
| `styles/views/_forbidden.scss`                                                                                                                                                                                                                                                              | `pages/forbidden/forbidden-page.scss`                                                     |
| `styles/views/_sign-in.scss`, `_sign-up.scss` (comments only)                                                                                                                                                                                                                               | deleted; the two pages import nothing until a product adds rules and a sibling sheet      |
| `styles/views/_index.scss`, `styles/components/_index.scss`                                                                                                                                                                                                                                 | deleted; there is no forwarding index                                                     |
| `styles/components/_alert`, `_auth-card`, `_avatar`, `_badge`, `_button`, `_card`, `_checkbox`, `_dialog`, `_dropdown-menu`, `_empty-state`, `_form-actions`, `_page`, `_radio-group`, `_select`, `_separator`, `_sheet`, `_skeleton`, `_spinner`, `_switch`, `_tabs`, `_tooltip` (`.scss`) | `shared/components/<name>.scss`, beside the component (`alert.scss`, `auth-card.scss`, …) |
| `styles/components/_controls.scss`                                                                                                                                                                                                                                                          | `shared/components/controls.scss`, imported by `input.tsx` and `textarea.tsx`             |
| `styles/components/_form-field.scss`                                                                                                                                                                                                                                                        | `shared/components/form/field-frame.scss`                                                 |
| `styles/components/_toast.scss`                                                                                                                                                                                                                                                             | `shared/components/toaster.scss`                                                          |
| `styles/components/_error-state.scss`                                                                                                                                                                                                                                                       | `shared/components/error-state.scss` (new file; the old partial was dropped)              |
| `styles/components/_icon.scss` (`.icon`, `.icon--lg`)                                                                                                                                                                                                                                       | `styles/basics/_helpers.scss`                                                             |
| none                                                                                                                                                                                                                                                                                        | `styles/setup/_layers.scss`: `@layer setup, themes, basics;`                              |

- Renamed exports: `MainLayout` → `AppMainLayout`, `MainLoading` → `AppMainLoading`, `MainError` →
  `AppMainError`, `Header` → `AppHeader`, `NavLinks` → `AppNavLinks` (and `SheetNavLinks` stays),
  `MobileNav` → `AppMobileNav`, `Footer` → `AppFooter`, `UserMenu` → `AppUserMenu`, `ThemeMenu` →
  `AppThemeMenu`, `AccountSlot` → `AppAccountSlot`, `AccountMenu` → `AppAccountMenu`, `AuthLayout` →
  `AppAuthLayout`, `AuthLoading` → `AppAuthLoading`, `AuthError` → `AppAuthError`.
- The rule: `src/styles/` holds `styles.scss`, `setup/`, `themes/` and `basics/` and nothing else,
  in cascade layers (`setup`, `themes`, `basics`). Each page and component imports its sibling
  `.scss` as `import './<stem>.scss'`, the last import of the file; the sheet `@use`s `setup/…`
  only and is never layered, so it wins over the global rules. A partial two sibling files share
  is imported by each. `main.tsx` is the only file that imports the global tree.
- `layout/`, `features/`, `styles/components/` and `styles/views/` no longer exist; the boundaries
  lint knows `components` and `page` and refuses a file in the old directories.

### Added

- `shared/hooks/`: `useMediaQuery`, `useOnlineStatus` (both on `useSyncExternalStore`) and
  `useDebouncedValue`, each with a happy-path and an unsubscribe or empty test. `useDebouncedValue`
  has no caller in the template by design.
- An offline badge in the header (`role="status"`, in a polite live region) while
  `useOnlineStatus()` is false.
- The phone sheet closes when the viewport reaches `md` (it was left open as a modal once its
  trigger was hidden).
- The owner scan in `tests/unit/styles-tree.test.ts`: every stylesheet outside `src/styles/` has a
  sibling owner that imports it last, a global partial holds only `@use`, comments and its layer
  block, and `components/` files carry `app-`; each rule has a seeded temporary-tree test.

### Changed

- The boundaries lint messages name `components` and `page`; `eslint-boundaries.test.ts` gains the
  refused unknown paths (`src/layout/`, `src/features/`) and the allowed new ones.
- `density.test.ts` compiles `styles.scss` plus every sibling sheet; its assertions are unchanged.
- The `server:auth` file list in `template.yaml` names the new paths.

## 3.0.0 — 2026-11-07

The template's own structure on Redux Toolkit, RTK Query and global SCSS
([ADR 0007](../../docs/adr/0007-react-redux-rtk-scss.md)). A breaking restructure: a project
generated from 2.x does not upgrade in place.

### Breaking

- The layer map is React's own: `app/` (wiring), `core/` (configuration, the auth guards and hint,
  the theme logic), `layout/` (the shell and the auth frame), `features/<module>/` (one directory
  per server module or screen group, with its routes file, pages, components, form schemas and
  copy), `store/` (Redux Toolkit slices, the listener middleware, the typed hooks), `services/`
  (the RTK Query API, one endpoints file per server module, over the generated SDK), `shared/`
  (components, utils), `models/` (one file per noun) and `styles/` (the global SCSS tree).
  `widget/`, `feature/<action>/`, `entity/` and the Next-style `app/(group)/page.tsx` files are gone.
- Pages are loaded with React Router's `lazy`, each its own chunk; after a redeploy an open tab
  that asks for a chunk the new image no longer has reloads itself (`vite:preloadError`).
- Removed without replacement: the `RequireRole` component (a staff route uses the `requireRole`
  loader guard; a control hidden by role is a product decision). Renamed: `ThemeToggle` is
  `ThemeMenu` in `layout/components/`; the shadcn `Field` family is `FieldFrame` in
  `shared/components/form/`; the session's 30 s staleness is the client's
  `refetchOnMountOrArgChange`, not a `SESSION_STALE_MS` constant. The `antialiased` body class is
  gone with Tailwind.
- Data: Redux Toolkit with RTK Query (`fakeBaseQuery` over the generated SDK, tags per server
  module, the route loader prefetches through the store) replaces TanStack Query and the generated
  query options. `call` returns `{ data } | { error: ApiError }` (a plain, serialisable object)
  instead of throwing an `ActionError`; a hook exposes the error and `.unwrap()` rejects with it.
- Styling: the global SCSS tree in `src/styles/` (`setup/`, `themes/`, `basics/`, `components/`,
  `views/`) with BEM class names replaces Tailwind CSS and the shadcn components; the primitives
  stay on Radix (`radix-ui`) and are rendered by `src/shared/components/`. The dark theme is
  `[data-theme='dark']` on `<html>` (was the `dark` class); `theme-init.js` and the theme listener
  write the resolved value. The generated brand tokens live in `src/styles/themes/brand.css`.
  Tailwind, `@tailwindcss/vite`, `tw-animate-css`, `tailwind-merge`, `class-variance-authority`
  and `components.json` are removed; no scaffolder is allowed.
- The generated client lives in `src/services/generated/` (was `src/shared/api/generated/`), with
  the plugins typescript, client-fetch, sdk and zod; its runtime is imported only by `services/`,
  its types only by `services/`, `store/`, `core/` and `models/`.
- Unit tests are co-located (`src/**/*.test.tsx`); `tests/unit/` keeps the tooling checks (the
  boundaries lint, the styles-tree scan, the density compile, the Playwright and e2e-database
  configs). `SIGNED_IN_ROUTES` moves to `tests/e2e/screen-routes.ts`.
- The import rules are the new table in `AGENTS.md`, enforced by `eslint-plugin-boundaries` with a
  seeded violation and an allowed case per row; a `style` attribute and a stylesheet import outside
  `main.tsx` are lint and test errors.

### Added

- `store/theme.slice.ts` with a listener that applies the theme, persists a user's choice (never
  the brand default) and follows the OS while the choice is `system`; `createStore()` is a factory,
  so a test owns a fresh store.
- `src/testing/` with `renderRoutes` (a memory router over the real route table and a fresh store)
  and `stubApi`.

### Unchanged

- The e2e suite's journeys and assertions (shell landmarks, skip link, 44 px targets, the 36 and
  32 px densities, every screen in both themes under axe, the auth journeys), the `phone` and
  `desktop` projects, `vite build && vite preview`, the `Dockerfile`, nginx, the Compose fragments,
  the deploy modes, the brand placeholders and the `check` command.

## 2.1.1 — 2026-10-29

### Fixed

- The root `.gitignore` no longer lists `.next/` and `next-env.d.ts`: they moved out of the shared `node` section into a `next` section that only `frontend/next` declares.

## 2.1.0 — 2026-10-29

The screens spec checks what it captures, and signed-in screens join it (plan 016 of the harness).

### Added

- `tests/e2e/screens.spec.ts` runs three checks on every route, theme and project, beside the screenshots (their names are unchanged): no axe violation of the `wcag2a`, `wcag2aa`, `wcag21a` and `wcag21aa` tags (in dark mode this is the contrast measurement), no horizontal scroll, and exactly one `h1`; before scanning, `screenProblems` waits for `networkidle`. A failure names the route, theme and project and lists the rule ids and targets (`screenProblems` in `tests/e2e/support.ts`).
- `SIGNED_IN_ROUTES` beside `ROUTES` (with the server's auth): `/profile` and `/forbidden`, captured and checked after signing up through the form. An entry may carry a `setup(account)` for a role-gated route; it receives only the browser-test database URL (a name ending in `_e2e`); against a running stack (`E2E_BASE_URL` set) the entries with a `setup` are left out when the tests are collected, with no registration spent. After a `setup` the spec signs out and signs in again so the session carries the promoted role, and each signed-in test sets its timeout from its number of captures. A route in both `NAV` and `SIGNED_IN_ROUTES` is captured only signed in. `AGENTS.md › Tests` documents it. A container-mode run now registers eight accounts, not six.
- `AGENTS.md › Auth` says what to update when a product renames the roles `user` and `admin`.
- A role setup's `account.databaseUrl` is a required string and the database guard is loaded only when the server has a database, so a project without one offers no setup surface and `auth` off with `database` on lints clean.

### Fixed

- The Account menu icon button stayed 36 px under `--density compact`; `size="icon"` and the trigger's skeleton now follow the density (32 px on a fine pointer, still 44 px on touch), and the desktop densities test expects it.

## 2.0.1 — 2026-10-28

Fixes for projects generated with non-default brand values; the default brand was unaffected.

### Fixed

- `tests/unit/theme-provider.test.tsx` used `toTheme('__THEME_DEFAULT__')` as its "anything else" value; the generator substituted the placeholder, so `--theme dark` or `--theme light` made `check` fail. It now uses `sepia`.
- The desktop test "controls keep the shadcn densities on the desktop project" expected 36 px controls, so `--density compact` (32 px Refresh button, as the CSS intends) failed `testE2e`. It now clears `data-density` for the comfortable sizes and sets `compact` for the compact ones, whatever the project was generated with.
- The generator now keeps the primary readable as text (4.5:1) on the page, cards and popovers, because the button's `link` variant paints `text-primary` there. A pale primary such as `--brand-primary '#ea580c'` (3.55:1 on white) made the auth screens fail the axe `color-contrast` check; its lightness now moves until it passes.
- The generator prints a `note:` line when it moves the primary's lightness for contrast (seed, shipped colour, mode), and the theme builder now checks the dark-mode primary against the page, cards and popovers the same way.
- "The theme menu switches to dark and the choice survives a reload" starts from Light, so it proves something when the project was generated with `--theme dark`.
- E2E timing race, threshold unchanged: the phone sheet is measured after its slide-in animation settles (a mid-slide read gave 43.99998 px).

## 2.0.0 — 2026-10-27

The frontend foundation for the single-page app (plan 013). A breaking restructure: a project generated from 1.x does not upgrade in place.

### Breaking

- New layers: `app/` (routing only), `widget/<section>/`, `feature/<action>/`, `entity/<noun>/` and `shared/` (`ui/`, `ui/pattern/`, `ui/form/`, `lib/`, `api/`, `auth/`, `config/env.ts`). The old `feature/health` is now `entity/health`, `feature/refresh-health` and `widget/system-status`.
- Moved paths: `src/lib/api/` is `src/shared/api/`, `src/env.ts` is `src/shared/config/env.ts`, and the data layer of a slice is its `api/` folder.
- The contract client changes: Hey API (`@hey-api/openapi-ts` 0.99.0) with its TanStack Query plugin replaces `openapi-typescript` and `openapi-fetch`. `src/lib/api/schema.d.ts` is replaced by `src/shared/api/generated/` (types, SDK, fetch client, zod, query options and keys; committed, lint-ignored). Re-run `bun run api:types`.
- `ActionResult` (`shared/lib/action.ts`) is removed. A mutation is a `useMutation` over `call`, which returns the data or throws an `ActionError` with our copy (never the server's text).
- `StatusPill` and the hand-written `Button` are replaced by badges and the shadcn button.
- `tests/unit/lint-zones.test.ts` is replaced by `tests/unit/eslint-boundaries.test.ts`; `eslint-plugin-boundaries` 7.2.0 replaces the hand-written import zones.
- `bun run test:e2e` starts a fresh API (`reuseExistingServer: false`) and the production build behind `vite preview`; with a database it runs `e2eDb && start` on `app_e2e` and refuses a name that does not end in `_e2e`. `retries` is 0.
- `vite preview` now shares the dev server's port and `/api` proxy (to `127.0.0.1`); both are `strictPort`.

### Added

- Design system: shadcn/ui (CLI 4.21.4, new-york) on `radix-ui` 1.8.0 in `shared/ui`, the same primitives and patterns as the Next template with React Router's `Link` and `NavLink`; OKLCH tokens from the generator placeholders; `h-9 pointer-coarse:h-11` sizing; a phone sheet navigation. A `ThemeProvider` (class strategy, brand default, system preference followed) with `public/theme-init.js`, a file rather than an inline script because the deployed pages carry `script-src 'self'`.
- Lint: the browser controls are errors outside `shared/ui`, a bare `fetch(` outside `shared/api`, `import.meta.env` outside `shared/config/env.ts`.
- Reads: TanStack Query 5.104.2. Loaders call `queryClient.query(...)`, widgets `useSuspenseQuery`, mutations invalidate the entity's key.
- Forms: React Hook Form 7.90.0 with `zodResolver`; `shared/ui/form/` bindings with `aria-invalid` and a merged `aria-describedby`; `reportFailure` puts field errors on their fields and toasts the rest (including a field error whose path is not a field of the form).
- Dates: `date-fns` 4.4.0 with `@date-fns/tz` 1.5.0 in `shared/lib/date.ts` (a daylight-saving gap is refused, an ambiguous time takes the earlier instant, an unknown zone does not throw).
- Errors and loading: a pathless route per group with its `HydrateFallback` and `ErrorBoundary` inside the group's layout, a catch-all that keeps a 404 in the shell, a skeleton per widget, and `root-error.tsx` for the rest.
- Auth, only with the server's `auth` flag: `shared/auth/session.ts` (`readSession`, `requireAccount`, `requireRole`, `redirectIfSignedIn`, `returnToOf`), `RequireRole`, `safeNextPath`, `feature/auth` (`useSignIn`, `useSignUp`, `useSignOut`), the `(auth)` group with sign-in and sign-up, `/forbidden`, the guarded `/profile`, `entity/user` and `widget/account-menu`. Without the flag the account slot is the theme menu.
- E2E: projects `phone` (every journey with axe) and `desktop` (shell and screens), their checks routed by `@phone` and `@desktop` tags, so no test skips at run time; journeys for health and Refresh, sign-up, sign-out, sign-in, a wrong password, a taken email on its field, a signed-in account kept off sign-in and a guarded redirect; `screens.spec.ts` writes `test-results/screens/`. A URL assertion after a sign-up, sign-in or sign-out waits up to 15 s.
- Cases: `default`, `split`, `bun`, `alone` and `auth-off`.

### Changed

- `shared/api/client.ts` configures the one client: relative `/api` on the page origin, same-origin cookies, and a `fetch` that turns a 401 into one `POST /api/auth/refresh` and a retry, collapsing concurrent refreshes into one. No token is readable by JavaScript.
- A `localStorage` flag (`session-hint`, never a token) limits the refresh to browsers that signed in. A refresh answered 400, 401 or 403 clears it (400 is what the servers answer once the browser has dropped the expired cookie); a 429, a 5xx and a network error keep it. The refresh, the hint and their tests are generated only with the server's `auth` flag.
- `E2E_BASE_URL` keeps its container mode; a blank value now counts as unset. The `_e2e` database guard lives in `scripts/e2e-database-url.ts`, runs only when Playwright starts its own API, words a malformed URL as the same refusal and rejects names such as `appe2e` and `app_e2e_old`.
- zod runs jitless, so the page raises no CSP `eval` violation.
- A form's email check words every failure itself, whatever format the generated schema carries.
- `AGENTS.md`: the layer map, where each addition goes, Reads, Mutations, Forms, Dates, Auth, Styling, Errors, Tests and Deployment rewritten (the client address note says it does not apply here).

### Upgrade notes

- Regenerate the project rather than editing a 1.x tree in place; move product code into the new layers and re-run `bun run api:types`.
- Fix imports of `@/lib/api/*` and `@/env`, and replace `ActionResult` call sites with `useMutation` over `call`.
- Install Playwright's browser once with `bun x playwright install chromium`; the suite needs the server's `start` command (and, with a database, its `e2eDb` command).
- Browsers that signed in before the upgrade have no session hint: they see the signed-out view until they sign in again.

## 1.1.0 — 2026-10-25

- The UI baseline (catalog ADR 0004): an app shell (`shared/ui/app-shell.tsx`, composed by
  `app/layout.tsx`; skip link, header with `<nav aria-label="Primary">` from `app/nav.ts`, one
  `main`, footer) and a `Button` primitive with a 44 px target (`shared/ui/button.tsx`).
- `globals.css` gains colour tokens (muted, border, input, primary, ring, with dark values) and the
  type, radius and shadow tokens. Spacing is Tailwind's default 4 px scale, unchanged.
- Playwright gains a `phone` project (Pixel 7, screenshots on) and `shell.spec.ts`.
- `AGENTS.md` (`Adding a feature`, `Styling`, `Tests`) states mobile first, the scales, the
  44 px rule, the shell, the phone project and the e2e data rule.
- The home page heading is `Home`; the project name is in the header.

## 1.0.0 — 2026-10-24

- First release: Vite and React 19 single-page app, React Router 8 in data mode, Tailwind 4,
  sonner and lucide-react, a typed client generated from the server's contract (committed
  `src/lib/api/schema.d.ts`), Vitest and Playwright with axe.
- Packaging: a `Dockerfile` with a `dist` target (built files only, for the server's image in
  `single`) and a `serve` target on `nginx-unprivileged` (non-root, templated port, the helmet
  headers, SPA fallback, `/api/` proxy) for `split`; the per-mode Compose fragment; stacks
  `react-python-fastapi` and `react-bun-express`.
- The root error boundary logs the cause with `console.error`, like the route boundaries.
- The client lint rule also covers the suffixed spellings (`client.ts`, `client.js`, `client.tsx`).
- Lint enforces the layer boundaries with disjoint zones, proved by a unit test that lints one
  seeded violation per zone.
- `AGENTS.md › Deployment` lists the Compose lines of both modes verbatim from `compose.yaml` (shown only when a server is in the project), so a project generated in one mode can be moved to the other; a unit test keeps them equal to the fragment.
