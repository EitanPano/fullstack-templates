import { safeNextPath } from '@/core/auth/next-path'
import { AuthCard } from '@/app/(auth)/_components/auth-card/auth-card'
import { SignupForm } from '../signup-form/signup-form'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function Signup({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams
  const target = safeNextPath(next)
  return (
    <AuthCard title="Create your account" description="It takes a minute.">
      <SignupForm next={target === '/' ? undefined : target} />
    </AuthCard>
  )
}
