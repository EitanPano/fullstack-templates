import { InjectionToken } from '@angular/core'

import type { NavEntry } from '@app/models/nav/interface'

// The navigation table (app/nav.ts), provided in app.config.ts for the main layout, which hands it
// to the header, the side nav and the sheet; layout/ reads it through this token because it may
// not import app/.
export const NAV_ENTRIES = new InjectionToken<readonly NavEntry[]>('NAV_ENTRIES')
