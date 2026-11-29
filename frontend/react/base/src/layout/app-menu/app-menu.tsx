import { NavLink } from 'react-router'

import type { NavEntry } from '@/models/nav/interface'
import { cn } from '@/services/cn'
import './app-menu.scss'

// The entries of the nav table (`app/nav.ts`, passed in: layout/ never imports app/) as links.
// The router marks the current entry with aria-current="page"; `/` matches only itself. The
// caller wraps it in its landmark (the header's or the side nav's `nav`) or in the phone sheet,
// and passes `onNavigate` to close that sheet when an entry is chosen.
export function AppMenu({
  nav,
  vertical = false,
  onNavigate,
}: {
  nav: readonly NavEntry[]
  vertical?: boolean
  onNavigate?: () => void
}) {
  return (
    <ul className={cn('menu', vertical && 'menu--vertical')}>
      {nav.map((entry) => (
        <li key={entry.to}>
          <NavLink to={entry.to} end={entry.to === '/'} className="menu__link" onClick={onNavigate}>
            {entry.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
