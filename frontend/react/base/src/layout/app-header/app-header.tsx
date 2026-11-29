import { useState } from 'react'
import { Link } from 'react-router'

import { AppMenu } from '@/layout/app-menu/app-menu'
import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu' // @noserver:auth
import { AppUserMenu } from '@/layout/app-user-menu/app-user-menu' // @server:auth
import type { NavEntry } from '@/models/nav/interface'
import { Button } from '@/shared/components/button/button'
import { MenuIcon } from '@/shared/components/icons'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/sheet/sheet'
import './app-header.scss'

// The banner: the display name as the home link (theme tokens only, no logo; the first frontend
// task restyles or replaces it), the Main navigation for the header types (the app and admin
// types keep it in the side nav), then the controls. On a phone the navigation is hidden and the
// Open navigation button shows the same menu in a sheet, which closes when an entry is chosen.
export function AppHeader({ nav }: { nav: readonly NavEntry[] }) {
  const [open, setOpen] = useState(false)

  return (
    <header className="header">
      <Link to="/" className="header__brand">
        __PROJECT_DISPLAY_NAME__
      </Link>
      <nav aria-label="Main" className="header__nav"> // @nosidenav
        <AppMenu nav={nav} /> // @nosidenav
      </nav> // @nosidenav
      <div className="header__controls">
        <AppUserMenu /> // @server:auth
        <AppThemeMenu standalone /> // @noserver:auth
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              className="header__menu-button"
            >
              <MenuIcon aria-hidden="true" className="icon" />
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined}>
            <SheetHeader>
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <AppMenu
              nav={nav}
              vertical
              onNavigate={() => {
                setOpen(false)
              }}
            />
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
