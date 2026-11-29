import { Toaster } from '@/shared/components/toaster/toaster'
import { useAppSelector } from '@/store/hooks'
import { selectTheme } from '@/store/theme.slice'

// The one mounted toaster, themed from the slice: shared/ gets the choice as a prop and never
// reads the store. `AppProviders` renders it after the router, once for every route group, so a
// toast raised on the way from one group to the other (Logout lands on /login) stays visible.
export function AppToastHost() {
  return <Toaster theme={useAppSelector(selectTheme)} />
}
