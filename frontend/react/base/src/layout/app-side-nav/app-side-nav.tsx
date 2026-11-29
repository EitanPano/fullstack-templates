import { AppMenu } from '@/layout/app-menu/app-menu'
import type { NavEntry } from '@/models/nav/interface'
import './app-side-nav.scss'

// The column beside `main` for the app and admin types: the Main navigation landmark. Below the
// tablet breakpoint it is hidden and the header's button opens the same menu in a sheet.
export function AppSideNav({ nav }: { nav: readonly NavEntry[] }) {
  return (
    <nav aria-label="Main" className="side-nav">
      <AppMenu nav={nav} vertical />
    </nav>
  )
}
