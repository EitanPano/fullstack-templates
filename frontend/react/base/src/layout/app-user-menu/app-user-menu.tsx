import { Link } from 'react-router'

import { LOGIN_PATH, SIGNUP_PATH } from '@/core/config/constants'
import { AppThemeMenu } from '@/layout/app-theme-menu/app-theme-menu'
import { useGetMeQuery } from '@/services/user.api'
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
import { LogOutIcon, UserIcon } from '@/shared/components/icons'
import { Skeleton } from '@/shared/components/skeleton/skeleton'
import { initials } from '@/shared/utils/initials'
import { useLogout } from '@/store/use-logout'
import './app-user-menu.scss'

function LogoutItem() {
  const logout = useLogout()
  return (
    <DropdownMenuItem onSelect={logout}>
      <LogOutIcon aria-hidden="true" className="icon" />
      Logout
    </DropdownMenuItem>
  )
}

function LinkItem({ to, children }: { to: string; children: string }) {
  return (
    <DropdownMenuItem asChild>
      <Link to={to} className="user-menu__link">
        {children}
      </Link>
    </DropdownMenuItem>
  )
}

// The header's one control with the server's auth: an avatar trigger named Account menu. A
// visitor's menu lists Login, Signup and the theme group; an account's its email as the label,
// Settings when `settingsTo` is given (the template passes none), the theme group and Logout.
// While the session loads, a placeholder the size of the trigger keeps the header from shifting;
// it carries no role, so the page's own status regions stay the only ones announced.
export function AppUserMenu({ settingsTo }: { settingsTo?: string }) {
  const { data: user, isLoading } = useGetMeQuery()
  if (isLoading) return <Skeleton className="user-menu__skeleton" />
  // A failed read counts as no account, as the guards fail closed.
  const account = user ?? undefined
  const short = account ? initials(account) : undefined

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="user-menu__trigger"
          // The visible initials must sit inside the accessible name (WCAG 2.5.3).
          aria-label={short ? `Account menu, ${short}` : 'Account menu'}
        >
          <Avatar size="sm">
            <AvatarFallback>
              {short ?? <UserIcon aria-hidden="true" className="icon" />}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {account ? (
          <>
            <DropdownMenuLabel className="user-menu__email">{account.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {settingsTo ? (
              <>
                <LinkItem to={settingsTo}>Settings</LinkItem>
                <DropdownMenuSeparator />
              </>
            ) : null}
          </>
        ) : (
          <>
            <LinkItem to={LOGIN_PATH}>Login</LinkItem>
            <LinkItem to={SIGNUP_PATH}>Signup</LinkItem>
            <DropdownMenuSeparator />
          </>
        )}
        <AppThemeMenu />
        {account ? (
          <>
            <DropdownMenuSeparator />
            <LogoutItem />
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
