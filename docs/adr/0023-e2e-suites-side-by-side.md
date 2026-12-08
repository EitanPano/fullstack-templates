# ADR 0023: E2E suites side by side, each on its own API

Status: accepted (the owner, 2026-12-08: "DO EVERYTHING that reduces long wait times. also
parallel e2e"). The rows marked ▲ are the session's, made from that ruling. Built by harness plan
038 on `feat/parallel-e2e`. Catalog release `v1.21.0`: minors of `frontend/react`,
`frontend/next`, `frontend/vue`, `frontend/angular`, `frontend/astro`, `sdk/browser` and
`serverless/cloudflare`; a minor of the tools. Amends
[ADR 0016](0016-one-worker-with-static-assets.md) (the Worker's e2e state folder) and
[ADR 0020](0020-sdk-kind.md) (the SDK suite's API).

## Context

- A project with several packages runs their browser suites one after another: each suite
  starts its own copy of the API on the template's port, on the one e2e database, and beside
  the Worker on the one `.e2e-state` and `dist` folder.
- The harness's `verify` measured that wait in a four-package project: the suites are the
  longest steps of a task's gate, and they never overlap.
- Nothing but those fixed resources ties the suites together. A frontend's own port, its build
  folder and its `test-results/` are already its own.

## Decisions

| | Decision |
| --- | --- |
| P1 | One variable isolates a suite: `E2E_API_PORT`. Set to a port, the suite starts its API there and gives it its own database and state. Unset or blank, a suite does what it did before, byte for byte in its commands. ▲ |
| P2 | Every address that names the API follows the variable: the health check, a proxy target, `API_URL`, a `<dir>.localhost:<port>` origin, the SDK's `API_ORIGIN`. A frontend's own port never moves. ▲ |
| P3 | Postgres: the suite's database is the default e2e database with the port in its name, `<name>_<port>_e2e` (`app_e2e` → `app_4010_e2e`), so the `_e2e` guard holds and the server's e2e command creates it. An explicit `E2E_DATABASE_URL` still wins and is used as given. ▲ |
| P4 | The Worker: the suite's state and assembled site live under the folder git, ESLint and Prettier already leave alone: `.e2e-state/p<port>/state` and `.e2e-state/p<port>/dist`, passed as `--persist-to` and `--out`. `e2e:db` takes `--persist-to <dir>` and rebuilds that folder alone; without it, it rebuilds `.e2e-state` as before, except that the `p<port>/` folders stay: a suite beside it may be using one. ▲ |
| P5 | The SDK suite beside the Worker prepares its own state when isolated (`e2e:db --persist-to`), because nothing else has. Unset, its command does not change. ▲ |
| P6 | `E2E_BASE_URL` (a stack somebody else started) ignores `E2E_API_PORT`: nothing is started. ▲ |
| P7 | The provenance file says so, per package with a `testE2e` command: `e2eIsolated: true`, and `e2eDependsOn`, the packages the suite builds or starts: the API package; beside the Worker the SDK also names every frontend, because its Worker serves them all. A project that changes what a suite builds edits its line; a rerun that adds a package leaves the earlier lines alone, except that an SDK beside the Worker gains the frontend it adds. This reverses harness plan 036's "the generator never emits it": at generation the project is the template, so the list is known, not guessed. ▲ |
| P8 | The case runner gives every e2e suite of a case that runs more than one its own `E2E_API_PORT`, so both paths run in CI: a case with one suite runs it unset, a case with several runs each isolated, as `verify` does. Running them at the same time is the harness's `verify`, proved there. ▲ |

## Consequences

- An isolated Postgres suite leaves a small database per port behind; they are reused run after
  run and dropped with the Compose volume.
- A project generated before this release has neither key; `verify` keeps running its suites
  in turn. To adopt, take the template's e2e files and add the two lines by hand.
- No server template changes: `bun-express` and `python-fastapi` already read `PORT` and
  `E2E_DATABASE_URL`.
