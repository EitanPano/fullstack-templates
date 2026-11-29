import { getCurrentUser } from '@/core/auth/session'
import { initials } from '@/shared/utils/initials'

import { AppUserMenuDropdown } from './app-user-menu-dropdown'
import './app-user-menu.scss'

// The user menu reads the session, so it is a request-time hole: the header renders it inside
// Suspense with `AppUserMenuSkeleton`. Pass `settingsHref` to list Settings; the template passes
// none.
export async function AppUserMenu({ settingsHref }: { settingsHref?: string } = {}) {
  const user = await getCurrentUser()
  const account = user ? { email: user.email, initials: initials(user) } : null
  return <AppUserMenuDropdown account={account} settingsHref={settingsHref} />
}
