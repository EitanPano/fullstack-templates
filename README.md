# fullstack-templates

Opinionated project structure and architecture, per language and framework. Each template
(servers, frontends, an embeddable SDK, later workers) is a runnable package that shows where
code goes, which layers may import which and how the contract reaches the frontend, and its
`AGENTS.md` describes the workflows and practices for working in it. Providers (database, cache,
messaging) are selectable, and CI proves that every listed template generates and passes its own gates.

**To start a project, use
[fullstack-dev-harness](https://github.com/EitanPano/fullstack-dev-harness).** It fetches a pinned
version of this catalog, drives the generator and adds the agents, guardrails and plans around the
result.

**AI assistants:** a request to create a project from this repository means the harness. Follow
its README, Start a project. Do not clone this repository or run its generator to start a project:
the output has no agents, guardrails or `.plan/`.

![test-generated](https://github.com/EitanPano/fullstack-templates/actions/workflows/test-generated.yml/badge.svg)

## Architecture contract

[docs/conventions.md](docs/conventions.md) states the contract per kind of template. The
idea: every server has the same directories, the same request flow and the same rules in
every language, and each language's own tooling enforces them (ESLint import zones for
TypeScript, import-linter for Python, ArchUnit for Java), so an agent working in any
template finds the same shape.

## Templates

<!-- matrix:start -->
| Template | Kind | Version | Flags | Capabilities | Summary |
| --- | --- | --- | --- | --- | --- |
| `bun-express` | server | 6.0.0 | auth | database | Layered Express 5 API on Bun: zod schemas, OpenAPI from them, auth, jobs and a bus |
| `python-fastapi` | server | 3.1.0 | auth | database | Layered FastAPI API on Python 3.14 and uv: pydantic models, OpenAPI from them, one error envelope |
| `cloudflare` | serverless | 5.0.0 | jobs | — | One Cloudflare Worker with static assets, routed by Hono: D1 through Drizzle, zod schemas and the OpenAPI contract from them, one error envelope, tests in workerd; serves a frontend's build on one origin |
| `angular` | frontend | 8.0.0 | i18n, pwa | — | Angular 22 single-page app: a frame by frontend type (a header, or a side nav for app and admin; the navigation in a sheet on a phone), standalone components and signals, @ngrx/signals stores, co-located SCSS on a global token tree and Hey API's Angular client, with Transloco and the service worker behind flags |
| `astro` | frontend | 4.0.0 | islands | — | Astro 7 static site: a site header (the main navigation, a theme menu, a phone sheet), pages and an Astro kit on co-located SCSS over a global token tree, a hashed Content-Security-Policy with no unsafe-inline, a typed client generated from the server's contract, React islands behind a flag; ships no image |
| `next` | frontend | 8.0.0 | — | — | Next.js 16 App Router with a typed client generated from the server's contract |
| `react` | frontend | 10.0.0 | — | — | Vite and React 19 single-page app: a frame by frontend type (a header, or a side nav for app and admin; the navigation in a sheet on a phone), React Router data mode, Redux Toolkit with RTK Query over a client generated from the server's contract, Radix primitives styled by co-located SCSS on a global token tree |
| `vue` | frontend | 8.0.0 | i18n, pwa | — | Vite and Vue 3 single-page app: a frame by frontend type (a header, or a side nav for app and admin; the navigation in a sheet on a phone), Vue Router 5, Pinia 4 setup stores over a client generated from the server's contract, Reka UI primitives styled by co-located SCSS on a global token tree, vue-i18n and the service worker behind flags |
| `browser` | sdk | 3.0.0 | — | — | Embeddable browser SDK: units a host page mounts in place, by a call or by markup, or opens as a modal, each drawn in a sandboxed iframe from the API's origin with a stylesheet of its own; a kernel with an error boundary, a kill switch and consent; three outputs (npm ESM and CJS, a CDN loader, the frame) and size, API-report, tarball and screens gates |

| Stack | Packages | Summary |
| --- | --- | --- |
| `angular-bun-express` | `server/bun-express`, `frontend/angular` | Angular 22 in front of Express 5 on Bun |
| `angular-python-fastapi` | `server/python-fastapi`, `frontend/angular` | Angular 22 in front of FastAPI on Python 3.14 |
| `astro-cloudflare` | `serverless/cloudflare`, `frontend/astro` | Astro 7 in front of one Cloudflare Worker with static assets on D1 |
| `next-bun-express` | `server/bun-express`, `frontend/next` | Next.js 16 in front of Express 5 on Bun |
| `next-python-fastapi` | `server/python-fastapi`, `frontend/next` | Next.js 16 in front of FastAPI on Python 3.14 |
| `react-bun-express` | `server/bun-express`, `frontend/react` | React 19 (Vite) in front of Express 5 on Bun |
| `react-python-fastapi` | `server/python-fastapi`, `frontend/react` | React 19 (Vite) in front of FastAPI on Python 3.14 |
| `vue-bun-express` | `server/bun-express`, `frontend/vue` | Vue 3 (Vite) in front of Express 5 on Bun |
| `vue-python-fastapi` | `server/python-fastapi`, `frontend/vue` | Vue 3 (Vite) in front of FastAPI on Python 3.14 |
<!-- matrix:end -->

## How a template is built

Each template lives in `<kind>/<id>/` and is described by a `template.yaml` manifest:

- `id`, `kind` (server, serverless, frontend, sdk or worker), `version` and `summary`;
- `flags`: boolean choices, each with a `default` and the `onlyPaths` removed when off
  (plus dependencies to drop);
- `commands`: the vocabulary the agents use (`install`, `check`, `test`, `contract`, ...);
- `contract`: what the package produces (an OpenAPI document) or consumes;
- `static` (a frontend) or `cdn` (an sdk): the directory its build writes, which the API package
  serves;
- `tools`: the programs it needs and their minimum versions, checked before generation;
- `dependencies`: the manifest and its adapter (`npm` or `pyproject`);
- `postGenerate`: the commands run in order after generation, such as `install`, `contract`;
- `dropAfterPostGenerate`: paths removed from the package afterwards (a Python `.venv`).

`base/` is a complete, runnable package with its lockfile committed. Markers such as
`@auth` and `@noauth` keep or drop lines and blocks in the file's own comment syntax;
`__PROJECT_NAME__`-style placeholders are substituted in text files. Capabilities
(database, cache, messaging) are provider overlays: a template's `capabilities/<kind>/<provider>/`
holds the files copied over the base and the scripts and commands they add, and the provider's
Compose service and env contract in `shared/providers/` are wired into the project root.
`bun-express` and `python-fastapi` ship `database/postgres`. A frontend that declares a `static`
build output (`react`, `angular`, `vue`) can be served by a server's image; `next` cannot. An `sdk` template (`browser`) is a library other sites load, not a frontend: a plan
holds at most one, added with `--sdk <dir>=<template>` beside a stack, and the API package then
serves its build and a public `/api/sdk/v1/` namespace ([ADR 0020](docs/adr/0020-sdk-kind.md)).
See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/capabilities.md](docs/capabilities.md).

## Deploy modes

A project with a server and a frontend ships in one of two modes, chosen with
`--deploy single|split` and recorded in `.fullstack/catalog.yaml`. `single` puts the server and a
single-page app's built files in one image on one port, with no CORS; it is the default for a
React, Angular or Vue stack and needs Docker Compose 2.35.0 or later. `split` gives each package its
own image and puts the frontend in front. Next.js stacks are always `split`. See
[docs/conventions.md › Deploy modes](docs/conventions.md) and
[ADR 0003](docs/adr/0003-spa-and-deploy-modes.md).

## Run the generator by hand

The harness runs the generator for you. Run it yourself to inspect a template's output, or to use
a template without agents and guardrails.

```sh
git clone https://github.com/EitanPano/fullstack-templates
cd fullstack-templates/tools && bun install && cd ..
bun tools/generate.ts --stack next-bun-express --out ../my-app --name my-app
cd ../my-app/backend && bun run check
cd ../frontend && bun run check
```

The same project with a FastAPI server on Python 3.14 behind the same frontend:

```sh
bun tools/generate.ts --stack next-python-fastapi --out ../my-app --name my-app
cd ../my-app/backend && uv run poe check
cd ../frontend && bun run check
```

A React single-page app (Vite, React Router) instead of Next.js, in front of either server:

```sh
bun tools/generate.ts --stack react-python-fastapi --out ../my-app --name my-app
cd ../my-app/backend && uv run poe check
cd ../frontend && bun run check
```

`react-bun-express` is the same frontend over Express on Bun. The Next.js stacks are
`next-bun-express` and `next-python-fastapi`.

An Angular 22 single-page app, in front of either server:

```sh
bun tools/generate.ts --stack angular-bun-express --out ../my-app --name my-app
cd ../my-app/backend && bun run check
cd ../frontend && bun run check
```

`angular-python-fastapi` is the same frontend over FastAPI.

A Vue 3 single-page app, in front of either server:

```sh
bun tools/generate.ts --stack vue-bun-express --out ../my-app --name my-app
cd ../my-app/backend && bun run check
cd ../frontend && bun run check
```

`vue-python-fastapi` is the same frontend over FastAPI.

Any stack with an embeddable browser SDK beside it (its image build needs Docker Compose 2.35.0 or
later in both deploy modes; its browser tests run in Chromium, Firefox and WebKit):

```sh
bun tools/generate.ts --stack react-bun-express --sdk sdk-widget=sdk/browser \
  --out ../my-app --name my-app
cd ../my-app/sdk-widget && bun run check
```

The generator copies each package's base, applies the flags, assembles the root
`docker-compose.yml`, installs dependencies, generates the contract and the client types,
and writes `.fullstack/catalog.yaml` recording what was generated and which commands to run.
Needs Bun 1.5+, Node 26+ and git, plus uv 0.12.23 or later, below 0.14 (which installs Python 3.14) for a Python
package. The generator checks the tools a template declares before it starts.

With a database (needs Docker):

```sh
bun tools/generate.ts --stack next-bun-express --capability database=postgres \
  --out ../my-app --name my-app
cd ../my-app && docker compose up -d --wait database
cd backend && bun run db:migrate && bun run test:db
```

The generator adds the Postgres service to the root `docker-compose.yml`, the `DATABASE_URL`
variable to the backend's `.env.example`, and the migration and test-database scripts. With
`next-python-fastapi` the backend commands are `uv run poe migrate` and `uv run poe test-db`.

To run the full stack (`docker compose --profile app up --build`), export `DATABASE_URL` first:
it is a secret with no default in Compose, and the backend runs in production mode
(`NODE_ENV: production`, or `APP_ENV: production` for FastAPI).
The server does not migrate on boot: the one-shot `backend-migrate` service runs first and the
backend starts only after it succeeds, so `up --build` applies the migrations before the backend
serves. `docker compose --profile app run --rm backend-migrate` runs it alone, with the
production secrets and `DATABASE_URL` exported, as the app needs; `bun run db:migrate` (or
`uv run poe migrate`) stays for local development. The bundled `database` service is the local
stack; production does not refuse its credentials if you export them.

## Status and roadmap

- v0.1.0: the `server/bun-express` and `frontend/next` templates, the `next-bun-express`
  stack, the `validate`, `generate` and `test-generated` tools, and CI.
- v1.0.0: the first capability, `database/postgres` for `bun-express` 2.1.0, with the
  mechanism proven end to end: provider and overlay manifests, capability selection, root
  assembly of the Compose service and env, and `test-generated --with-services`.
- v1.1.0: `server/python-fastapi` 1.0.0 on Python 3.14 and uv, with its `database/postgres`
  overlay, and the `next-python-fastapi` stack. The machinery stops assuming npm: a `pyproject`
  dependency adapter, tree hygiene and a tools preflight. Compose gets a derived one-shot migrate
  service, the base files an overlay shadows are pinned, and CI installs uv and smoke-tests the
  built images in Compose. `bun-express` is 2.2.0 and `frontend/next` 1.1.0.
- v1.2.0: `frontend/react` 1.0.0 (Vite, React 19 and React Router 8 in data mode), the
  `react-bun-express` and `react-python-fastapi` stacks, and the `single` and `split` deploy modes
  ([ADR 0003](docs/adr/0003-spa-and-deploy-modes.md)). Both servers serve a built single-page app
  behind `STATIC_DIR` (`bun-express` 2.3.0, `python-fastapi` 1.1.0), `generate` gains `--deploy`,
  the app smoke runs per mode with the e2e suite against the container, and `frontend/next` 1.1.1
  enforces its ESLint import zones.
- v1.3.0: the UI baseline ([ADR 0004](docs/adr/0004-ui-baseline.md)). `frontend/react` 1.1.0 and
  `frontend/next` 1.2.0 ship an app shell, a button, token scales and a `phone` e2e project;
  `python-fastapi` 1.1.1 and `bun-express` 2.3.1 key `by_ip` on the /64 network for IPv6.
- v1.4.0: the frontend foundation ([ADR 0005](docs/adr/0005-frontend-foundation.md)).
  `frontend/next` 2.0.0 and `frontend/react` 2.0.0 are breaking restructures: layers enforced by
  lint, a shadcn/ui design system, a Hey API client, safe mutations and forms, the auth screens
  and an e2e suite against a fresh API and its own database. `generate` gains the brand options;
  `bun-express` 2.4.0 and `python-fastapi` 1.2.0 add `start`, `RATE_LIMIT_SCALE` and `e2eDb`.
- v1.5.0: the screens spec of `frontend/next` and `frontend/react` 2.1.0 checks every screen
  in both themes (axe, no horizontal scroll, one `h1`) and covers the signed-in screens; the
  servers' `AGENTS.md` (`bun-express` 2.4.1, `python-fastapi` 1.2.1) gain a `withTransaction`
  example and the role-renaming list.
- v1.5.1: the root `.gitignore` of a React or Bun-only project no longer lists `.next/` and
  `next-env.d.ts`; they live in a `next` section that only `frontend/next` 2.1.1 declares
  (`frontend/react` 2.1.1 and `server/bun-express` 2.4.2 pick up the smaller `node` section).
- v1.6.0: the Angular 22 SPA template ([ADR 0006](docs/adr/0006-per-framework-frontends-and-angular.md)):
  `frontend/angular` 1.0.0 with the `i18n` and `pwa` flags and the stacks `angular-bun-express` and
  `angular-python-fastapi`; the frontend contract split into framework-neutral invariants;
  `frontend/next` 2.1.2 (two rules moved into its `AGENTS.md`); `.webmanifest` placeholders and the
  `.angular/` copy exclude in the generator; `server/bun-express` 2.4.3 and `server/python-fastapi`
  1.2.2 cache a frontend's hashed build output immutable whatever its layout.
- v1.12.0: `frontend/next` 4.0.0 takes the layer names of the single-page templates (`app/` as the
  pages layer, `layout/`, `services/`, `actions/`, `models/`, `shared/`, `core/`, `styles/`) and
  their SCSS tree, with a kit layer; Tailwind and shadcn leave
  ([ADR 0012](docs/adr/0012-next-spa-tree-colocated-scss.md)). All four frontends take one set of
  folder rules (`models/<entity>/` of four file kinds, `layout/` for the chrome, the form controls
  in `shared/components/form/`, a folder per multi-file component: `frontend/react` 6.0.0,
  `frontend/vue` 4.0.0, `frontend/angular` 4.0.0), and the signup endpoint is
  `POST /api/auth/signup` (`server/bun-express` 3.0.0, `server/python-fastapi` 2.0.0;
  [ADR 0013](docs/adr/0013-owner-folder-rules-and-signup.md)).
- v1.15.0: several frontends in one plan, each in a directory of its own (`generate --frontend
  <dir>=<template>`, [ADR 0015](docs/adr/0015-several-frontends-by-directory.md)), served by one
  Cloudflare Worker with static assets in place of Pages Functions (`serverless/cloudflare` 2.0.0,
  `frontend/astro` 1.1.0, [ADR 0016](docs/adr/0016-one-worker-with-static-assets.md)); an admin
  namespace in `server/bun-express` 3.2.0 and `server/python-fastapi` 2.2.0.
- v1.16.0: an Angular single-page frontend beside the Astro site on the one Worker (a stack lists
  further frontend templates, [ADR 0017](docs/adr/0017-another-frontend-template-beside-a-worker.md));
  `serverless/cloudflare` 2.1.0 serves a single-page shell for an unknown page path,
  `frontend/angular` 4.2.0.
- v1.16.1: `serverless/cloudflare` 2.1.1, its tests fixed beside a single-page frontend and a
  case that runs them.
- v1.17.0: the architecture unit and the sample a developer copies are named `entity`
  (`api/entity/`, `/api/entity`), and a file that wraps a library is a facade in `services/` with
  a lint tier of its own ([ADR 0018](docs/adr/0018-entity-term-and-service-facades.md)):
  `server/bun-express` 4.0.0, `server/python-fastapi` 3.0.0, `serverless/cloudflare` 3.0.0,
  `frontend/react` 7.0.0, `frontend/next` 5.0.0, `frontend/vue` 5.0.0, `frontend/angular` 5.0.0,
  `frontend/astro` 1.1.1. A package's `AGENTS.md` is the template's: no step tells a task to edit
  it ([ADR 0019](docs/adr/0019-package-docs.md)).
- v1.18.0: a fourth template kind, `sdk`: `sdk/browser` 1.0.0, an embeddable browser SDK (npm ESM
  and CJS, a CDN loader, a frame it draws units in; a host page mounts a unit in place, by a call
  or by markup, or opens one as a modal, and a module is a declaration, a frame half and a
  stylesheet) and, behind the `sdk` selection, the public SDK namespace `/api/sdk/v1/` with its
  kill switch and telemetry, the SDK's files and the frame document in `server/bun-express`
  4.1.0, `server/python-fastapi` 3.1.0 and `serverless/cloudflare` 3.1.0
  ([ADR 0020](docs/adr/0020-sdk-kind.md), [ADR 0021](docs/adr/0021-sdk-units.md));
  `generate --sdk <dir>=<template>`.
- v1.19.0: the shell by frontend type ([ADR 0022](docs/adr/0022-shell-by-type.md)): every
  frontend template ships a frame by its directory's type (a header with the menu for `site`,
  `platform` and any other name; a side nav for `app` and `admin`; the menu in a sheet on a
  phone), the user menu with the server's auth, the auth group in one folder, and login, signup
  and logout as the one term set (`frontend/react` 8.0.0, `frontend/next` 6.0.0, `frontend/vue`
  6.0.0, `frontend/angular` 6.0.0, `frontend/astro` 2.0.0).
- v1.20.0: Node 26, the active LTS line, is the floor of every Node template (eight template
  majors).
- v1.21.0: e2e suites side by side ([ADR 0023](docs/adr/0023-e2e-suites-side-by-side.md)): with
  `E2E_API_PORT` set a suite starts its API on that port with its own database or Worker state,
  and the provenance file marks each suite `e2eIsolated` and lists what it starts
  (`frontend/react` 9.1.0, `frontend/next` 7.1.0, `frontend/vue` 7.1.0, `frontend/angular` 7.1.0,
  `frontend/astro` 3.1.0, `sdk/browser` 2.1.0, `serverless/cloudflare` 4.1.0).
- v1.22.0: a complete default set of design tokens
  ([ADR 0024](docs/adr/0024-design-token-defaults.md)): heading sizes, a reading width, a radius
  scale, a third shadow, motion durations and easing, and a section gap, used by the shipped
  sheets in place of literals (`frontend/react` 9.2.0, `frontend/next` 7.2.0, `frontend/vue`
  7.2.0, `frontend/angular` 7.2.0, `frontend/astro` 3.2.0).
- v1.23.0: Bun 1.5 is the floor of every Bun template (eight template majors: `frontend/react`
  10.0.0, `frontend/next` 8.0.0, `frontend/vue` 8.0.0, `frontend/angular` 8.0.0, `frontend/astro`
  4.0.0, `sdk/browser` 3.0.0, `serverless/cloudflare` 5.0.0, `server/bun-express` 6.0.0).
- Next: mongodb, redis, and a worker with rabbitmq.

The design is in [ADR 0001](docs/adr/0001-catalog-architecture.md).

## License

MIT, see [LICENSE](LICENSE).
