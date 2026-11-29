import '@fontsource-variable/inter'
import '@/styles/themes/brand.css'
import '@/styles/styles.scss'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { AppToastHost } from '@/layout/app-toast-host/app-toast-host'
import { ThemeProvider } from '@/shared/components/theme/theme'
import { TooltipProvider } from '@/shared/components/tooltip/tooltip'

export const metadata: Metadata = {
  title: { template: '%s · __PROJECT_DISPLAY_NAME__', default: '__PROJECT_DISPLAY_NAME__' },
  description: '__PROJECT_DISPLAY_NAME__',
}

// The document, the theme and the providers every route needs, and the toast host after every
// group's frame. The frame is the route group's layout, so a screen without chrome (login) lives
// in a group of its own. This is the one file that loads the global style tree.
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // The theme provider sets `data-theme` on <html> before paint, so the attribute differs from the
    // server markup by design.
    <html lang="en" data-density="__THEME_DENSITY__" suppressHydrationWarning>
      <body>
        <ThemeProvider defaultTheme="__THEME_DEFAULT__">
          <TooltipProvider>{children}</TooltipProvider>
          <AppToastHost />
        </ThemeProvider>
      </body>
    </html>
  )
}
