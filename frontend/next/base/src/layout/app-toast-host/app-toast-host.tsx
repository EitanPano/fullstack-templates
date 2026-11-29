'use client'

import { Toaster } from '@/shared/components/toaster/toaster'
import { useAppTheme } from '@/shared/components/theme/theme'

// The one mounted toast outlet, after the frame; the root layout renders it so the auth screens
// have it too. It follows the app's theme (system until the theme is known).
export function AppToastHost() {
  const { theme = 'system' } = useAppTheme()
  return <Toaster theme={theme} />
}
