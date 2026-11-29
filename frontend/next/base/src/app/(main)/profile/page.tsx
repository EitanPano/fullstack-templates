import type { Metadata } from 'next'
import { Suspense } from 'react'

import { Page, PageHeader } from '@/shared/components/page/page'
import { CardSkeleton } from '@/shared/components/skeletons'
import { ProfileCard } from './_components/profile-card/profile-card'
import { LogoutButton } from './_components/logout-button'

export const metadata: Metadata = { title: 'Profile', robots: { index: false } }

// A page only an account sees: `ProfileCard` guards it (`requireAccount`), the page stays a static
// shell. The header carries Logout, the way out of a session. Copy this pair for the next
// signed-in screen.
export default function ProfilePage() {
  return (
    <Page>
      <PageHeader title="Profile" actions={<LogoutButton />} />
      <Suspense fallback={<CardSkeleton />}>
        <ProfileCard />
      </Suspense>
    </Page>
  )
}
