'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense } from 'react'

import type { NavEntry } from '@/models/nav/interface'
import { cn } from '@/services/cn'
import './app-menu.scss'

// An entry is current on its own path and below it; the home entry only on `/`.
function isCurrent(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

type MenuProps = {
  nav: NavEntry[]
  orientation?: 'horizontal' | 'vertical'
  onNavigate?: () => void
}

// The nav table as links, the current entry marked `aria-current="page"`. The container names
// it: the header's or the side nav's `<nav aria-label="Main">`, or the phone sheet, whose
// `onNavigate` closes it when an entry is chosen. On a route whose path is known only at request
// time (the catch-all) the path is a request-time hole, so the static shell holds the links
// unmarked and the mark streams in.
export function AppMenu(props: MenuProps) {
  return (
    <Suspense fallback={<MenuList {...props} pathname={null} />}>
      <CurrentMenu {...props} />
    </Suspense>
  )
}

function CurrentMenu(props: MenuProps) {
  return <MenuList {...props} pathname={usePathname()} />
}

function MenuList({
  nav,
  orientation = 'horizontal',
  onNavigate,
  pathname,
}: MenuProps & { pathname: string | null }) {
  return (
    <ul className={cn('nav-menu', `nav-menu--${orientation}`)}>
      {nav.map((entry) => (
        <li key={entry.href}>
          <Link
            href={entry.href}
            className="nav-menu__link"
            aria-current={pathname !== null && isCurrent(pathname, entry.href) ? 'page' : undefined}
            onClick={onNavigate}
          >
            {entry.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}
