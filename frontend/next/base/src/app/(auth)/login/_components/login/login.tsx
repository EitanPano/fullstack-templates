import { safeNextPath } from '@/core/auth/next-path'
import { AuthCard } from '@/app/(auth)/_components/auth-card/auth-card'
import { LoginForm } from '../login-form/login-form'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

// The login card. `next` (the page the visitor was sent away from) is checked by
// `safeNextPath` here and again by the action; the (auth) layout already keeps signed-in
// accounts out.
export async function Login({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams
  const target = safeNextPath(next)
  return (
    <AuthCard title="Login" description="Welcome back.">
      <LoginForm next={target === '/' ? undefined : target} />
    </AuthCard>
  )
}
