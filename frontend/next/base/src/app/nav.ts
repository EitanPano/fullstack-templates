import type { NavEntry } from '@/models/nav/interface'

// The one table of top-level routes: a feature adds its entry here. The frame's menu reads it (the
// header's nav, or the side nav of an app or admin), and `screens.spec.ts` captures every entry.
export const NAV: NavEntry[] = [{ href: '/', label: 'Home' }]
