import type { NavEntry } from '@/models/nav/interface'
import { AppMenu } from '@/layout/app-menu/app-menu'
import './app-side-nav.scss'

// The main nav of an app or admin frontend, beside `main`. Hidden on a phone, where the header's
// sheet holds the same menu.
export function AppSideNav({ nav }: { nav: NavEntry[] }) {
  return (
    <nav aria-label="Main" className="side-nav">
      <AppMenu nav={nav} orientation="vertical" />
    </nav>
  )
}
