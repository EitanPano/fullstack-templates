import { useSearchParams } from 'react-router'

import { AuthCard } from '@/pages/auth/auth-card/auth-card'
import { LoginForm } from '@/pages/auth/login/login-form/login-form'
import { safeNextPath } from '@/shared/utils/next-path'

// `next` (the page the visitor was sent away from) is checked by `safeNextPath` here and again
// when the form navigates; the route's loader already keeps signed-in accounts out.
function LoginPage() {
  const [params] = useSearchParams()
  const target = safeNextPath(params.get('next'))
  return (
    <>
      <title>Login · __PROJECT_DISPLAY_NAME__</title>
      <AuthCard title="Login" description="Welcome back.">
        <LoginForm next={target === '/' ? undefined : target} />
      </AuthCard>
    </>
  )
}

export { LoginPage as Component }
