# frontend/angular

Angular 22 single-page app on standalone components and signals: `@ngrx/signals` stores, typed
forms over zod schemas, co-located SCSS on a global token tree, a typed client, SDK and zod schemas generated from the server's
OpenAPI contract (Hey API's Angular client), Vitest through `ng test` and Playwright with axe. When
the stack's server has its `auth` flag on it adds the session glue (same-origin HttpOnly cookies, one
refresh on a 401, route guards, login and signup in `pages/auth/`). Generated alone or as the
`frontend` of the `angular-bun-express` or `angular-python-fastapi` stack. The shape it follows is
ADR 0006 and `docs/conventions.md`. The frame follows the directory's type (ADR 0022): a header with
the brand, the nav and the controls, plus a side nav for `app` and `admin`; the index route is one
`h1` and no example screen (ADR 0010).

## Flags

| Flag   | Default | What it adds                                                                   |
| ------ | ------- | ------------------------------------------------------------------------------ |
| `i18n` | on      | Transloco, English and Hebrew (RTL), a language menu, copy loaded at runtime   |
| `pwa`  | on      | Web manifest, icons, the Angular service worker, update and install prompts    |

## Layout

- `template.yaml`: the manifest (commands, contract, HTTP surface, flags). `onlyWhen` lists the
  files that exist only with the server's `auth` flag (`server:auth`), its `database` capability or
  the `sidenav` of an `app` or `admin` directory, and `// @server:auth` markers cover the lines
  inside shared files.
- `base/`: the files copied into the generated package, including `AGENTS.md`, `bun.lock` and the
  committed `src/app/services/generated/`. Under `src/app/`:

  ```text
  layout/
    app-main-layout/   the frame: skip link, header, side nav (app, admin), main
    app-header/        brand, Main navigation (site, platform), controls, the phone sheet
    app-side-nav/      app and admin only
    app-menu/          the nav table as links
    app-user-menu/     with auth: Login, Signup or Settings, Theme, Language, Logout
    app-theme-menu/    the Theme group, standalone without auth
    app-language-menu/ with i18n
    app-install-button/, app-install-hint/   with pwa
    app-toast-host/    the toast outlet, mounted by app.component
  pages/auth/          with auth: auth-layout/, auth-card/, login/, signup/, verify-otp/, auth.routes.ts
  shared/components/   presentational, dropdown-menu/ and sheet/ among them
  ```
- `base/Dockerfile`, `base/nginx/`: the `dist` and `serve` image targets and the nginx config
  template and headers snippet of the `split` mode.
- `compose.yaml`: the Compose service body, keyed by the package directory at generation and written
  per deploy mode (`single`: build-only, `split`: nginx on its own port).
- `tests/cases.yaml`: the generated variants the catalog gates.
- `CHANGELOG.md`: version history.

## Commands

| Intent     | Command             |
| ---------- | ------------------- |
| install    | `bun install`       |
| dev        | `bun run dev`       |
| check      | `bun run check`     |
| typecheck  | `bun run typecheck` |
| lint       | `bun run lint`      |
| format     | `bun run format`    |
| test       | `bun run test`      |
| test (e2e) | `bun run test:e2e`  |
| contract   | `bun run api:types` |

## Contract

With a server, `bun run api:types` regenerates `src/app/services/generated/` from the server's
`openapi.json`; the package ships the committed output (produced from `server/python-fastapi` with
`auth` on). Generated without a server, the package has no generated client, no `api:types` script
and no `/api` wiring; the harness adds them with a server (`base/AGENTS.md`).

## Deploy modes

`single`: the server serves `dist/` and `/api` on one port. `split`: this package's nginx serves the
files and proxies `/api/` to the server. The API is always reached at relative `/api`.

The layer map of the generated package is in `base/AGENTS.md`.
