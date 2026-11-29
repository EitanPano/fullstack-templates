# ADR 0022: The shell by frontend type, auth in one folder, one term set

Status: accepted (the owner, 2026-11-29: "complete the whole plan", after the draft was put to
him at gate G2 of harness plan 035). The rulings in Context
are his (2026-11-29). The rows marked ▲ are the session's, made from those rulings.
Built by harness plan 035 on `feat/shell-by-type`. Catalog release `v1.19.0`: majors of
`frontend/react`, `frontend/next`, `frontend/vue`, `frontend/angular` and `frontend/astro`; a
minor of the tools. Supersedes [ADR 0010](0010-no-chrome-no-example-screen.md) D1 (no header, no
navigation) and D2 (components the product places). Amends
[ADR 0015](0015-several-frontends-by-directory.md) F3 ("no tool changes behaviour by type") and
[ADR 0006](0006-per-framework-frontends-and-angular.md)'s invariants 4, 6, 7 and 8 as ADR 0010
left them.

## Context

- ADR 0010 removed the header after a project shipped the template's "same ugly static style".
  Since then each project builds its chrome from nothing, and the four templates disagree on
  what they ship for it: Next and React an account menu and a theme menu, Vue and Angular a
  theme toggle, a language toggle and an account menu, each placed by no template file.
- The auth frame, loading and error sit in `layout/`, the screens in `pages/auth/` (Next:
  `app/(auth)/`), and the card they share in `shared/components/`.
- React and Next say sign in, sign up and sign out (`/sign-in`, `/sign-up`); Vue and Angular say
  login and signup (`/auth/login`, `/auth/signup`); all four say `sign-out`; the server's call
  is `logout`.
- The owner's rulings of 2026-11-29: the auth group in `pages/auth/` with bare `login/` and
  `signup/`; login, signup and logout the only words; one frame per type; one user-menu
  dropdown signed out and in; a settings item only when a settings route is passed; the main
  loading and error inside `app-main-layout/`; the name `layout/` stays; `app-menu` and
  `app-user-menu` as he defined them; plan 035's questions 1 to 7 answered as recommended.

## Decisions

### S1. The auth group

- The SPAs' `pages/auth/` holds the group whole: `auth-layout/`, `auth-loading`, `auth-error`,
  `auth-card/`, `login/`, `signup/` (`verify-otp/` where it exists) and `auth.routes`, which
  returns the group. `app/routes` imports `auth.routes` alone. `onlyWhen: server:auth` names the
  folder.
- Next: `app/(auth)/` holds the frame, loading, error, `_components/auth-card/`, `login/` and
  `signup/`. The main group `app/(site)/` becomes `app/(main)/`, so "site" names only the type.

### S2. One term set

- Login, Signup, Logout in titles, buttons, menu items, names, keys, constants and comments.
- ▲ React and Next serve `/login` and `/signup` (Next's `(auth)` adds no segment); Vue and
  Angular keep `/auth/login` and `/auth/signup`. The server's `logout` call is unchanged.

### S3. The frame per type

| Directory | Frame |
| --- | --- |
| `site`, `platform`, any other name (`frontend`, the stacks' default) | header: brand, `app-menu`, controls |
| `app`, `app-<tool>`, `admin` | side nav with `app-menu`; header: brand, controls |

- The frame renders, in order: the skip link, the header (and side nav), the one
  `<main id="main" tabindex="-1">`, the toast host. `main` keeps no width and no padding
  (ADR 0010 D1's ▲ row stands). No footer: a product adds `layout/app-footer/` by need.
- **The brand** is the display name as the home link, styled by theme tokens only, with no
  decoration. The first frontend task's `shell` line restyles or replaces it.
- `app-menu` reads the nav table (`app/nav.ts`) through a prop.
- On a phone the header nav and the side nav open in a sheet from a header button, and close on
  navigation.
- **The type picks the frame only.** No guard, route or `noindex` changes by type. `frontend/astro`
  ignores it: the site frame at any directory.

### S4. What `layout/` holds

What stays on screen around `main`, and the connected controls it composes:
`app-main-layout/` (with the main loading and error), `app-header/`, `app-side-nav/`,
`app-menu/`, `app-user-menu/`, `app-theme-menu/`, `app-language-menu/` (with i18n: Vue,
Angular), `app-toast-host/`. `shared/components/` stays presentational. ▲ Vue and Angular gain
`sheet` and `dropdown-menu` there, on Reka UI and the CDK; React and Next have both.

### S5. Controls

- **The user menu follows `server:auth` alone, on every type.** One dropdown: signed out Login,
  Signup, Theme, Language; signed in the account's email as its label, then Settings (when a
  settings route is passed), Theme, Language, Logout. A site without sign-in is generated with
  auth off.
- **Without `server:auth`** the header holds the theme and language controls inline.
- `app-theme-menu` and `app-language-menu` each render standalone and as menu items, from one
  file. Language exists where the template has i18n.
- **`pwa`** (Vue, Angular): the install button sits in the header before the theme control or
  the user menu; Angular's main layout renders the install hint above `main`.
- ▲ The profile page keeps its Logout button (ADR 0010 D4), renamed.

### S6. The generator

- `selectionsFor` gives a frontend `type:<t>` for its directory's type (`app-<tool>` is `app`)
  and `sidenav` for `app` and `admin`. A directory outside the four gets neither: the default
  frame is the header.
- ▲ No all-of `onlyWhen` and no nested markers: each file and block keys on one name.
- The four types stay a convention for everything else (ADR 0015 F3 otherwise stands).

### S7. Tests

- `shell.spec` asserts the regions per type, the skip link, the one `main` and the phone sheet,
  by landmark and nav-table entry, never by the brand's words or styles (ADR 0010 R20).
  `auth.spec` runs on the login and signup routes.
- Each new component has a unit test; the user menu's covers both states and the Settings rule.
- ▲ The cases give each framework at least one type and each type at least one framework, not
  the product of the two.

## Alternatives considered

- **Keep ADR 0010's skeleton.** Each project still writes a header from nothing; the controls
  the templates ship stay unplaced and disagree across frameworks.
- **One frame for every type.** A signed-in app and a marketing site need different navigation.
- **A `shell` flag.** The same chrome when on, and a second case per template (ADR 0010 already
  rejected it).
- **The user menu off on a `site`.** It needs an and that markers and `onlyWhen` lack, and leaves
  a site with auth with no way to its login page.
- **Vue and Angular move to `/login`.** Two more route moves for no user-visible gain; their
  `/auth/` prefix already groups the screens.

## Consequences

- A new frontend opens with a working frame; the first frontend task restyles it from the brief,
  which `ui-design › Shell` asks for. The risk ADR 0010 fixed returns if a task skips that step.
- Five template majors. A project generated before `v1.19.0` keeps its tree; moving it is
  ordinary work by plan. There is no migration tool.
- Next reads the session in the main layout: the user menu streams into a static shell (S0).
- The type now changes generated files, so the same template differs by directory.

## Out of scope

A footer. i18n in React and Next. A settings page. Brownfield moves. The servers.

## Spike

- **S0 (passed 2026-11-29).** A generated `next-bun-express` project with a header (brand, nav,
  the account menu in `Suspense` with its skeleton as fallback) in `app/(site)/layout.tsx`:
  `next build` exits 0 under `cacheComponents`, `/` stays a partial prerender, its prerendered
  HTML holds the header, the nav and the skeleton, and no account text. Typecheck, lint and
  format pass; the one failing unit test is ADR 0010's no-banner assertion, which S7 replaces.
