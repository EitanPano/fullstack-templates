import { useNavigate } from 'react-router'

import { LOGIN_PATH } from '@/core/config/constants'
import { api } from '@/services/api'
import { useLogoutMutation } from '@/services/auth.api'
import { showWarningToast } from '@/shared/components/toaster/toaster'
import { useAppDispatch } from '@/store/hooks'

// Logout asks the API to revoke the session (the mutation also drops the hint), then forgets
// everything this browser cached about the account whatever the API said, and only then goes to
// login. A visitor who asked to log out is signed out here even if the server session lives on
// until it expires; when the API could not be reached, they are told so.
const NOT_REVOKED_COPY =
  'Signed out here. The server could not be reached, so the session may still be open elsewhere.'

// The one logout action: the profile page's button and the user menu's item both run it.
export function useLogout() {
  const [logout] = useLogoutMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  return () => {
    void logout()
      .unwrap()
      .then(async ({ revoked }) => {
        if (!revoked) showWarningToast(NOT_REVOKED_COPY)
        dispatch(api.util.resetApiState())
        await navigate(LOGIN_PATH)
      })
  }
}
