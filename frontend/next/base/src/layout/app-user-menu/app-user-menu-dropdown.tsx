'use client'

import Link from 'next/link'

import { logout } from '@/actions/auth/auth'
import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu'
import { Avatar, AvatarFallback } from '@/shared/components/avatar/avatar'
import { Button } from '@/shared/components/button/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown-menu/dropdown-menu'
import { useServerAction } from '@/shared/components/form/action-form/action-form'
import { LogOutIcon, SettingsIcon, UserIcon } from '@/shared/components/icons'

type Account = { email: string; initials?: string }

// The one dropdown of the user menu (its classes are in app-user-menu.scss). Signed out: Login,
// Signup, then the theme group. Signed in: the email as a label (never header text), Settings when
// a route is passed, the theme group, then Logout.
export function AppUserMenuDropdown({
  account,
  settingsHref,
}: {
  account: Account | null
  settingsHref?: string
}) {
  const { execute } = useServerAction(logout)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="user-menu__trigger"
          // The visible initials must sit inside the accessible name (WCAG 2.5.3).
          aria-label={account?.initials ? `Account menu, ${account.initials}` : 'Account menu'}
        >
          <Avatar size="sm">
            <AvatarFallback>
              {account?.initials ?? <UserIcon aria-hidden="true" className="icon" />}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {account ? (
          <>
            <DropdownMenuLabel className="user-menu__email">{account.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {settingsHref ? (
              <>
                <DropdownMenuItem asChild>
                  <Link href={settingsHref}>
                    <SettingsIcon aria-hidden="true" className="icon" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            ) : null}
          </>
        ) : (
          <>
            <DropdownMenuItem asChild>
              <Link href="/login">Login</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/signup">Signup</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <AppThemeMenu items />
        {account ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                execute()
              }}
            >
              <LogOutIcon aria-hidden="true" className="icon" />
              Logout
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
