import type { NavEntry } from '@app/models/nav/interface'

export type { NavEntry }

// The one navigation table: app.config.ts provides it through the NAV_ENTRIES token to the main
// layout, whose menu renders it (the header, the side nav, the phone sheet); screens.spec reads it.
export const NAV: readonly NavEntry[] = [{ path: '/', labelKey: 'nav.home' }]
