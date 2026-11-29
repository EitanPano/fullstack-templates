import { Outlet } from 'react-router'

import { AppHeader } from '@/layout/app-header/app-header'
import { AppSideNav } from '@/layout/app-side-nav/app-side-nav' // @sidenav
import type { NavEntry } from '@/models/nav/interface'
import './app-main-layout.scss'

// The frame every main-group page sits in, in this order: the skip link, the header, the side
// nav (the app and admin types), the one main landmark. The toast host is mounted once by
// `AppProviders`. Main has no width and no padding: the `Page` pattern owns the container, so a
// full-bleed screen is a route that renders without it. `nav` is the table from `app/nav.ts`,
// passed in by `app/routes.tsx` because layout/ never imports app/.
export function AppMainLayout({ nav }: { nav: readonly NavEntry[] }) {
  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AppHeader nav={nav} />
      <div className="shell__body"> // @sidenav
        <AppSideNav nav={nav} /> // @sidenav
        <main id="main" tabIndex={-1} className="main">
          <Outlet />
        </main>
      </div> // @sidenav
    </div>
  )
}
