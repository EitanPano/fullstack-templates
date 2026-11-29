import type { ReactNode } from 'react'

import { NAV } from '@/app/nav'
import { AppMainLayout } from '@/layout/app-main-layout/app-main-layout'

// The main group's frame is `AppMainLayout`, fed the nav table. Its loading and error states are
// this group's `loading.tsx` and `error.tsx` (Next's file conventions).
export default function MainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AppMainLayout nav={NAV}>{children}</AppMainLayout>
}
