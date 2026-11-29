'use client'

import { logout } from '@/actions/auth/auth'
import { Button } from '@/shared/components/button/button'
import { useServerAction } from '@/shared/components/form/action-form/action-form'

// The profile page's Logout: the same action as the menu item. It clears the cookies and
// redirects to login.
export function LogoutButton() {
  const { execute } = useServerAction(logout)
  return (
    <Button
      variant="secondary"
      onClick={() => {
        execute()
      }}
    >
      Logout
    </Button>
  )
}
