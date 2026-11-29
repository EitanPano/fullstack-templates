import { Page } from '@/shared/components/page/page'
import { CardSkeleton } from '@/shared/components/skeletons'

// The main group's HydrateFallback: shown while a lazy page or its loader is pending, inside the
// layout, so the header and main stay put. Its sheet is the layout's (`.main-loading`).
export function AppMainLoading() {
  return (
    <Page className="main-loading" role="status" aria-busy="true">
      <span className="visually-hidden">Loading</span>
      <CardSkeleton />
    </Page>
  )
}
