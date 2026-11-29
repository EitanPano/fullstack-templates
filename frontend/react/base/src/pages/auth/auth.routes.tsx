import type { RouteObject } from 'react-router'

import { redirectIfSignedIn } from '@/core/auth/guards'
import { AuthError } from '@/pages/auth/auth-error'
import { AuthLayout } from '@/pages/auth/auth-layout/auth-layout'
import { AuthLoading } from '@/pages/auth/auth-loading'
import type { AppStore } from '@/store'

// The whole auth group: its layout, its loading and error states, and the login and signup
// screens. `app/routes.tsx` imports this function alone. The group is a pathless route inside the
// layout, so a failure renders inside the layout's `main`. An account that is already signed in
// never sees the screens: the loaders send it home.
export function authRoutes(store: AppStore): RouteObject[] {
  return [
    {
      Component: AuthLayout,
      children: [
        {
          HydrateFallback: AuthLoading,
          ErrorBoundary: AuthError,
          children: [
            {
              path: 'login',
              loader: () => redirectIfSignedIn(store),
              lazy: () => import('./login/login-page'),
            },
            {
              path: 'signup',
              loader: () => redirectIfSignedIn(store),
              lazy: () => import('./signup/signup-page'),
            },
          ],
        },
      ],
    },
  ]
}
