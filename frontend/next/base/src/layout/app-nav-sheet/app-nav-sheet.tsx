'use client'

import { useState } from 'react'

import type { NavEntry } from '@/models/nav/interface'
import { AppMenu } from '@/layout/app-menu/app-menu'
import { Button } from '@/shared/components/button/button'
import { MenuIcon } from '@/shared/components/icons'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/sheet/sheet'
import './app-nav-sheet.scss'

// The phone nav: a header button opens the sheet holding the same menu as the header or the side
// nav, and choosing an entry closes it. From the tablet breakpoint up the button is hidden.
export function AppNavSheet({ nav }: { nav: NavEntry[] }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          className="nav-sheet__trigger"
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
          orientation="vertical"
          onNavigate={() => {
            setOpen(false)
          }}
        />
      </SheetContent>
    </Sheet>
  )
}
