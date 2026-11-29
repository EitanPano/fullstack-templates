import type { ReactNode } from 'react'
import { Provider } from 'react-redux'

import { AppToastHost } from '@/layout/app-toast-host/app-toast-host'
import { TooltipProvider } from '@/shared/components/tooltip/tooltip'
import type { AppStore } from '@/store'

// Everything every route shares: the store, tooltips and the toast host, which follows the theme
// slice and so sits inside the store provider. The router goes inside, before the toast host.
export function AppProviders({ store, children }: { store: AppStore; children: ReactNode }) {
  return (
    <Provider store={store}>
      <TooltipProvider>
        {children}
        <AppToastHost />
      </TooltipProvider>
    </Provider>
  )
}
