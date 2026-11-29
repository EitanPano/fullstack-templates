import { useSearchParams } from 'react-router'

import { AuthCard } from '@/pages/auth/auth-card/auth-card'
import { SignupForm } from '@/pages/auth/signup/signup-form/signup-form'
import { safeNextPath } from '@/shared/utils/next-path'

function SignupPage() {
  const [params] = useSearchParams()
  const target = safeNextPath(params.get('next'))
  return (
    <>
      <title>Signup · __PROJECT_DISPLAY_NAME__</title>
      <AuthCard title="Signup" description="Create your account. It takes a minute.">
        <SignupForm next={target === '/' ? undefined : target} />
      </AuthCard>
    </>
  )
}

export { SignupPage as Component }
