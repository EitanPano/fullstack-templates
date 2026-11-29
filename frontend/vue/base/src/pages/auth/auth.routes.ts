import type { RouteRecordRaw } from 'vue-router'

import { authGuard } from '@/core/guards/auth.guard'
import { guestGuard } from '@/core/guards/guest.guard'

// The whole auth group, which app/routes.ts spreads as is: its frame (auth-layout) at /auth and
// the screens under it. Login and signup are for visitors; verify-otp is a verification step for
// an account that is already signed in (the OTP calls need a session), not a way to log in.
const routes: RouteRecordRaw[] = [
  {
    path: '/auth',
    component: () => import('./auth-layout/auth-layout.vue'),
    children: [
      { path: '', redirect: '/auth/login' },
      {
        path: 'login',
        component: () => import('./login-page/login-page.vue'),
        beforeEnter: guestGuard,
        meta: { titleKey: 'auth.login.title' },
      },
      {
        path: 'signup',
        component: () => import('./signup-page/signup-page.vue'),
        beforeEnter: guestGuard,
        meta: { titleKey: 'auth.signup.title' },
      },
      {
        path: 'verify-otp',
        component: () => import('./verify-otp-page/verify-otp-page.vue'),
        beforeEnter: authGuard,
        meta: { titleKey: 'auth.otp.title' },
      },
    ],
  },
]

export default routes
