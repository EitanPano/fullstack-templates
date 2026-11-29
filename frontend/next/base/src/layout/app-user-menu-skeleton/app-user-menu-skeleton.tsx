import { Skeleton } from '@/shared/components/skeleton/skeleton'
import './app-user-menu-skeleton.scss'

// The size of the user menu's trigger, so the header does not shift when the session arrives. It
// carries no role: the page's own status regions stay the only ones announced.
export function AppUserMenuSkeleton() {
  return <Skeleton className="user-menu-skeleton" />
}
