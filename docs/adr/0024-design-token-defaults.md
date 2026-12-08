# ADR 0024: A complete default set of design tokens

Status: accepted (the owner, 2026-12-08: "Both repos in this round", then "do the release
round"). Built by harness plan 039. Catalog release `v1.22.0`: minors of `frontend/react`,
`frontend/next`, `frontend/vue`, `frontend/angular` and `frontend/astro`. Extends [ADR 0004](0004-ui-baseline.md)'s token scales;
no existing token changes.

## Context

- A generated project had brand colours, a spacing scale, a type scale to `--text-3xl`, one
  `--radius`, breakpoints and two shadows. A real project then invented what was missing, in
  prose and as one-off values in component sheets: motion durations and easing, heading sizes above
  3xl, a reading width, section rhythm, a radius scale and a top shadow.
- Each invention is a literal that a later design change has to find by search, and two
  components of one project drift apart.
- The shipped sheets did the same: `120ms ease`, `150ms ease`, `999px` and `calc(var(--radius) - 2px)`
  were repeated in many files.

## Decision

The same names and values in all five templates. The token files hold the defaults, so a design
decision is "keep the default or override this token", never a literal in a component.

| | Decision |
| --- | --- |
| D1 | Type: `--text-4xl` 2.25rem, `--text-5xl` 3rem, `--leading-heading` 1.15, `--tracking-tight` -0.02em, `--weight-bold` 700, `--measure` 65ch. |
| D2 | Radius steps derived from the brand's `--radius`, which stays the generator's: `--radius-sm` (`max(0.125rem, --radius - 0.25rem)`, so brand `sm` never reaches zero), `-md`, `-lg` (+0.25rem), `-pill` (999px). |
| D3 | Elevation: `--shadow-3` beside `--shadow-1` and `-2`, for an overlay or dialog; light and dark values in the theme sheets, the dark one heavier as the others are. |
| D4 | Motion: `--duration-fast` 120ms (hover, press), `-base` 200ms (a state change, an entrance), `-slow` 320ms (a panel, a drawer); `--ease-out` for entering, `--ease-in` for leaving, `--ease-in-out` for moving on screen. |
| D5 | `--section-gap`: the spacing scale's 48 px step, 64 px from `lg`, written through `space()` and `breakpoints.up()`. |
| D6 | The shipped sheets use the tokens where they hard-coded a duration, an easing, `999px`, `calc(var(--radius) - 2px)` (now `--radius-sm`) or the dialog's shadow (now `--shadow-3`). Looping animations (spinner, skeleton) keep their own timing. |

Values are common practice (Material and Radix durations, exponential ease-out curves, the
65 ch measure). Everything is a CSS custom property in `setup/_typography.scss` and the theme
sheets, so a project overrides one in its own sheet. The template's reduced-motion reset already
existed and is unchanged.

## Consequences

- Additive: a MINOR per template, no file moves, no token renamed. A project generated earlier
  adopts by copying the five token files and the sheets it wants.
- Entrances and exits shipped at 100 to 250 ms now land on 120, 200 or 320 ms with the new curves;
  the dialog's shadow is heavier.
- `--radius-*` resolve at `:root`, so an element that re-declares `--radius` locally does not move
  the steps; re-declare the step too.
- Open: whether the sdk and serverless templates, which ship no sheets, need any of it.
