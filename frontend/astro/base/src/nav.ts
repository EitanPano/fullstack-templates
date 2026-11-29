// nav.ts belongs: the one table of top-level routes. The header's menu (app-menu, through the base
// layout) and the e2e screen list read it. A page adds an entry here and a file in src/pages/.
// It does not belong: the menu's markup (components/app-menu) or a route that is not a page.
import type { NavEntry } from './models/nav/type'

export const NAV: readonly NavEntry[] = [{ path: '/', label: 'Home' }]
