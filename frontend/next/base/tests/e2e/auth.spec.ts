import { expect, test } from '@playwright/test'

import {
  HASHED,
  PASSWORD,
  expectSignedIn,
  fillLogin,
  fillSignup,
  signupThroughUi,
  logoutThroughUi,
  uniqueEmail,
  visibleField,
} from './auth-support'
import { expectNoSeriousViolations, openMenu } from './support'

// Every journey creates its own account, so none depends on the database's contents or on
// another journey. The server limits 10 signups per address per 15 minutes; the suite
// sends six signup requests (five accounts and one duplicate attempt), and the API under test
// scales its limits (RATE_LIMIT_SCALE).

test('signup creates the account and lands signed in', async ({ page }) => {
  const email = uniqueEmail()
  await page.goto('/signup')
  await expect(page.getByRole('heading', { level: 1, name: 'Create your account' })).toBeVisible()
  await expectNoSeriousViolations(page)

  await fillSignup(page, email)

  await expect(page).toHaveURL(/\/$/, HASHED)
  await expect(page.getByRole('heading', { level: 1, name: '__PROJECT_DISPLAY_NAME__' })).toBeVisible()
  await expectSignedIn(page, email)
  await expectNoSeriousViolations(page)
})

// The header's user menu is a visitor's way in: signed out it lists Login and Signup.
test('the user menu leads a visitor to the login screen', async ({ page }) => {
  await page.goto('/')
  const login = page.getByRole('menuitem', { name: 'Login' })

  await openMenu(page.getByRole('banner').getByRole('button', { name: 'Account menu' }), login)
  await expect(page.getByRole('menuitem', { name: 'Signup' })).toBeVisible()
  await login.click()

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Login' })).toBeVisible()
})

// Until the page hydrates, a submit is the browser's own. The scripts never load here, so the form
// stays in that state: a GET form would put the password in the URL, in history and in access logs.
test('a form submitted before the page hydrates keeps its fields out of the URL', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', (route) => route.abort())
  await page.goto('/login')
  await (await visibleField(page, 'Email')).fill(uniqueEmail())
  await (await visibleField(page, 'Password', true)).fill(PASSWORD)
  const navigations: string[] = []
  page.on('request', (request) => {
    if (request.isNavigationRequest()) {
      navigations.push(`${request.method()} ${new URL(request.url()).search}`)
    }
  })

  await page.getByRole('button', { name: 'Login' }).click()
  await page.waitForLoadState()

  expect(navigations).toEqual(['POST '])
  expect(new URL(page.url()).search).toBe('')
})

// An action that ends in redirect() makes next-safe-action reject with Next's navigation error.
// The forms absorb it (ignoreNavigation); an unhandled one would land in the console, so this
// journey, which signs up, signs out and signs in, fails on any NEXT_REDIRECT error there.
test('log out, then log in again with the same account', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))

  const email = await signupThroughUi(page)

  await logoutThroughUi(page, email)
  await expectNoSeriousViolations(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Login' })).toBeVisible()

  await fillLogin(page, email)

  await expect(page).toHaveURL(/\/$/, HASHED)
  await expectSignedIn(page, email)
  expect(problems.filter((text) => text.includes('NEXT_REDIRECT'))).toEqual([])
  await expectNoSeriousViolations(page)
})

test('a wrong password shows our copy and signs nobody in', async ({ page }) => {
  // An unknown email and a wrong password are the same 401 by design, so no account is needed.
  await page.goto('/login')

  await fillLogin(page, uniqueEmail(), `${PASSWORD} but wrong`)

  await expect(page.getByText('Email or password is wrong.')).toBeVisible()
  await expect(page.getByText("Can't reach the server")).toHaveCount(0)
  await expect(page).toHaveURL(/\/login$/, HASHED)
  await expectNoSeriousViolations(page)
})

test('a taken email is shown on its field and not as a toast', async ({ page }) => {
  const email = await signupThroughUi(page)
  await logoutThroughUi(page, email)

  await page.goto('/signup')
  await fillSignup(page, email)

  const field = await visibleField(page, 'Email')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: 'already registered' })).toBeVisible()
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  await expect(page).toHaveURL(/\/signup$/, HASHED)
  await expectNoSeriousViolations(page)
})

test('a signed-in account is kept out of the login screen', async ({ page }) => {
  await signupThroughUi(page)

  await page.goto('/login')

  await expect(page).toHaveURL(/\/$/, HASHED)
})

test('a guarded page sends a visitor to login and back after signing in', async ({ page }) => {
  const email = await signupThroughUi(page)
  await logoutThroughUi(page, email)

  await page.goto('/profile')

  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/)
  // The URL changes before the login page has replaced the redirecting document.
  await expect(page.getByRole('heading', { level: 1, name: 'Login' })).toBeVisible()
  await expectNoSeriousViolations(page)

  await fillLogin(page, email)

  await expect(page).toHaveURL(/\/profile$/, HASHED)
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible()
  await expect(page.getByRole('main').getByText(email)).toBeVisible()
  await expectNoSeriousViolations(page)
})
