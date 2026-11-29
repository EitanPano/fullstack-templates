import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuthLoading } from '@/app/(auth)/_components/auth-loading/auth-loading'
import { Login } from './_components/login/login'

export const metadata: Metadata = { title: 'Login' }

// The page is a static shell; `Login` reads the query, so it is a request-time hole inside
// Suspense.
export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<AuthLoading />}>
      <Login searchParams={searchParams} />
    </Suspense>
  )
}
