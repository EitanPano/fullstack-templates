import type { ReactNode } from 'react'

import type { NavEntry } from '@/models/nav/interface'
import { AppHeader } from '@/layout/app-header/app-header'
import { AppSideNav } from '@/layout/app-side-nav/app-side-nav' // @sidenav
import './app-main-layout.scss'

// The frame of the main group: the skip link, the header, the side nav (app and admin), then the
// page's one `main`. `main` has no width and no padding; `Page` owns the container, so a
// full-bleed screen skips it. The toast host follows in the root layout. `layout/` never
// imports `app/`, so the group's layout passes the nav table in.
export function AppMainLayout({ nav, children }: { nav: NavEntry[]; children: ReactNode }) {
  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AppHeader nav={nav} />
      <div className="main-layout__body">
        <AppSideNav nav={nav} /> // @sidenav
        <main id="main" tabIndex={-1} className="main">
          {children}
        </main>
      </div>
    </div>
  )
}
