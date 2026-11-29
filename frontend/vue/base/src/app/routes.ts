import type { RouteRecordRaw } from 'vue-router'

import { NAV } from '@/app/nav'
import AppMainLayout from '@/layout/app-main-layout/app-main-layout.vue'
import authRoutes from '@/pages/auth/auth.routes' // @server:auth
import forbiddenRoutes from '@/pages/forbidden/forbidden.routes' // @server:auth
import homeRoutes from '@/pages/home/home.routes'
import notFoundRoutes from '@/pages/not-found/not-found.routes'
import userRoutes from '@/pages/user/user.routes' // @server:auth

// The route table, composed here and nowhere else. Every feature contributes one lazy
// `*.routes.ts` file under the main layout (the frame, which reads the nav table as a prop); the
// catch-all comes last. The auth group (its frame, login, signup, the OTP step) is auth.routes.ts
// whole.
export const routes: RouteRecordRaw[] = [
  {
    path: '',
    component: AppMainLayout,
    props: { nav: NAV },
    children: [
      ...homeRoutes,
      ...userRoutes, // @server:auth
      ...forbiddenRoutes, // @server:auth
      ...notFoundRoutes,
    ],
  },
  ...authRoutes, // @server:auth
]
