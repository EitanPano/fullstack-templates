import { Button } from '@/shared/components/button/button'
import { useLogout } from '@/store/use-logout'

// The profile page's Logout: the same action as the user menu's item.
export function LogoutButton() {
  const logout = useLogout()
  return (
    <Button variant="secondary" onClick={logout}>
      Logout
    </Button>
  )
}
