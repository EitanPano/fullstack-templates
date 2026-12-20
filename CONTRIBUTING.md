# Contributing

## Prerequisites

- Bun 1.5 or newer.
- Node 26 or newer.
- git.
- uv 0.12.23 or newer, below 0.14, for the Python templates (`server/python-fastapi` declares
  that window in its `tools`). uv installs Python 3.14 itself; the generator checks each
  template's `tools` before it starts.
- Docker with Compose: provider-backed tests (`--with-services`) and the image smoke
  (`--with-app`) start containers. Every `check` command runs without Docker. The `single`
  deploy mode needs Compose 2.35.0 or later, and so does `split` in a project with an sdk package;
  the app smoke of a `single` case checks it first.

## Running the tools

Install the tools' dependencies once:

```sh
cd tools && bun install
```

Then, from the repository root:

```sh
bun tools/validate.ts [--readme] [--lockfiles]
bun tools/validate.ts --pin <template>/<kind>/<provider>
bun tools/generate.ts --stack <id> --out <dir> --name <name> \
  [--flag k=v] [--capability k=v] [--deploy single|split] [--answers <file>] \
  [--template <kind/id> [--dir <dir>]] [--frontend <dir>=<template> ...] [--sdk <dir>=<template>] \
  [--display-name <text>] [--brand-primary <hex>] [--brand-neutral <hex>] \
  [--radius sm|md|lg] [--font system|inter] [--theme system|light|dark] \
  [--density comfortable|compact] \
  [--skip-post-generate] [--keep-staging]
bun tools/test-generated.ts [--list] [--case <id>] [--e2e [--install-browsers]] \
  [--with-services] [--with-app] [--keep]
```

- `validate` checks the catalog (manifests, indexes, schemas, markers, placeholders, the
  pins of every overlay, the headings an `AGENTS.md` must have) and dry-runs every
  flag combination. `--readme` rewrites the generated matrix in `README.md`. `--lockfiles`
  also checks each template's lock in a scratch copy, so a manifest edited without
  refreshing its lock fails: `bun install --frozen-lockfile` for an `npm` template,
  `uv lock --check` for a `pyproject` one. `--pin` is described under "Keeping an overlay in
  step with the base". `validate` prints `validate: ok` and exits 0 when everything holds.
- `generate` builds a project from a stack, from one template with `--template`, or from a plan with
  several frontends: each `--frontend <dir>=<template>` adds one beside a `serverless` API (refused
  beside a `server` package). With a stack the listed frontends replace the stack's frontend member
  and use its template, or a template its `stack.yaml` lists under `frontends` when the request holds
  more than one frontend (ADR 0017). `--sdk <dir>=<template>` adds the one sdk package of a plan beside
  a `--stack` (refused without one, with `--template`, twice, or for a template of another kind; it is
  never a frontend). The `sdk` selection is then on in every package, so the API package generates
  its SDK namespace, and the sdk's Compose service joins `docker-compose.yml` beside a `server`.
  `--skip-post-generate` leaves out install, contract and format; `--keep-staging` keeps the
  working directory for inspection.
- The brand options (and `answers.brand`) apply to a frontend; `tools/lib/theme.ts` builds the OKLCH
  tokens and fails, naming the pair, when a seed cannot pass the contrast checks. A server-only
  plan ignores them.
- `test-generated` generates each case from every template's `tests/cases.yaml` and runs
  its gates. `--list` prints the cases, `--case` runs one, `--e2e` adds the e2e suite (`--install-browsers` first installs Playwright's Chromium in each generated package that has one, and Chromium, Firefox and WebKit for an sdk package) and
  `--keep` keeps the output. `--with-services` starts a case's provider services with
  `docker compose up -d --wait`, runs `migrate`, `check`, `testDb` (and e2e), then
  `docker compose down -v`; without it a case with providers runs `check` only.
  `--with-app` runs the app smoke for a case that sets `withApp: true` in its
  `tests/cases.yaml` (`stack-postgres` in both server templates, and `default`, `split` and `bun`
  in `frontend/react`, and `stack-postgres` in `frontend/next`), and skips it otherwise. A case's `deploy` field selects the deploy mode it
  generates and is smoked in.
  It exports throwaway production secrets in the child environment only, runs
  `docker compose --profile app up --build --wait` (which builds the images and runs the
  migrate service), checks the server's `http.health` and `http.ready` on the host, and always
  ends with `down -v`. For a stack with a static frontend it also checks the SPA shell, a deep
  link, the JSON 404, and the server's public directory (`single`) or a non-root frontend
  container (`split`), then, with `--e2e`, runs the frontend's e2e suite against the container
  with `E2E_BASE_URL`. CI runs every case with `--e2e --with-services --with-app` on a pull
  request into `main`, a manual run and a tag; a pull request into `dev` runs only the touched
  templates' cases (every case when `tools/`, `shared/`, `stacks/`, `schemas/` or `index.yaml`
  changes) with `--with-services` and no e2e (`.github/select-cases.ts`). Run Postgres cases one
  at a time on one machine: they publish the database on host port 5432.
  A case with more than one e2e suite runs each with its own `E2E_API_PORT` (the API package's
  port + 10 + the suite's index from 0), logged per suite; a case with one runs it unset
  (ADR 0023 P8).

## Adding a template

Checklist, under `<kind>/<id>/` (for example `server/bun-express`):

- [ ] `template.yaml`, valid against `schemas/template.schema.json`.
- [ ] `base/`: the complete, runnable package with its lockfile committed.
- [ ] `compose.yaml`: the service body that goes into the project's `docker-compose.yml`.
- [ ] `AGENTS.md` inside `base/`: the layer map the agents load in that package.
- [ ] `README.md` and `CHANGELOG.md`; the manifest `version` and the changelog agree.
- [ ] `tests/cases.yaml`: each flag alone, each capability alone, each capability with
      every flag off.
- [ ] An `index.yaml` entry with the same summary and version as the manifest.
- [ ] `bun tools/validate.ts --readme`, then `bun tools/validate.ts` green.
- [ ] Every case green locally: `bun tools/test-generated.ts`.

### A template that is not npm

`server/python-fastapi` is the model. What differs from an npm template:

- **The adapter.** `dependencies: { manifest: pyproject.toml, adapter: pyproject }`. The
  loader refuses `flags.<f>.dependencies` and a capability's `dependencies` and `scripts` for
  this adapter, with "use markers in pyproject.toml".
- **Dependencies are markers.** A dependency or a poe task that belongs to a flag or a provider
  is a line in `pyproject.toml` that ends in the marker, in TOML's `#` comment syntax:

  ```toml
  "pyjwt>=2.15",  # @auth
  "psycopg[binary,pool]>=3.3",  # @database:postgres
  ```

  The marker pass drops the lines whose name is off, as it does in source files, and the
  post-generate `install` re-locks the result.
- **Editing dependencies.** Edit `pyproject.toml` by hand, then run `uv lock` in `base/` and
  commit both. Do not use `uv add` or `uv remove`: they rewrite the line and can drop a
  trailing marker.
- **The superset lock.** `base/uv.lock` is resolved from the whole `pyproject.toml`, where every
  marked line is present. A generated project that drops a line re-locks, and uv prunes the
  dropped package and what only it needed without moving any other version.
- **`dropAfterPostGenerate`.** Paths removed from the staged package after post-generate and
  before the final move: for Python the `.venv` (a moved one still points at the staging
  directory) and the tool caches. The first `uv run` in the project creates a new one.
- **`tools`.** Each entry is `{ name, min }`. Before staging, when post-generate will run, the
  generator runs `<name> --version` and compares it with `min` (a bare major such as `'24'` is
  allowed). A missing or old tool fails with its name, the version found and the minimum.
- **Tree hygiene.** Copying and listing share one ignore set (`tools/lib/files.ts`) that
  covers `.venv`, `__pycache__` and the tool caches; a `.gitignore` fragment for the language
  goes in `shared/gitignore/` and is named in the manifest's `gitignore`.
- **The agents file** must have the headings the harness cites: "Adding an entity", "Adding the
  data layer", "Errors" and "Tests". `validate` fails without them. No step in it tells a task to
  edit the package's `AGENTS.md`: product facts go to this package's `.doc/` (ADR 0019). In template
  text a bare `.doc/…` is the repository's root folder; the package's own is written "this
  package's `.doc/…`".
- **Where the gates run.** A raw `base/` that carries capability markers does not pass its own
  `check`: the marked lines import modules that only an overlay provides, and both variants of a
  marked line sit in the file until the generator picks one. This holds for `bun-express` and
  `python-fastapi` alike. The gates run in a generated project:
  `bun tools/test-generated.ts --case server/python-fastapi/default` generates the case and
  runs them (add `--with-services` for the database ones; `--list` prints the case ids).
  `--keep` leaves the project of a passing case and prints its path, to work in it.

A manifest `commands` entry is a program plus whitespace-separated arguments, run without a
shell: no pipes, redirects, quoting, variables or command substitution (the schema rejects
`& | ; < > ' " $` and backticks). Put anything more elaborate in a script and call that.

### Adding a frontend template

The contract is the ten invariants of [docs/conventions.md › Frontend](docs/conventions.md) (and
`› Frontend, single-page app` for an SPA), decided in
[ADR 0006](docs/adr/0006-per-framework-frontends-and-angular.md). A template's layers, import rules,
state, forms and design system are its own, written in its `base/AGENTS.md`; the catalog does not
prescribe them. Three models: `frontend/react` (an SPA on Redux Toolkit with RTK Query, Radix
primitives and co-located SCSS on a global token tree; [ADR 0007](docs/adr/0007-react-redux-rtk-scss.md)), `frontend/angular`
(an SPA on co-located SCSS on a global token tree, signal stores and Hey API's Angular client) and `frontend/vue`
(an SPA on co-located SCSS on a global token tree, Pinia setup stores, Vue Router and Reka UI;
[ADR 0008](docs/adr/0008-vue-pinia.md)). Take the nearest one.
The checklist is what `validate` and the cases prove.

- [ ] `template.yaml`: `kind: frontend`, `commands` for the fixed vocabulary, `http: { port, health }`,
      `placeholders`, `defaultStack`, and `onlyWhen: { "server": [...], "server:auth": [...],
      "server:database": [...], "sidenav": [...] }` for the files that follow the server or the
      type (`server`: paths, dependencies
      and scripts that exist only with one; [ADR 0011](docs/adr/0011-frontend-without-a-server.md))
      and its flags.
      A frontend declares no `auth` flag of its own.
- [ ] With a server, the invariants hold in the template's own terms: the generated client in a committed directory
      the agents file names; the API at relative `/api` with no compiled-in URL, no CORS and a dev
      proxy; one env module; the frame per type (a skip link, a header with the brand, a side nav
      on `sidenav`, the menu from the one nav table, the user menu on `server:auth`, one `main`
      filling a viewport-high column, no footer; [ADR 0022](docs/adr/0022-shell-by-type.md)), no
      example screen, an index route of one `h1`, and the page pattern owning the container
      ([ADR 0010](docs/adr/0010-no-chrome-no-example-screen.md)); the brand placeholders
      (`__THEME_LIGHT__`, `__THEME_DARK__`, `__THEME_RADIUS__`, `__THEME_FONT_STACK__`,
      `__THEME_DENSITY__`, `__PROJECT_DISPLAY_NAME__`) in the files that carry the tokens, with the
      dark selector the template declares; `theme-init.js` a file, never inline; with auth, the auth
      group in one folder, the guards, `/forbidden`, the 401 refresh that collapses and the session
      hint.
- [ ] The tests the template owns: its own glue once (the main layout's unit test, the one nav
      table that `screens.spec` reads, each frame component (header, side nav, menu, user menu,
      theme menu) with its unit test, the error mapping, theme
      toggling, form bindings and, with auth, the session helpers, every auth action's success and
      failure and a refresh that two concurrent 401s trigger once); the e2e `shell.spec` (the
      regions per type by landmark, never the brand's words),
      `screens.spec`, `smoke.spec` (structure, never the placeholder's words) and the auth
      journeys on the `phone` and `desktop` projects, with `reuseExistingServer: false`, `RATE_LIMIT_SCALE`, the API's command chained as `e2eDb && start`
      (no `globalSetup`), `E2E_BASE_URL` and `retries: 0`.
- [ ] The boundaries test: a spec in `tests/unit/` lints one violation and one allowed case per import
      rule through ESLint's Node API and the real `eslint.config.mjs`, and each message names the
      layer to use instead.
- [ ] `static: { out: dist }` in `template.yaml`, `index.html` at that root and content-hashed files.
      Without it the server cannot serve the build and `--deploy single` is refused for the template.
      The app smoke proves that the `dist` target holds an `index.html`.
- [ ] A `Dockerfile` with two targets: `dist` (`FROM scratch`, the built files at `/dist`) for the
      server's image to copy in `single`, and `serve`, the last and so the default target, the
      static server of `split`. The nginx config, its security-header snippet and a
      `.dockerignore` sit beside it.
- [ ] A `compose.yaml` fragment per mode, the build-only pattern: the `single` variant is a
      `@single-start` ... `@single-end` block with `build: { context, target: dist }` and
      `scale: 0` (no ports, no `depends_on`, no profile); the `split` variant is a
      `@nosingle-start` ... `@nosingle-end` block with `target: serve`, the ports and the `app`
      profile, and its `environment` and `depends_on` lines marked `@server` so a lone frontend has
      none. In a fragment an app secret is `${NAME-}` (the runner generates it; the app refuses an
      empty one); an optional setting is `${NAME:-}` or `${NAME:-default}` (the runner never
      generates it; empty means unset). `single` is a reserved selection, true only with a server in the plan and
      `--deploy single`; `validate` dry-runs the file with it on and off.
- [ ] `base/AGENTS.md` has the headings `Adding a feature`, `Styling`, `Errors`, `Tests` and
      `Deployment`, matched exactly; `validate` checks them in every frontend template. The layer
      map, the import rules and, under `Adding a feature`, the recipe for a new entity are
      required by the contract but are not checked headings.
- [ ] `tests/cases.yaml`: `default` (the stack in its default mode), a case with `deploy: split`, a
      case per other server in the catalog, `alone` (the frontend generated by itself: no server, no
      generated client; its `check` and e2e run) and a case per flag turned off. Set `withApp: true` on the cases
      that build images.
- [ ] A case that needs a server flag or a capability sets it from the frontend's own case (the
      `cases.schema.json` fields for the server's flags and capabilities): `stack-postgres`,
      `python` and `auth-off` in `frontend/next/tests/cases.yaml` are the model. A `withApp` case
      runs its production e2e against the image with `E2E_BASE_URL`.
- [ ] A stack case may list `frontends: ["<dir>=<template>", ...]` (in order, in place of the stack's
      frontend member, as `generate --frontend`; the first takes the case's own flags) and
      `packages: { <dir>: { flags, capabilities } }` for the further packages. `two` in
      `frontend/astro/tests/cases.yaml` is the model: `frontends: ["site=frontend/astro",
      "admin=frontend/astro"]` with `packages: { admin: { flags: { islands: true } } }`.
- [ ] A `brand` case (non-default `answers.brand` values, as the `brand` case of each frontend sets
      them) runs every gate: the default-brand cases cannot catch a brand value that breaks a test
      or a contrast check.
- [ ] A `.conf` file (the nginx config) may carry markers, in `#` comments, and placeholders. A new
      file type that needs markers is added to `tools/lib/markers.ts` only: `placeholders.ts`
      derives its text types from it (a `.webmanifest` is a text type for placeholders only, as JSON
      has no comment syntax). A marker or placeholder in a file of a type neither knows
      fails generation and `validate`, naming the file. In SCSS a whole-line `// @word` comment is
      read as a marker: never write one.
- [ ] A stack in `stacks/` per server, an `index.yaml` entry and the README matrix
      (`bun tools/validate.ts --readme`).
- [ ] Proof: `bun tools/test-generated.ts --case frontend/<id>/default --e2e --with-app`, and the
      same for every other case that sets `withApp`. A case with a database needs Postgres on host
      port 5432: run those one at a time (see "The e2e database").

A frontend that ships no image says `docker: false`: no `compose.yaml` (one that exists is
refused), no `withApp` case, `--deploy` refused. It joins a plan alone or beside a `serverless`
package, never beside a `server`.

### Adding a serverless template

A `serverless` template (ADR 0014) is an API that runs as a provider's functions: no process, no
image. It lives in `serverless/<provider>/`, and its project directory has the same two segments
(`serverless/cloudflare`): a stack `dir`, a `--dir` value and a provenance key are one segment or
exactly two, nothing deeper (a frontend with `docker: false` may take two as well; a package that
ships a Compose service takes one). A second provider is a sibling, and a folder that already
holds `serverless/other/` is left alone.

- **It is the plan's server.** A frontend's `server` selection, `server:<flag>`, `onlyWhen`,
  `__SERVER_*__` placeholders and `contract: { consumes: "<server>/..." }` resolve to it. A plan
  has at most one `server` or `serverless` package. It may declare `contract: { produces }`,
  `http`, `migrate`, `testDb` and `e2eDb`, and it must declare `start` (a frontend's e2e runs it);
  the data engine is part of the base. `__SERVER_E2E_DATABASE_URL__` is always empty for it.
- **What it may not have.** `compose.yaml`, `static`, `capabilities`, `onlyWhen` (but its one `sdk` key), `docker`, a brand
  case, `withApp`. Its agents file keeps the server's five headings. The plan has no deploy mode and
  writes no `docker-compose.yml`; `--deploy` fails, and `single` is false.
- **The frontends** (ADR 0015). With a frontend in the plan it gets `__FRONTEND_PATH__` and
  `__FRONTEND_OUT__` (the first frontend's dir path and `static.out`), `__FRONTENDS__` (a JSON list
  of `{dir,path,out,port}`), `__FRONTEND_HOSTS__` (the local host map) and the `frontend` and
  `frontends` selections (`@frontend`, `@frontends`; a flag may not be named either). Without a
  frontend the first two are undefined, so a kept line that uses one fails the run, naming the
  file; the list is `[]` and the host map empty. A frontend reaches the server as `../__SERVER_DIR__`, which works for a two-segment value.
- **Cases.** Alone: install, `check`, `testDb` when declared; no service, no Docker. A frontend case
  in its stack runs the frontend's `check` and, with `--e2e`, `testE2e` (its config starts the API
  from the placeholders); the runner starts no service and runs no `migrate`, and it skips the
  serverless package's own gates (log line `SKIP serverless/<id>: its own cases run its gates`):
  run `serverless/<id>/default` and each flag's case for those; a serverless case may list a stack's
  frontends (`two-templates`), its own flags staying on its package. A frontend case sets the API's flags
  with `server: { flags }`.
- **Gitignore.** Its manifest lists `[node, cloudflare]`; `shared/gitignore/cloudflare.gitignore`
  holds `.wrangler/`, the local variables file, `.astro/`, `dist/` and `.e2e-state/`.
- **Where the gates run.** A raw `base/` carries placeholders and `@frontend` markers (`assemble.mjs`,
  `wrangler.jsonc`), so its `check` does not pass in place: generate the case with `--keep` and work
  in that project (`bun tools/test-generated.ts --case serverless/cloudflare/default --keep`).
- **Markers.** `.jsonc` takes `//`; `.astro` takes `//` in its frontmatter and `<!-- -->` in its
  markup. Two flags may list one path in `onlyPaths`: it exists while both are on.

### Adding an sdk template

An `sdk` template (ADR 0020, ADR 0021) is a library other sites load into their pages, in
`sdk/<id>/` (the
model is `sdk/browser`). The contract is the twelve invariants of
[docs/conventions.md › SDK](docs/conventions.md); a template's layers, lint and recipes are its own,
written in its `base/AGENTS.md`. The checklist is what `validate` and the cases prove. A `server`
or `serverless` template added later ships the namespace of
[docs/conventions.md › Server](docs/conventions.md) behind the `sdk` selection (`onlyWhen: { sdk }`
and `@sdk` markers, see "Markers and placeholders") and an `sdk` case.

- [ ] `template.yaml`: `kind: sdk`; `cdn: { out: <dir> }` (required: the directory the build writes,
      which the API package serves; never `static`); `contract: { consumes: "<server>/openapi.json" }`;
      `http: { port, health }` for the playground (a port no other template uses); `defaultStack`
      (the stack its cases and `default` use); `commands` for the fixed vocabulary, without `build`
      (the package script `build` is not a command); `postGenerate: [install, contract, format]`,
      never the build. It may not declare `static`, `capabilities`, `onlyWhen`, `docker`, `withApp` or
      a brand case; flags are allowed. No stack lists it: it comes from `--sdk`, once per plan, and
      always beside a stack, so a lone `--template sdk/<id>` is refused.
- [ ] `base/AGENTS.md` has the headings `Adding a feature`, `Public API`, `Errors`, `Tests`,
      `Styling` and `Deployment`, matched exactly; `validate` checks them. A feature is a module of
      the package.
      The layer map and import rules are required by the contract and are not checked headings.
- [ ] A `Dockerfile` with a `build` stage and a `dist` target (`FROM scratch`, `dist/cdn` copied to
      `/sdk`), and a `compose.yaml` fragment that is a build-only service (`build: { context, target:
      dist }`, `scale: 0`, no ports, profile or `depends_on`), the same in both deploy modes. The
      API package's image reads it as `additional_contexts: { sdk: "service:<dir>" }`, so Compose
      2.35.0 is the floor for `split` in a project with an sdk.
- [ ] `cdn.out` holds one folder per major of the package's own version: `v<major>/loader.js`,
      `v<major>/frame.js`, `v<major>/frame.css` and `v<major>/frame.html`. The API package serves a
      `.js` or `.css` of that shape at
      `/api/sdk/dist/v<major>/` and the frame document at `/api/sdk/frame/v<major>`; a layout that
      differs is not served. A new major takes the old major's files away from loaders in use
      until the project keeps old builds (ADR 0020 N4).
- [ ] `check` runs, in this order and with no Docker and no browser, typecheck, lint, format, unit
      tests, `build`, the size budget (`size`), the API report (`api`), `pack:lint` (`publint` and
      are-the-types-wrong on the tarball) and `consumers` (three files, ESM, CJS and no DOM,
      installed from the tarball). A boundaries test lints one violation and one allowed case per
      import rule through the real ESLint config.
- [ ] The API report is committed as `etc/sdk.api.txt`, not `.md`: the generator and `validate` read
      a `// @public` tag as an undeclared marker in every text type, so the report holds `// public`
      and `scripts/api.mjs` runs api-extractor, rewrites the tags and compares the file itself
      (`api:update` writes it). A `// @tag` line in a committed text file fails the run.
- [ ] `testE2e` runs the browser suite in Chromium, Firefox and WebKit, because a guest behaves
      differently in each. The config starts a fresh API package (with `SDK_KEYS`, `SDK_DIR`
      pointing at the e2e build, `SDK_ENABLED` and `RATE_LIMIT_SCALE=100`) and two host servers on
      another origin than the API, with no inline script. `--install-browsers` installs the three
      engines for an sdk case (`--with-deps` on Linux); `check` does not run the suite. Two more
      projects run `screens.spec` alone, `phone` (WebKit) and `desktop` (Chromium): each unit in
      `tests/e2e/unit-screens.ts`, light and dark, as a file under `test-results/screens/`, with an
      axe scan and no horizontal overflow in the frame. The harness reads those files.
- [ ] `contract` generates types only (no client, no `zod`), only for the operations under
      `/api/sdk/`, and refuses a server whose document has none: `@hey-api/openapi-ts` writes the
      whole API when its filter matches nothing, so the package's script checks the input first and
      restores the committed output if a path outside `/api/sdk/` appears.
- [ ] `tests/cases.yaml`: `default`, which names a `stack` (omitted, the manifest's `defaultStack`);
      the runner adds the template at `sdk-<id>`, runs its `check` and, with `--e2e`, its
      `testE2e`. No `withApp`. Each API template carries an `sdk` case of its own
      (`sdk: "sdk-example=sdk/<id>"`) that generates the pair and runs the API's gates; the sdk's
      gates run in its own case, and the API's case logs `SKIP <dir>: its own cases run its gates`.
- [ ] The tokens an sdk package gets are declared by the generator (`__SERVER_*__`, `__PACKAGE_DIR__`,
      `__PORT__`, `__SDK_GLOBAL__`, `__SDK_SLOT__`; see "Markers and placeholders"). It ships no
      placeholder or
      example module (ADR 0010) and no step that edits its `AGENTS.md` (ADR 0019).
- [ ] An `index.yaml` entry, a `README.md` and `CHANGELOG.md`, `bun tools/validate.ts --readme`, then
      `bun tools/validate.ts` green, and the case green: `bun tools/test-generated.ts --case
      sdk/<id>/default --e2e --install-browsers`.

## Adding a provider

A provider is one implementation of a capability, described once for every language
(`shared/providers/<kind>/<id>/`). Checklist:

- [ ] `provider.yaml`, valid against `schemas/provider.schema.json`: `kind`, `id`, `name`,
      `service` (the Compose service name), `compose` (the file below), `env` and `files`.
- [ ] `compose.yaml`: a partial Compose document, a `services` map that defines `service`
      with a healthcheck that is true only when the service is ready for connections, and
      the `volumes` it needs. Credentials in it are for local development only.
- [ ] `env`: one entry per variable, with a `summary` (it becomes the `.env.example`
      comment) and the `local`, `compose` and `test` values (one line, none of newline, `$`, braces,
      quotes or backslash). Mark a credential `secret: true` so Compose wires it with no default,
      and name the variable that overrides the test value in `testOverride`.
- [ ] `files`: what is copied to the project root when absent, such as `db/init.sql` (which
      must create the test database).
- [ ] At least one template lists the provider and ships its overlay; `validate` fails a
      provider no template uses.

## Adding an overlay

An overlay binds one provider to one template, in
`<kind>/<id>/capabilities/<capability>/<provider>/`. Checklist:

- [ ] `capability.yaml`, valid against `schemas/capability.schema.json`: `kind`, `provider`,
      `summary`, and as needed `dependencies`, `scripts` (lines for the package manifest;
      a name the base already has is refused), `commands` (`testDb`, `migrate`, `e2eDb`),
      `container` and `pins`. In a `pyproject` template the dependencies and tasks are
      markers in `pyproject.toml` instead, so there is no `dependencies` or `scripts`.
- [ ] `container.migrate` when the provider needs a schema (a database): the command the
      image runs once, as a program plus arguments with no shell (for example
      `python -m app.infra.scripts.migrate`). The generator derives from it a one-shot
      `<dir>-migrate` service in the root `docker-compose.yml`. It is the package's service with
      the same `build` and `environment`, that command, no ports, `restart: "no"`, profile
      `app`, and `depends_on` the provider's service with `service_healthy`. The package's
      service gains `depends_on: { <dir>-migrate: { condition: service_completed_successfully } }`,
      so `docker compose --profile app up --build` migrates before the server starts, and
      the server does not start when the migration fails. Two capabilities with
      `container.migrate` in one package are an error. The `migrate` command stays for local
      development.
- [ ] `overlay/`: the files that replace or join `base/`, at the same relative paths.
- [ ] The provider is listed in the template's `capabilities.<kind>.providers`.
- [ ] `pins`: every base file the overlay replaces, pinned (see below); run
      `bun tools/validate.ts --pin <template>/<kind>/<provider>` to write them.
- [ ] Shared files carry markers where the two variants differ: `@<kind>` (any provider),
      `@no<kind>` (none) or `@<kind>:<provider>` at the end of a line, or the `-start` and
      `-end` forms around a block. Keep the no-capability variant byte for byte what it was.
- [ ] A file that only makes sense with a flag on lives under that flag's `onlyPaths` in the
      template, or is listed in the capability's `flags.<name>.onlyPaths` (for a new file the
      base lacks); the generator copies overlays before it removes both, so `auth=false`
      drops it.
- [ ] Two cases in `tests/cases.yaml`: the capability alone at the default flags, and the
      capability with every flag off (`validate` fails without them).
- [ ] `bun tools/test-generated.ts --case <id> --with-services` green for both: migrate,
      `check`, `testDb`.
- [ ] The template's `AGENTS.md` describes the variant, its `README.md` and `CHANGELOG.md`
      follow, and the version is bumped in `template.yaml` and `index.yaml`.

### Keeping an overlay in step with the base

An overlay file replaces the base file at the same path, so a fix to the base file does not
reach a project generated with the capability unless the overlay copy gets it too. The
capability manifest therefore pins every base file its overlay shadows:

```yaml
pins:
  src/app/services/db.py: 08c5a463d54c1f1150b0ebb0b998e9db025a6208
```

A pin is git's blob id of the base file with CRLF read as LF, so Windows and Linux checkouts
agree. A file is shadowed when its path is in both `base/` and `overlay/`, unless the capability
lists it under a flag's `onlyPaths`. An `onlyPaths` entry must be a file only the overlay adds, so
the loader refuses one that also exists in `base/` (a flag that is off would delete the base file
too, and pins would not see it). `validate` fails when:

- a shadowed file has no pin;
- a pin names a file the overlay does not shadow;
- a pinned file's base has changed since the pin was written.

When a pull request changes a shadowed base file, reconcile the overlay copy by hand, then run:

```sh
bun tools/validate.ts --pin server/python-fastapi/database/postgres
```

`--pin` rewrites only the `pins` map of that `capability.yaml`. For each file whose pin moved
it prints `git diff <old pin> <new pin>`, the base change since the overlay was last reconciled,
so you can check the overlay copy has it. It writes the new blob into git's object database so
the diff works before you commit, validates nothing else, and cannot be combined with
`--readme` or `--lockfiles`. The pin only says the base moved: it never merges, so re-pinning
without reading the diff defeats it. Pins are checked by `validate`, not at generation.

### Markers and placeholders

Markers are written in the file's own comment syntax (`//`, `--` in `.sql`, `#` or
`<!-- -->`, chosen by extension or file name) and name a flag or a capability:

- `@<name>` at the end of a line keeps that line only when `<name>` is on; `@no<name>`
  keeps it only when `<name>` is off.
- `@<name>-start` and `@<name>-end` (or `@no<name>-start` ... `@no<name>-end`), each on a
  line of their own, wrap a block. Blocks do not nest.
- Names match `[a-z][a-z0-9-]*(:[a-z0-9-]+)?`; `@database` is true when any provider of the
  capability is selected and `@database:postgres` when that provider is; the `no` prefix
  negates either.
- A frontend's selections include `server:<name>` for each flag and capability kind its stack's
  server selected (`server:auth`, `server:database`), all off when the frontend is generated alone.
  A template's `onlyWhen: { "server:auth": [paths] }` keeps those files only while it is on;
  a `server` or `serverless` template takes the one key `sdk` (a path list or the object form) for
  files that exist only in a plan with an sdk package. `validate` dry-runs a frontend with each server selection on and off. A frontend manifest cannot
  declare a flag named `auth`, so `--flag auth=...` still means the server's. `server:serverless` is
  one more fact, on when the plan's API is a `serverless` package (a flag cannot be named `serverless`).
  The bare key `server` keeps its files only when the plan has a server package. A value is a path
  list or an object `{ onlyPaths, dependencies: { remove }, scripts: { remove } }` (at least one key):
  `onlyWhen: { server: { onlyPaths: ["src/api"], dependencies: { remove: ["@hey-api/openapi-ts"] },
  scripts: { remove: ["api:types"] } } }`. A selection only removes; the loader checks that each named
  path, dependency and script exists in `base/` and that no flag of the template removes the same
  name; the pyproject adapter refuses dependency and script removal.
- `server` (the plan has a server package), `single` (the plan deploys as one image, which
  needs a server), `sdk` (the plan holds an sdk package, ADR 0020; true in every package of it),
  `frontend` (a `serverless` package's selection: the plan has a frontend) and
  `frontends` (a `serverless` or `frontend` package's: the plan holds more than one frontend) are
  reserved selections; a manifest cannot declare a flag of any of these names.
- A name that no flag or capability declares fails validation, as does an unbalanced block
  or a marker left in generated output. `validate` dry-runs the marker pass for every flag
  combination; `test-generated` proves each declared case generates and passes its gates.

```ts
const sessions = createSessions() // @auth
// @noauth-start
const sessions = null
// @noauth-end
```

Placeholders are `__NAME__` tokens substituted in text files. A template declares its own
in `placeholders` (usually `__PROJECT_NAME__`); the generator also provides
`__PACKAGE_DIR__`, `__PORT__`, `__SERVER_DIR__`, `__SERVER_PORT__`, `__SERVER_DEV_COMMAND__` and
`__FRONTEND_DIR__` (the frontend's directory, for a server's Compose fragment). A `serverless`
package beside a frontend also gets `__FRONTEND_PATH__` and `__FRONTEND_OUT__` (the first frontend's
directory path and `static.out`), `__FRONTENDS__` (a JSON list of `{dir,path,out,port}`) and
`__FRONTEND_HOSTS__` (the local host map). With no frontend in the plan the first two are
undefined, so a kept line that uses one fails the run naming the file (wrap it in `@frontend`),
and the other two are `[]` and empty. A `server` or `serverless` package of a plan with an sdk
also gets `__SDK_DIR__` (the sdk's directory), `__SDK_PATH__` (the path to it from the package's
own directory, as `__FRONTEND_PATH__` is), `__SDK_OUT__` (the sdk's `cdn.out`) and `__SDK_PORT__`.
Without an sdk they are undefined, so a kept line that uses one fails the run naming the file (wrap
it in `@sdk`), and no other package may use one. The sdk package gets `__SERVER_DIR__`,
`__SERVER_PORT__`, `__SERVER_START_COMMAND__`, `__SERVER_E2E_DB_COMMAND__`,
`__SERVER_E2E_DATABASE_URL__` and `__SERVER_DEV_COMMAND__` as a frontend does, and `__SDK_GLOBAL__`:
its directory's last segment with a leading `sdk-` dropped, in PascalCase, plus the suffix `Sdk`
so a host's own global is not taken (`sdk-widget` is `WidgetSdk`); the name after `sdk-` starts with
a letter. It also gets `__SDK_SLOT__`, the attribute a page marks a slot with: `data-` and that
global in kebab case (`data-widget-sdk`).
Each package's `__PORT__` is unique in the plan. A frontend's e2e
config also gets `__SERVER_START_COMMAND__` (the server's `start` command; from a nested
`__SERVER_DIR__` write `../__SERVER_DIR__`),
`__SERVER_E2E_DB_COMMAND__` (its `e2eDb` command; empty without a database) and
`__SERVER_E2E_DATABASE_URL__` (the provider's `e2e` URL; empty without one). A frontend also gets
the brand placeholders `__PROJECT_DISPLAY_NAME__`, `__THEME_LIGHT__`, `__THEME_DARK__`,
`__THEME_RADIUS__`, `__THEME_DEFAULT__`, `__THEME_DENSITY__`, `__THEME_FONT__` and
`__THEME_FONT_STACK__` (the CSS blocks go into `src/styles/themes/brand.css`, in every frontend). A declared token left in the output
fails the run; undeclared tokens such as `__dirname` are ignored.

## Refreshing `frontend/next/base`

When Next is bumped:

1. Scaffold a clean app with the new version:

   ```sh
   bun x create-next-app@<version> frontend --ts --no-tailwind --eslint --app --src-dir \
     --import-alias "@/*" --use-bun --disable-git --no-agent-feedback --skip-install --yes
   ```

2. Delete the boilerplate SVGs.
3. Re-apply the overlay files and the placeholder edits from the current `base/`.
4. Check every pin against the registry (`npm view <pkg> time --json` and its peers; the latest
   stable at least 14 days old). The foundation pins are `@hey-api/openapi-ts`, `next-safe-action`,
   `@next-safe-action/adapter-react-hook-form`, `react-hook-form`, `@hookform/resolvers`,
   `eslint-plugin-boundaries`, `next-themes`, `sass-embedded` (React's pin), `date-fns` and
   `@date-fns/tz`.
   `@hey-api/openapi-ts` is 0.x and a minor can change its output, so it moves only with a
   regenerated `generated/` that is read in the diff. ESLint stays at 9 while a plugin peers it.
5. Run `bun install` and commit `bun.lock`.
6. The kit is a port of `frontend/react/base/src/shared/components`: carry a change to a React
   primitive over by hand, keeping `@layer kit` and `'use client'`.
7. Regenerate `src/services/generated/` with the template's `contract` command (Hey API) from a
   server template's `openapi.json`, and commit it.
8. Run `tests/unit/eslint-boundaries.test.ts`. It lints one violation and one allowed case per rule
   through the real `eslint.config.mjs`, so a new config block that overlaps a rule fails it.
9. Run `next dev` once so Next refreshes its block in `AGENTS.md`.
10. Run the production e2e for the Next cases:
    `bun tools/test-generated.ts --case frontend/next/default --e2e`, then `stack-postgres` with
    `--with-services --with-app`, `python` and `auth-off`. A Next build must pass with no API
    running (the request-time hole of ADR 0005, F8).
11. Bump the template `version` in `template.yaml` and `index.yaml`, and add a CHANGELOG
    entry.

## Refreshing `frontend/react/base`

When a dependency moves or the base is regenerated:

1. Verify every version on the registry; never write one from memory. The set is listed in
   [ADR 0007 › Versions](docs/adr/0007-react-redux-rtk-scss.md).
2. Keep the exceptions to "latest" unless the reason is gone:
   - ESLint 9 and TypeScript 5.9: `eslint-plugin-jsx-a11y` peers ESLint up to 9, and
     typescript-eslint requires TypeScript below 6.1.0. This matches `next`.
   - React 19.3.0: the version `next` pins, so one React runs across the frontends.
   - `react-router` is pinned exactly (8.5.1), as is every runtime dependency.
   - `@hey-api/openapi-ts` is pinned exactly (it is 0.x; a minor can change the generated output),
     with the plugins typescript, client-fetch (its `runtimeConfigPath` is
     `src/core/config/api-client.ts`), sdk and zod. No TanStack plugin.
3. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles` checks it with
   `--frozen-lockfile`.
4. No scaffolder. A new component is a folder in `src/shared/components/` on a `radix-ui` primitive
   plus a sibling stylesheet with the component's stem (imported last in the component); a new
   screen is a page in `pages/<name>/` with its own sibling sheet. `src/styles/themes/brand.css` holds the generator's token placeholders and is
   never edited (it is Prettier-ignored because Prettier cannot parse the placeholders).
5. Run the `contract` command when the server's contract moved, and commit
   `src/services/generated/`.
6. Run `tests/unit/eslint-boundaries.test.ts`. It lints one violation and one allowed case per
   boundaries rule and per restriction through the real `eslint.config.mjs`, so a new block that
   overlaps a rule fails it (ESLint flat config replaces a rule's options for a file with those of
   the last block that matches it, and does not merge them). `tests/unit/density.test.ts` compiles
   the SCSS tree and asserts the control heights (36 px, 32 px compact, 44 px on a coarse pointer);
   `tests/unit/styles-tree.test.ts` refuses a stylesheet without its sibling owner, a sibling
   import that is not the owner's last import, and any `style` attribute.
7. Bump `version` in `template.yaml` and `index.yaml`, add a `CHANGELOG.md` entry, and run
   `bun tools/validate.ts --readme`.
8. Re-run the react cases with the container smoke:
   `bun tools/test-generated.ts --case frontend/react/default --e2e --with-app`, then `split` and
   `bun`, `alone` (no `--with-app`), and
   `--case server/python-fastapi/stack-react-postgres --with-services --with-app`.

## Refreshing `frontend/angular/base`

When Angular is bumped or the base is regenerated:

1. Scaffold a clean app with the new version, only to compare against the base:

   ```sh
   bun x @angular/cli@<version> new app --style=scss --ssr=false --skip-git --skip-install \
     --package-manager=bun --defaults
   ```

   `--skip-install` is required: `--package-manager=bun` fails its own install on Windows. Run
   `bun install` afterwards. The CLI writes neither `strict` nor `strictTemplates`, and its
   `main.ts` fails the strict lint until `err` is `unknown`; keep the base's settings. Take no
   welcome page, `app.scss`, `.gitignore` or `.vscode/`, and keep `.editorconfig` in LF.
2. Verify every version on the registry (`npm view <pkg> time --json` and its peers; the latest
   stable at least 14 days old, an exception recorded in the CHANGELOG). The table of the set is
   [ADR 0006 › Versions](docs/adr/0006-per-framework-frontends-and-angular.md), corrected there to
   what the lock resolved. Re-verify the pins that move together:
   - `@angular/core` and the packages that peer it; `@angular/compiler-cli` is the version the
     registry has for the same release (it may lag the CLI).
   - TypeScript stays inside Angular's peer range (`~6.0.x` for Angular 22), not the latest.
   - ESLint 10 with `angular-eslint`, `typescript-eslint` and `eslint-plugin-boundaries`; keep
     `eslint-import-resolver-typescript`, without which a boundary violation is silently missed.
   - `@hey-api/openapi-ts` is pinned exactly (0.x; a minor can change the generated output, and the
     Angular client is a bundled plugin); `@playwright/test` is pinned exactly.
3. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles` checks it with
   `--frozen-lockfile`.
4. Regenerate `src/app/services/generated/` with the `contract` command (`bun run api:types`) from
   a server template's `openapi.json` and commit it; read the diff. `runtimeConfigPath` takes no
   `.ts` extension and `provideHeyApiClient` is imported from the generated client.
5. Run `tests/unit/eslint-boundaries.spec.ts`. It lints one violation and one allowed case per row
   of ADR 0006 › A2.1 through the real `eslint.config.mjs`, so a new block that overlaps a rule
   fails it. Add a case with any new allowance.
6. Run `bun run check` in `base/`: `typecheck` is `ngc` on the app and spec configs (it catches
   template errors under `strictTemplates`; `tsc -b` does not), then lint, Prettier and `ng test`.
7. Bump `version` in `template.yaml` and `index.yaml`, add a `CHANGELOG.md` entry, and run
   `bun tools/validate.ts --readme`.
8. Re-run the cases, the container smoke included:
   `bun tools/test-generated.ts --case frontend/angular/default --e2e --with-app`, then `split`,
   `python`, `auth-off`, `i18n-off`, `pwa-off`, `flags-off` and `brand`, `alone` (no
   `--with-app`), and `postgres` with `--with-services --with-app`.

## Refreshing `frontend/vue/base`

When a dependency moves or the base is regenerated:

1. Verify every version on the registry (`npm view <pkg> time --json` and its peers; the latest
   stable at least 14 days old, an exception recorded in the CHANGELOG). The set is listed in
   [ADR 0008 › Versions](docs/adr/0008-vue-pinia.md), corrected there to what the lock resolved.
   Re-verify the pins that move together:
   - `vue`, `vue-router`, `pinia` and `@pinia/testing`, `vue-tsc`, `@vitejs/plugin-vue`.
   - ESLint 10 with `eslint-plugin-vue`, `vue-eslint-parser`, `eslint-plugin-vuejs-accessibility`,
     `typescript-eslint` and `eslint-plugin-boundaries`; every plugin must peer ESLint 10. Keep
     `eslint-import-resolver-typescript`, without which a boundary violation is silently missed.
   - TypeScript 5.9: typescript-eslint requires TypeScript below 6.1.0 (as `next` and `react`).
   - `vite-plugin-pwa` peers Vite; `@hey-api/openapi-ts` is pinned exactly (0.x; a minor can change
     the generated output), with the plugins typescript, client-fetch (its `runtimeConfigPath` is
     `src/core/config/api-client.ts`), sdk and zod; the tools
     (`@playwright/test` among them) are caret ranges and the runtime dependencies are pinned
     exactly.
2. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles` checks it with
   `--frozen-lockfile`.
3. No scaffolder. A new component is a folder in `src/shared/components/` with its `.vue` file on a `reka-ui`
   primitive plus a sibling stylesheet with the component's stem (an empty
   `<style lang="scss" src>` block).
   `src/styles/themes/brand.css` holds the generator's token placeholders and is never edited, so an
   in-place `vite build` fails by design; the generated cases are the build gate.
4. Run the `contract` command when the server's contract moved, and commit
   `src/services/generated/`; read the diff.
5. Run `tests/unit/eslint-boundaries.spec.ts`. It lints one violation and one allowed case per
   boundaries rule and per restriction through the real `eslint.config.mjs`, so a new block that
   overlaps a rule fails it. Also `tests/unit/zod-config.spec.ts` (a module that imports zod at run
   time imports `shared/validators/zod-config` first; zod 4 probes `new Function` under the CSP),
   `density.spec.ts`, `styles-tree.spec.ts`, `theme-color.spec.ts` and `translation-parity.spec.ts`.
6. Run `bun run check` in `base/`: `vue-tsc -b` (it type-checks the templates), then lint, Prettier
   and Vitest.
7. Bump `version` in `template.yaml` and `index.yaml`, add a `CHANGELOG.md` entry, and run
   `bun tools/validate.ts --readme`.
8. Re-run the cases, the container smoke included:
   `bun tools/test-generated.ts --case frontend/vue/default --e2e --with-app`, then `split`,
   `python`, `auth-off`, `i18n-off`, `pwa-off`, `flags-off` and `brand` (the ten cases of
   `frontend/vue/tests/cases.yaml`), `alone` (no `--with-app`), and `postgres` with
   `--with-services --with-app`.

## Refreshing `serverless/cloudflare/base`

When wrangler, the test plugin, Drizzle or another dependency moves:

1. Verify every version on the registry (`npm view <pkg> time --json` and its peers; the latest
   stable at least 14 days old, an exception recorded in the CHANGELOG). The set the template was
   proven with is in [ADR 0014 › Spikes](docs/adr/0014-astro-cloudflare-pages.md). Pins that move
   together:
   - `wrangler` (exact) with `compatibility_date` in `wrangler.jsonc`: move the date only to one
     the new workerd supports. The jobs trigger lives in that one file and no second Worker
     exists (`tests/unit/jobs-config.test.ts`).
   - `@cloudflare/vitest-plugin` (exact; it peers `vitest` `^4.1.0 || ^5.0.0`) with `vitest`
     (exact). The plugin replaced `@cloudflare/vitest-pool-workers`: the old API
     (`defineWorkersConfig`, `SELF`) does not come back.
   - `drizzle-orm` and `drizzle-kit` (exact, together): after a bump, run `db:generate` in the kept
     project and read the diff: it must propose nothing against the committed `migrations/meta/`
     snapshot.
   - `zod` 4 with `@asteasolutions/zod-to-openapi` (exact); ESLint 10 with `typescript-eslint` and
     `eslint-plugin-import-x`; keep `eslint-import-resolver-typescript`, without which a boundary
     violation is silently missed.
   - **TypeScript is pinned to `~6.0.3`** (as is `frontend/astro`): `typescript-eslint` peers below
     6.1, and `astro check` refuses TypeScript 7. Move both templates together and only when both
     tools accept the new one.
2. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles` checks it with
   `--frozen-lockfile`.
3. Regenerate `worker-configuration.d.ts`: generate `serverless/cloudflare/default` with `--keep`,
   run `bun run types` there and copy the file back to `base/`. A wrangler or `wrangler.jsonc` change
   makes it stale, and `typecheck` (`wrangler types --check --strict-vars=false`) fails until it is. `types-vars.txt`
   stays empty: it keeps a developer's local env file out of the generated `Env`.
4. Regenerate the contract: run `bun run openapi` in the kept project and copy `openapi.json` back,
   restoring `__PROJECT_NAME__` in `info.title`; `tests/unit/openapi.test.ts` fails on a stale
   file. A contract change also moves `frontend/astro`'s committed `src/services/generated/`:
   regenerate it (see its refresh section).
5. Run `bun run check` in the kept project (the gates run in a generated project, never in
   `base/`: it carries placeholders and `@frontend` markers).
6. Cases, one at a time: `bun tools/test-generated.ts --case serverless/cloudflare/default`, then
   `jobs`. Then the stack's frontend case (`frontend/astro/default --e2e`), which starts this
   package's `e2e:db` and `start`.
7. **Windows process teardown.** After each e2e or `start` run check that nothing is left:
   `Get-Process wrangler, workerd -ErrorAction SilentlyContinue` is empty and nothing listens on
   8788 or 8797 (`start.test.ts` uses 8797). Ending the `bun run` shell with `taskkill /T` leaves
   wrangler running and workerd respawns on its port, so a stale server could answer the next run;
   `scripts/lib/wrangler.mjs` ends the whole tree and its tests must keep proving it.
8. Bump `version` in `template.yaml` and `index.yaml`, add a `CHANGELOG.md` entry, and run
   `bun tools/validate.ts --readme`.

## Refreshing `frontend/astro/base`

When Astro or a dependency moves:

1. Verify every version on the registry (the rules of the other refresh sections). Pins that move
   together:
   - `astro` (exact), `@astrojs/check` and, for the `islands` flag, `@astrojs/react`, `react` and
     `react-dom` (exact). Read Astro's upgrade guide for `security.csp`
     (`serverless/cloudflare`'s `assemble` reads the `<meta>` it writes: a change in its directives
     or hashing is a change to that package too), `build.format`, the dev server's host and
     `vite.server.proxy`.
   - **TypeScript is pinned to `~6.0.3`**: `astro check` refuses 7 and `typescript-eslint` peers
     below 6.1. ESLint 10 with `eslint-plugin-astro`, `typescript-eslint` and `eslint-plugin-import-x`
     (keep the TypeScript import resolver).
   - `@hey-api/openapi-ts` (exact; 0.x: a minor can change the generated output), `vitest`,
     `@playwright/test` and `sass-embedded` (carets).
2. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles`.
3. Regenerate `src/services/generated/`: generate `frontend/astro/default` with `--keep`, run
   `bun run api:types` in the frontend there and copy the directory back; read the diff.
4. Run `tests/unit/eslint-boundaries.test.ts` (one violation and one allowed case per rule through
   the real config; a new block that overlaps a rule fails it, as flat config replaces a rule's
   options per block), `build.test.ts` (a real `astro build`: the policy meta, no inline script) and
   `kit.test.ts`.
5. Run `bun run check` in the kept project: `typecheck` is `astro check` alone, then lint, Prettier
   and Vitest. In `base/` it does not pass in place (markers and placeholders).
6. Bump `version` in `template.yaml` and `index.yaml`, add a `CHANGELOG.md` entry, and run
   `bun tools/validate.ts --readme`.
7. Cases, one at a time, with the browser installed once (`--install-browsers`):
   `bun tools/test-generated.ts --case frontend/astro/default --e2e`, then `alone`, `islands`,
   `jobs`, `two`, `one-at-site` and `brand` (the seven cases of `frontend/astro/tests/cases.yaml`).
   `alone` serves the build with `astro preview` on its own port (4321); the others run
   `serverless/cloudflare`'s chain on 8788: run the Windows teardown check of that package's refresh
   section after each.

## Refreshing `sdk/browser/base`

When a dependency moves or the base is regenerated. The package has no runtime dependency, so
everything below is a dev dependency, every one pinned exactly.

1. Verify every version on the registry (`npm view <pkg> time --json` and its peers; the latest
   stable at least 14 days old, an exception recorded in the CHANGELOG). Pins that move together:
   - **TypeScript is pinned to `6.0.3`.** One version serves three tools: `tsdown` (its
     declarations, through `rolldown-plugin-dts`), `@hey-api/openapi-ts` and
     `@microsoft/api-extractor` (which depends on exactly the version it bundles and prints it on
     every run). `typescript-eslint` peers below 6.1. Move it only to a version all of them accept,
     and check `npm ls typescript` shows one copy: the spike crashed the contract tool on 7.0.2.
   - `@hey-api/openapi-ts` (exact; 0.x: a minor can change the generated output), with the
     `@hey-api/typescript` plugin alone and `parser.filters.operations.include` of `/api/sdk/`.
   - `tsdown` with the three configs that write one `dist/` (`build` empties it first, because
     tsdown's own `clean` would erase the sibling outputs).
   - `ajv` 8 beside ESLint's own ajv 6: api-extractor needs it at the top of `node_modules`.
   - `@playwright/test` (exact), and the engines it installs with `--install-browsers`.
2. Run `bun install` and commit `bun.lock`; `bun tools/validate.ts --lockfiles` checks it with
   `--frozen-lockfile`.
3. Regenerate `src/contract/` in a kept project beside a server with the SDK namespace (generate
   `server/bun-express/sdk` with `--keep`, then `bun run api:types` in the SDK) and copy it back;
   read the diff. The base was written against the real document, so a move in the server's
   `/api/sdk/` operations moves this directory.
4. Run `bun run check` in the kept project: it runs typecheck, lint, format, the unit tests, the
   build, the size budget (a raw-byte budget with about ten percent headroom: raise it on purpose,
   never to pass), the API report, `pack:lint` and `consumers`. In `base/` it does not pass in
   place (placeholders). A change of the public surface on purpose: `bun run api:update`, and read
   the report diff.
5. Run `bun run test:e2e` there, in all three engines. A browser or Playwright bump can change what
   an engine reports; the specs assert per engine what the engine does (ADR 0020 F4), so a failing
   row is a finding to read, not a number to loosen.
6. Bump `version` in `template.yaml` and `index.yaml` (and `package.json`), add a `CHANGELOG.md`
   entry and run `bun tools/validate.ts --readme`. A new major of the package moves the CDN folder
   (`v<major>/`): ADR 0020 N4 says what that costs a project.
7. Cases, one at a time, with the browsers installed once (`--install-browsers`):
   `bun tools/test-generated.ts --case sdk/browser/default --e2e`, then each API template's `sdk`
   case (`server/bun-express/sdk`, `server/python-fastapi/sdk`, `serverless/cloudflare/sdk`). The
   e2e starts the API; check that nothing is left listening on 4000, 5190 and 5191 afterwards.

## Isolated e2e suites

Every template's Playwright config honours `E2E_API_PORT` (ADR 0023): set, the suite starts its
API on that port with its own database or state; unset, nothing changes. `E2E_BASE_URL` ignores it.
For each package with a `testE2e` command, `.fullstack/catalog.yaml` records `e2eIsolated: true` and
`e2eDependsOn`, the package directories the suite builds or starts besides itself: the plan's API
package, plus every frontend for an sdk beside a `serverless` API; `[]` when the plan has no API.
Both are optional (`schemaVersion` stays 1). The harness reads the file line by line, so they are
written at 4 spaces of indent, `[]` inline when empty. A project may edit its list by hand; a rerun
that regenerates the package rewrites it.

## The e2e database

A frontend's e2e suite never uses the development database. With a database provider (the
frontend's `server:database` selection), the Playwright config starts the server fresh
(`reuseExistingServer: false`) with the provider's `e2e` URL (`app_e2e`, in the provider's `env`
contract) and `RATE_LIMIT_SCALE=100`. The API's web server command is `<e2eDb> && <start>` (the
`__SERVER_E2E_DB_COMMAND__` and `__SERVER_START_COMMAND__` placeholders), because Playwright starts
web servers before any `globalSetup`. `E2E_DATABASE_URL` overrides the URL; a blank value counts as
unset, and the config refuses at load any URL whose database name does not end in `_e2e`.
Generation fails closed when a planned server lacks `commands.start`, or when `server:database` is
on without `commands.e2eDb` or a provider `e2e` URL; there is no silent fallback.

- `e2eDb` is an overlay `commands` entry, so it exists only with a database provider. It creates the
  database named by the `e2e` URL if it is missing, migrates it, and truncates every table except
  the migrations table. It refuses a database whose name does not end in `_e2e`, refuses a URL with
  a `dbname` query and checks `current_database()` before migrating.
- The database is created on demand rather than in `db/init.sql`, which runs only on a fresh
  volume and so would miss existing ones.
- `RATE_LIMIT_SCALE` (1 to 1000) multiplies every limit in `RATE_LIMITS`; production keeps 1; the
  e2e suite uses 100. There is no bypass switch.
- Container-mode e2e (`E2E_BASE_URL`, the case runner's Compose stack) starts nothing and runs at
  rate-limit scale 1. Against a long-lived stack it can run about once per 15 minutes and leaves
  its users in that stack's `app` database; the case runner does `up`, then `down -v`.
- To prove it, start the provider (`docker compose up -d --wait database`) and run a stack case with
  `--with-services`. The cases publish host port 5432, so run them one at a time and check that
  nothing else holds it. The name guard is the last line of defence, not the first: never point
  `e2eDb` at a database that is not yours.

## Lockfile policy

Every `base/` commits its lockfile, checked in CI by `validate --lockfiles`: a frozen
`bun install` for an `npm` template, `uv lock --check` for a `pyproject` one. `install` is plain
(`bun install`, `uv sync`), so a flag that drops packages prunes the lock in the generated
project.

The template supports uv 0.12 and 0.13. A lock written by 0.12.23 passes `uv lock --check` and
`uv sync --locked` under 0.13.1 (ADR 0002 M4-1), so the window is wider than one minor:

- CI installs uv 0.13.1 exactly (`astral-sh/setup-uv`, pinned by commit), so a run is
  reproducible;
- `pyproject.toml` declares `required-version = ">=0.12.23,<0.14"` (and the same range for
  `uv_build`), so a project generated from the template refuses a uv outside it;
- `template.yaml` declares `{ name: uv, min: '0.12.23', max: '0.14' }`; `max` is exclusive and
  the generator refuses a uv at or above it before it stages anything;
- the generated Dockerfile copies uv from `ghcr.io/astral-sh/uv:0.13`.

Moving the window to include uv 0.14 is a template minor: prove `uv lock --check` and
`uv sync --locked` under the new uv against the committed lock, change those places, and commit. To refresh a lock, run `uv lock` in `base/` (add
`--upgrade` to move versions) and commit it with `pyproject.toml`. A dependency bot to refresh
the lockfiles is still to be configured.

## Commits and versioning

- Conventional Commits: `type(scope): summary`, imperative, one intent per commit.
- Catalog releases are tags `vMAJOR.MINOR.PATCH`: the major bumps when a manifest
  `schemaVersion` changes, the minor when a template, provider or capability is added or a template gains a feature
  (a template's own minor),
  the patch for fixes. `v0.x` tags are milestones before `v1.0.0`
  ([ADR 0001, D10](docs/adr/0001-catalog-architecture.md)).
- Each template has its own `version` and `CHANGELOG.md`; its major bumps when the
  generated layout changes in a way that would move files in an existing project. The frontend
  foundation ([ADR 0005](docs/adr/0005-frontend-foundation.md)) moves every frontend file, so
  `frontend/next` and `frontend/react` are 2.0.0.
- An optional field in a manifest, answers file, provenance or case schema keeps
  `schemaVersion: 1`: a file written before the field still validates. Only a change that makes an
  existing file invalid bumps it. v1.4.0 added optional fields (`answers.brand`, `onlyWhen`, the case
  fields for a server's flags, the `e2eDb` command, the provider's `e2e` URL); v1.4.1 adds the case
  field `brand`; v1.5.0 and v1.5.1 add none; v1.11.0 widens `onlyWhen` (a bare `server` key, an
  object form) without a bump; v1.18.0 adds the manifest key `cdn`, the case field `sdk`, the
  `onlyWhen` key `sdk` of a server or serverless manifest and the kind `sdk`, all optional;
  v1.19.0 widens `onlyWhen` with `type:<t>` and `sidenav` without a bump; v1.21.0 adds the
  provenance keys `e2eIsolated` and `e2eDependsOn`, both optional.
- This release is `v1.23.0`, a minor: Bun 1.5 is the floor of every Bun template. Eight template
  majors (`frontend/react` 10.0.0, `frontend/next` 8.0.0, `frontend/vue` 8.0.0, `frontend/angular`
  8.0.0, `frontend/astro` 4.0.0, `sdk/browser` 3.0.0, `serverless/cloudflare` 5.0.0,
  `server/bun-express` 6.0.0); `server/python-fastapi` unchanged; `schemaVersion` 1; a tool change
  (the generator needs Bun 1.5).
  Before it, `v1.22.0`, a minor, was a complete default set of design tokens
  ([ADR 0024](docs/adr/0024-design-token-defaults.md)). Five template minors (`frontend/react`
  9.2.0, `frontend/next` 7.2.0, `frontend/vue` 7.2.0, `frontend/angular` 7.2.0, `frontend/astro`
  3.2.0) and a template patch (`serverless/cloudflare` 4.1.1: no test skipped beside several
  frontends); the servers and the SDK unchanged; `schemaVersion` 1; no tool change.
  Before it, `v1.21.0`, a minor, was e2e suites side by side
  ([ADR 0023](docs/adr/0023-e2e-suites-side-by-side.md)). Seven template minors (`frontend/react`
  9.1.0, `frontend/next` 7.1.0, `frontend/vue` 7.1.0, `frontend/angular` 7.1.0, `frontend/astro`
  3.1.0, `sdk/browser` 2.1.0, `serverless/cloudflare` 4.1.0); both servers unchanged;
  `schemaVersion` 1; a tool change (the provenance keys, the case runner's `E2E_API_PORT`).
  Before it, `v1.20.0`, a minor, made Node 26 the floor of every Node template (eight template
  majors). Before it, `v1.19.0`, a minor, was the shell by frontend type
  ([ADR 0022](docs/adr/0022-shell-by-type.md)). Each frontend template ships a frame per type (a
  header, a side nav for `app` and `admin`, the user menu with `server:auth`, the menu in a sheet on a
  phone), the auth group in one folder, and login, signup and logout as the one term set:
  `frontend/react` 8.0.0, `frontend/next` 6.0.0, `frontend/vue` 6.0.0, `frontend/angular` 6.0.0,
  `frontend/astro` 2.0.0; `schemaVersion` 1; a tool change (the reserved `type:<t>` and `sidenav`
  selections, accepted by markers and `onlyWhen`).
  Before it, `v1.18.0`, a minor: the template kind `sdk` with `sdk/browser` 1.0.0, an
  embeddable browser SDK, and the SDK namespace in `server/bun-express` 4.1.0,
  `server/python-fastapi` 3.1.0 and `serverless/cloudflare` 3.1.0, each behind the `sdk`
  selection, so a project without an SDK generates the tree it had
  ([ADR 0020](docs/adr/0020-sdk-kind.md), [ADR 0021](docs/adr/0021-sdk-units.md));
  `schemaVersion` 1 (the optional fields named above); a
  tool change (`generate --sdk`, the reserved `sdk` selection, the `__SDK_*__` placeholders, the
  `cdn` key, `onlyWhen` for `sdk`, and an sdk case installing Chromium, Firefox and WebKit).
  Before it, `v1.17.0`, a minor with seven template majors: the architecture unit and the
  sample are named `entity`, and a library facade lives in `services/`
  ([ADR 0018](docs/adr/0018-entity-term-and-service-facades.md)): `server/bun-express` 4.0.0,
  `server/python-fastapi` 3.0.0, `serverless/cloudflare` 3.0.0, `frontend/react` 7.0.0,
  `frontend/next` 5.0.0, `frontend/vue` 5.0.0, `frontend/angular` 5.0.0, and `frontend/astro`
  1.1.1; no step in a template edits the package's `AGENTS.md`
  ([ADR 0019](docs/adr/0019-package-docs.md)); `schemaVersion` 1; a tool change (the checked
  server heading is `Adding an entity`).
  Before it, `v1.16.1`, a patch: `serverless/cloudflare` 2.1.1 (two tests fixed beside a
  single-page frontend) and its case `two-templates`; a tool change (a serverless case may list a
  stack's frontends).
  Before it, `v1.16.0`, a minor: a stack's `stack.yaml` may list further frontend templates
  under `frontends:`, and `astro-cloudflare` takes `frontend/angular` as one of several frontends
  ([ADR 0017](docs/adr/0017-another-frontend-template-beside-a-worker.md)): `serverless/cloudflare`
  2.1.0 (a single-page fallback), `frontend/angular` 4.2.0 (beside a serverless API);
  `schemaVersion` 1 (the optional fields `frontends` in a stack and `static.fallback` in a
  template); a tool change (the `server:serverless` selection).
  Before it, `v1.15.0`, a minor: several frontends in one plan, each in its own directory
  ([ADR 0015](docs/adr/0015-several-frontends-by-directory.md)), and one Worker with static assets
  in place of Pages Functions ([ADR 0016](docs/adr/0016-one-worker-with-static-assets.md)):
  `serverless/cloudflare` 2.0.0, `frontend/astro` 1.1.0, and the admin namespace in
  `server/bun-express` 3.2.0 and `server/python-fastapi` 2.2.0; `schemaVersion` 1 (the optional
  case fields `frontends` and `packages`); a tool change (`--frontend`, a unique `__PORT__` per
  package, the `__FRONTENDS__` and `__FRONTEND_HOSTS__` placeholders, the `frontends` selection).
  Before it, `v1.14.0`, a minor: the template kind `serverless` with `serverless/cloudflare` 1.0.0,
  `frontend/astro` 1.0.0 (`docker: false`) and the stack `astro-cloudflare`
  ([ADR 0014](docs/adr/0014-astro-cloudflare-pages.md)). Earlier, `v1.12.0`, a minor with six template majors: `frontend/next` 4.0.0 (the SPA layer
  names and co-located SCSS; [ADR 0012](docs/adr/0012-next-spa-tree-colocated-scss.md)), and with
  it `frontend/react` 6.0.0, `frontend/vue` 4.0.0 and `frontend/angular` 4.0.0 on one set of folder
  rules, `server/bun-express` 3.0.0 and `server/python-fastapi` 2.0.0 with the signup endpoint
  `POST /api/auth/signup` ([ADR 0013](docs/adr/0013-owner-folder-rules-and-signup.md));
  `schemaVersion` 1; a one-line tools change (the generated client's directory). The previous release, `v1.11.0`, a minor, was `frontend/next` 3.1.0,
  `frontend/react` 5.1.0, `frontend/vue` 3.1.0 and `frontend/angular` 3.1.0, four template minors
  (each generates without a server; [ADR 0011](docs/adr/0011-frontend-without-a-server.md)); both
  servers unchanged; `schemaVersion` 1; a tool change (the generator, `onlyWhen` widened). Before it,
  `v1.10.0`, a minor, was `frontend/next` 3.0.0, `frontend/react` 5.0.0, `frontend/vue` 3.0.0 and
  `frontend/angular` 3.0.0, four template majors (the template's header, navigation, footer and
  health example screen leave; the main layout is a skip link and one `main`;
  [ADR 0010](docs/adr/0010-no-chrome-no-example-screen.md)); both servers unchanged; no tool
  change. Before it, `v1.9.0`, a minor, was
  `frontend/react` 4.0.0, `frontend/vue` 2.0.0 and `frontend/angular` 2.0.0, three template majors
  (the trees move to `pages/` and `components/` with co-located SCSS on a layered global tree;
  [ADR 0009](docs/adr/0009-pages-components-colocated-styles.md)); it left `frontend/next` 2.1.2
  and both servers unchanged, with `schemaVersion` 1 and no tool change. Before it, `v1.8.0`, a
  minor, was `frontend/vue` 1.0.0 with the stacks `vue-bun-express` and `vue-python-fastapi` (Pinia
  setup stores, Vue Router and Reka UI on the global SCSS tree;
  [ADR 0008](docs/adr/0008-vue-pinia.md)); it left the other templates and `schemaVersion`
  unchanged and had no tool change. Before it, `v1.7.0`, a minor, was `frontend/react` 3.0.0, a
  template's own major (its layout moves every file: Redux Toolkit with RTK Query, Radix
  primitives on the global SCSS tree, features by server module; [ADR 0007](docs/adr/0007-react-redux-rtk-scss.md)). Before it, `v1.6.0`, a
  minor, added `frontend/angular` 1.0.0 with the stacks `angular-bun-express` and
  `angular-python-fastapi` and split the frontend contract into invariants
  ([ADR 0006](docs/adr/0006-per-framework-frontends-and-angular.md)); it carried `frontend/next`
  2.1.2, `frontend/react` 2.1.1, `server/bun-express` 2.4.3 and `server/python-fastapi` 1.2.2
  (both servers cache a frontend's hashed build output immutable whatever its layout) and the
  `.webmanifest` text type (placeholders only), a tool change, not a schema change. Before it,
  `v1.5.1`, a patch (a `.gitignore` fix), had `frontend/next` 2.1.1, and `v1.5.0`, a minor, had
  `frontend/next` 2.1.0 and `frontend/react` 2.1.0 (the screens checks and the signed-in screens
  list). A template's `version` is bumped in `template.yaml`, `index.yaml` and its `CHANGELOG.md`
  together.
