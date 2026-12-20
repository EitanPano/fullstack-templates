# Changelog

## 4.0.0 — 2026-12-20

Bun 1.5 is the floor.

### Breaking

- `engines.bun` is `>=1.5.0`, `packageManager` is `bun@1.5.0` and the generator checks `bun` 1.5 or later.
- The Cloudflare Pages build variable is `BUN_VERSION` 1.5 or later.

## 3.2.0 — 2026-12-08

A complete default set of design tokens ([ADR 0024](../../docs/adr/0024-design-token-defaults.md)). No file of a generated project moves and no existing token changes.

### Added

- `setup/_typography.scss`: `--text-4xl`, `--text-5xl`, `--leading-heading`, `--tracking-tight`, `--weight-bold`, `--measure`; the radius steps `--radius-sm`, `-md`, `-lg`, `-pill` derived from the brand's `--radius`; motion `--duration-fast`, `-base`, `-slow` and `--ease-out`, `-in`, `-in-out`; `--section-gap` (48 px, 64 px from `lg`).
- `--shadow-3` in the light and dark themes, for an overlay or dialog.

### Changed

- The shipped sheets use the tokens instead of literal durations, easings, `999px`, `calc(var(--radius) - 2px)` and the dialog's `--shadow-2`; the dialog now casts `--shadow-3`, and some entrance and exit timings land on the new scale.

## 3.1.0 — 2026-12-08

The e2e suite can run beside another package's suite ([ADR 0023](../../docs/adr/0023-e2e-suites-side-by-side.md)).

### Added

- `E2E_API_PORT`: set to a port, the suite starts the Worker there with `--port`,
  `--persist-to` and `--out`, so its state and assembled site live under
  `.e2e-state/p<port>/`, and every address that names the API follows. Unset, nothing
  changes; `E2E_BASE_URL` ignores it.
- The provenance file marks the package `e2eIsolated: true` and lists what its suite starts
  under `e2eDependsOn`.

## 3.0.0 — 2026-12-01

Node 26, the active LTS line, is the floor.

### Breaking

- `engines.node` is `>=26.0.0` and the generator checks `node` 26 or later; `@types/node` is 26.x.
- The Cloudflare Pages build variable is `NODE_VERSION=26`.

## 2.0.0 — 2026-11-29

The site frame ([ADR 0022](../../docs/adr/0022-shell-by-type.md) S3, superseding
[ADR 0010](../../docs/adr/0010-no-chrome-no-example-screen.md) D1 here). Astro ignores the frontend
type: the same frame at `frontend`, `site`, `admin` or any other directory. No auth and no i18n, so
no user menu and no language menu.

- `layouts/base-layout.astro` renders, in order: the skip link, `components/app-header/`, the one
  `main` (unchanged: no width, no padding, a viewport-high column) and the toast region. No footer.
- `components/app-header/`: the brand (the display name as the link to `/`, theme tokens only, no
  decoration), `components/app-menu/` as `<nav aria-label="Main">` built from `src/nav.ts` (the
  current entry `aria-current="page"`), and the theme menu at the end. Below `md` the bar's nav is
  `display: none` and a button named `Open navigation` opens a native `<dialog>` named `Navigation`
  holding the same menu; choosing an entry, the close button, the backdrop or Escape closes it.
- `components/ui/theme-menu/` replaces `theme-toggle/`: a button named `Theme` opening a menu of the
  radio items `Light`, `Dark`, `System` (the menu-button keyboard pattern), a plain `<script>`; the
  no-flash `public/theme-init.js` is unchanged. `services/theme.ts` loses `nextTheme` (no cycle).
- Every page now runs the frame's bundled module script (hashed into the policy) after
  `theme-init.js`; a page's content still adds none.
- Copy: `UI_COPY` gains `theme`, `themeChoice`, `mainNavigation`, `navigation`, `openNavigation`,
  `closeNavigation` and loses `themeToggle`, `themeCurrent`; the `unauthenticated` copy reads
  "You need to log in to do that." (the one term set, S2).
- `AGENTS.md`: the layer map names the frame and its parts, "where does X go" rows for a header
  control, a side nav and a footer (`components/app-footer/` by need), `The shell` says the first
  frontend task's `shell` line restyles or replaces the frame and `shell.spec` changes with it.

### Breaking

| Before | After |
| --- | --- |
| `src/components/ui/theme-toggle/theme-toggle.{astro,scss,ts}` | `src/components/ui/theme-menu/theme-menu.{astro,scss,ts}` |
| `initThemeToggle`, `[data-theme-toggle*]` | `initThemeMenu`, `[data-theme-menu*]` |
| `nextTheme` in `services/theme.ts` | removed |
| `UI_COPY.themeToggle`, `UI_COPY.themeCurrent` | `UI_COPY.theme`, `UI_COPY.themeChoice` |
| `base-layout.astro`: skip link and `main` only | skip link, `app-header`, `main`, toast region |
| (none) | `src/components/app-header/`, `src/components/app-menu/` |

Tests, removed → successor:

| Removed | Successor |
| --- | --- |
| `base-layout.test.ts` "writes no header, navigation or footer" | "renders the frame in order: skip link, header, main, toast region, and no footer"; "puts the main navigation inside the header" |
| `base-layout.test.ts` "loads the theme script as a file, the only script it writes" | "loads the theme script as a file, first, and no other classic script" |
| `build.test.ts` "references no script but the theme file and has no inline script" | "runs the theme file first and only Astro-bundled modules after it" (an inline module's hash must be in the policy) |
| `kit.test.ts` "theme-toggle is one named icon button with a status line and the three icons" | "theme-menu is a button named Theme opening a hidden menu of three radio items" |
| `toast.test.ts` "names the button by the current and the next choice" | `theme-menu.test.ts` "checks the stored choice and keeps the menu closed" |
| `toast.test.ts` "cycles the choice on a click, stores it and applies it" | `theme-menu.test.ts` "stores, applies and checks a chosen item, then closes and returns focus" |
| `theme.test.ts` "cycles light, dark, system" | the same `theme-menu.test.ts` choice test (`nextTheme` is gone) |
| `shell.spec.ts` "the 404 control is a 44 px touch target" | "the header controls and the 404 control are 44 px touch targets" |
| `shell.spec.ts` "compact density does not shrink the 404 control on the phone project" | "compact density does not shrink the header or 404 controls on the phone project" |

New: `app-header.test.ts` (the menu's entries and current entry, the header's order, the sheet),
`app-header-sheet.test.ts` (open, close on an entry, the close button and the backdrop),
`theme-menu.test.ts` (open, keys, Escape, outside click), and in `shell.spec.ts` the banner's home
link and Theme control, `Main` inside the banner (`@desktop`), the Theme menu applying a choice, the
phone sheet opening from the banner and closing on a choice and on Escape, and its 44 px targets.

## 1.1.1 — 2026-11-24

The generated client, its unit test and the smoke test follow the server's sample rename (`/api/module` → `/api/entity`,
[ADR 0018](../../docs/adr/0018-entity-term-and-service-facades.md)); `AGENTS.md` says "the reference entity", and "facade" only for a file that wraps a library (`theme.ts` wraps the browser's storage).

`AGENTS.md › Adding a feature` step 8 no longer tells a task to edit `AGENTS.md` ([ADR 0019](../../docs/adr/0019-package-docs.md)): it is the README's Features and a change-log line in this package's `.doc/architecture.md`. A project generated earlier changes the line "This file and the README's Features: say what the page does." by hand.

## 1.1.0 — 2026-11-22

The second (or only) frontend at any directory ([ADR 0015](../../docs/adr/0015-several-frontends-by-directory.md),
[ADR 0016](../../docs/adr/0016-one-worker-with-static-assets.md) W3). With one frontend nothing
changes except the lines below that name the port or the directory.

- Nothing assumes `frontend/`, port 4321 or being the only frontend: the dev server and `astro
  preview` listen on the package's own port (`__PORT__`, the next free one for a second frontend).
- Beside several frontends, the dev proxy of `/api` sends this frontend's own local host
  (`<dir>.localhost:<api port>`) as the `Host` header, so `/api/admin/*`, which the Worker answers on
  the `admin` frontend's host alone, is reachable from `admin`'s dev server.
- Beside several frontends, the e2e run starts the API's chain with `start --only <dir>`, waits on
  `http://127.0.0.1:<api port>/api/health` and opens `http://<dir>.localhost:<api port>`; the
  `request` fixture (`tests/e2e/support.ts`) goes to 127.0.0.1 with the page's host as the `Host`
  header, because Node does not resolve `*.localhost` on Windows.
- Tests: `astro-config.test.ts` (port and proxy), the Playwright config for both variants; cases
  `two` (`site` and `admin`, islands on `admin`) and `one-at-site`.

## 1.0.0 — 2026-11-17

First release ([ADR 0014](../../docs/adr/0014-astro-cloudflare-pages.md)): the Astro frontend of the `astro-cloudflare` stack, usable alone.

- Astro 7 static output (`build.format: 'file'`, no adapter), `security.csp` (a hashed `<meta>` policy on every page with `default-src 'self'` and the other fetch directives, no `'unsafe-inline'`), a skip link and one `main` as the shell, an index page of one `h1` and a 404 page; no accounts, no example screen.
- `pages/`, `layouts/`, `components/ui/` (button, field, input, card, alert, spinner, skeleton, toast, theme toggle) on co-located SCSS over the layered global token tree (OKLCH brand tokens, light and dark, density), `services/validation.ts` (the zod facade), `models/<entity>/`, `nav.ts`, `public/theme-init.js`.
- With a server (`contract: { consumes }`): the client, SDK and zod schemas generated by Hey API into `src/services/generated/`, `services/api.ts` (the one wrapper: the envelope becomes an `ApiError` with its request id), the copy table of every envelope code and the form helper for field errors, the `/api` dev proxy. Alone, none of it and no `contract` command (ADR 0011).
- Lint: the layer map as zones, a control only in the kit, `zod` only in its facade, the generated runtime only in `services/`, no `fetch`, no `import.meta.env` outside `src/env.ts`, no inline handler or style attribute; proved by `tests/unit/eslint-boundaries.test.ts`.
- Vitest (the layout and every kit component through Astro's container, the services against a stubbed `fetch`, the styles tree, the boundaries, a real `astro build`) and Playwright on `phone` and `desktop` (shell, screens with axe and no policy violation, smoke), served by `astro preview` alone and by `serverless/cloudflare`'s `start` in the stack.
- `AGENTS.md`: the layer map, where each addition goes, `Adding a feature`, `Adding a content page` (a content collection, endpoints for generated text files, redirects and headers) and `Migrating a site into Astro` (pass-through first, the policy inventory, one page family at a time).
- Flag `islands` (off): `@astrojs/react` and the `src/components/islands/` convention; no island ships.
