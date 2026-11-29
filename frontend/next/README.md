# frontend/next

Next.js 16 App Router with a typed API client, SDK and zod schemas generated from the server's
OpenAPI contract (Hey API), server actions on next-safe-action, forms on React Hook Form, Cache
Components, date helpers on `date-fns`, and, when the stack's server has its `auth` flag on, the
session glue (HttpOnly cookies, `proxy.ts` refresh, login and signup). The layer names of the
single-page templates (`app/` as the pages layer, `layout/`, `services/`, `actions/`, `models/`,
`shared/`, `core/`, `styles/`), Radix primitives on a global SCSS tree in cascade layers with a
sibling `.scss` beside every page and component (ADR 0012), Vitest and Playwright with axe.
Generated alone or as the `frontend` of the `next-bun-express` stack.

A generated app opens with the frame of its directory's type (ADR 0022) and no footer or example
screen: a header with the display name as the home link and the controls (the user menu with
auth, the theme menu without), the `Main` nav in the header (`site`, `platform`, any other
directory) or in a side nav (`app`, `admin`), a phone sheet for the nav, one `main` and an index
route of one `h1`. The first frontend task restyles or replaces it.

```text
src/app/
  layout.tsx            document, providers, AppToastHost
  nav.ts                NAV, the one navigation table
  (main)/               layout.tsx (AppMainLayout), page, loading, error, not-found, [...slug]
                        profile/, forbidden/ (with auth)
  (auth)/               with auth: layout, loading, error, _components/ (auth-card,
                        auth-loading, guest-only), login/, signup/
src/layout/             app-main-layout, app-header, app-side-nav (app, admin), app-menu,
                        app-nav-sheet, app-theme-menu, app-toast-host;
                        app-user-menu, app-user-menu-skeleton (with auth)
```

## Layout

- `template.yaml`: the manifest (commands, contract, HTTP surface).
- `base/`: the files copied into the generated package, including `AGENTS.md`, `bun.lock` and
  the committed `src/services/generated/`. `onlyWhen` in the manifest lists the files that exist
  only with a server (`server`: the generated client, `createApi`, the env module, `.env.example`) or
  with its `auth` flag (`server:auth`), and `@server` and `@server:auth` markers cover the lines
  inside shared files.
- `compose.yaml`: the Compose service body, keyed by the package directory at generation.
- `tests/cases.yaml`: the generated variants the catalog gates (`default`, `auth-off`,
  `stack-postgres`, `auth-off-postgres`, `site` (the `site` directory) and `brand` in the
  `next-bun-express` stack, `python` in `next-python-fastapi`, and `alone`).
- `CHANGELOG.md`: version history.

## Commands

| Intent | Command |
| --- | --- |
| install | `bun install` |
| dev | `bun run dev` |
| check | `bun run check` |
| typecheck | `bun run typecheck` |
| lint | `bun run lint` |
| format | `bun run format` |
| test | `bun run test` |
| test (e2e) | `bun run test:e2e` |
| contract | `bun run api:types` |

## Contract

`bun run api:types` (Hey API, `base/openapi-ts.config.ts`) regenerates `src/services/generated/` from the server's `openapi.json`.
Generated without a server, the package has no generated client, no `api:types` script, no API address and no API web server in the e2e config (ADR 0011); the harness adds them with a server.

The layer map of the generated package is in `base/AGENTS.md`.
