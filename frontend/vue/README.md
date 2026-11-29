# frontend/vue

Vue 3 single-page app on Vite: Vue Router 5 with explicit route tables, Pinia 4 setup stores, a
client, SDK and zod schemas generated from the server's OpenAPI contract (Hey API's fetch client),
forms on a composable over the generated zod schemas, Reka UI primitives styled by co-located SCSS
on a global token tree, vue-i18n, Vitest and Playwright with axe. When the stack's server has its `auth` flag on it
adds the session glue (same-origin HttpOnly cookies, one refresh on a 401, route guards, login
and signup). Generated alone or as the `frontend` of the `vue-bun-express` or
`vue-python-fastapi` stack. The shape it follows is ADR 0008 and
`docs/conventions.md › Frontend, single-page app`. A generated app opens with the frame its
directory's type needs (ADR 0022): a header with the brand and the controls (the user menu with
auth, else the theme and language menus), the main navigation in the header or, for `app` and
`admin`, in a side nav, a phone sheet, one `main` and an index route of one `h1`. No footer and no
status screen (ADR 0010); the first frontend task restyles the frame (`base/AGENTS.md › The shell`).

## Flags

| Flag   | Default | What it adds                                                                                                   |
| ------ | ------- | -------------------------------------------------------------------------------------------------------------- |
| `i18n` | on      | English and Hebrew (RTL), a language menu, a lazily loaded Hebrew copy table (vue-i18n stays in either mode)   |
| `pwa`  | on      | Web manifest, icons, the Workbox service worker (`vite-plugin-pwa`), update and install prompts                |

## Layout

- `template.yaml`: the manifest (commands, contract, HTTP surface, flags). `onlyWhen` lists the
  files that exist only with a server (`server`: the generated client, its wrapper, interceptors,
  error models and stores, with the `api:types` script and `@hey-api/openapi-ts`), with the
  server's `auth` flag (`server:auth`) or `database` capability, or with the side nav of an `app`
  or `admin` directory (`sidenav`), and `// @server` and
  `// @server:auth` markers cover the lines inside shared files. A `.vue` file takes template block
  markers only, so it imports a file that exists only with a flag through a `parts.ts` beside it.
- `base/`: the files copied into the generated package, including `AGENTS.md`, `bun.lock` and, in a
  stack, the committed `src/services/generated/`. Its `src/` is `app/` (routes, nav table), `layout/`
  (the frame: `app-main-layout`, `app-header`, `app-menu`, `app-theme-menu`, `app-toast-host`;
  `app-side-nav` for `app` and `admin`; with the flags `app-user-menu`, `app-language-menu`,
  `app-install-button`), `pages/` (`home/`, `not-found/`, and with auth `auth/` (the auth group:
  `auth-layout/`, `auth-card/`, login, signup, verify-otp, `auth.routes.ts`), `user/`,
  `forbidden/`), `shared/components/` (the `base-*` primitives and patterns, `page-container`,
  `base-sheet` and `dropdown-menu` among them, the form controls in `form/`), `models/` (one folder
  per noun), `store/`, `services/`.
- `base/Dockerfile`, `base/nginx/`: the `dist` and `serve` image targets and the nginx config
  template and headers snippet of the `split` mode.
- `compose.yaml`: the Compose service body, keyed by the package directory at generation and
  written per deploy mode (`single`: build-only, `split`: nginx on its own port).
- `tests/cases.yaml`: the generated variants the catalog gates (`default`, `platform`, `split`,
  `python`, `alone`, `alone-lean`, `auth-off`, `postgres`, `i18n-off`, `pwa-off`, `flags-off`,
  `brand`).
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

`bun run api:types` regenerates `src/services/generated/` from the server's `openapi.json`.
Generated without a server, the package has no generated client, no `api:types` script and no
`/api` proxy (ADR 0011); the harness adds them with a server. A project generated with a server
regenerates the folder from that server's own contract.

## Deploy modes

`single`: the server serves `dist/` and `/api` on one port. `split`: this package's nginx serves
the files and proxies `/api/` to the server. The API is always reached at relative `/api`.

The layer map of the generated package is in `base/AGENTS.md`.
