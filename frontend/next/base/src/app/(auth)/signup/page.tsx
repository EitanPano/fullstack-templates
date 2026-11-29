import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuthLoading } from '@/app/(auth)/_components/auth-loading/auth-loading'
import { Signup } from './_components/signup/signup'

export const metadata: Metadata = { title: 'Signup' }

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<AuthLoading />}>
      <Signup searchParams={searchParams} />
    </Suspense>
  )
}
