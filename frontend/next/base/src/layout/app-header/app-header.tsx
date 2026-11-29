import Link from 'next/link'
import { Suspense } from 'react' // @server:auth

import type { NavEntry } from '@/models/nav/interface'
import { AppMenu } from '@/layout/app-menu/app-menu' // @nosidenav
import { AppNavSheet } from '@/layout/app-nav-sheet/app-nav-sheet'
import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu' // @noserver:auth
import { AppUserMenu } from '@/layout/app-user-menu/app-user-menu' // @server:auth
import { AppUserMenuSkeleton } from '@/layout/app-user-menu-skeleton/app-user-menu-skeleton' // @server:auth
import './app-header.scss'

// The banner: the brand (the display name as the home link, theme tokens only), the main nav
// (none here when the frontend has a side nav), then the controls. The user menu reads the
// session, so it streams into the static shell inside Suspense. On a phone the nav is a sheet.
export function AppHeader({ nav }: { nav: NavEntry[] }) {
  return (
    <header className="header">
      <Link href="/" className="header__brand">
        __PROJECT_DISPLAY_NAME__
      </Link>
      <nav aria-label="Main" className="header__nav"><AppMenu nav={nav} /></nav> // @nosidenav
      <div className="header__controls">
        <Suspense fallback={<AppUserMenuSkeleton />}><AppUserMenu /></Suspense> // @server:auth
        <AppThemeMenu /> // @noserver:auth
        <AppNavSheet nav={nav} />
      </div>
    </header>
  )
}
