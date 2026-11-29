import { expect, test } from '@playwright/test'

import {
  PASSWORD,
  expectSignedIn,
  fillLogin,
  fillSignup,
  logoutThroughUi,
  signupThroughUi,
  uniqueEmail,
} from './auth-support'
import { expectNoSeriousViolations } from './support'

// Every journey creates its own account, so none depends on the database's contents or on
// another journey. The server limits 10 registrations per address per 15 minutes; the suite sends
// seven signup requests (six accounts and one duplicate attempt), and the API under test scales
// its limits (RATE_LIMIT_SCALE).

test('signup creates the account and lands signed in', async ({ page }) => {
  const email = uniqueEmail()
  await page.goto('/signup')
  await expect(page.getByRole('heading', { level: 1, name: 'Signup' })).toBeVisible()
  await expectNoSeriousViolations(page)

  await fillSignup(page, email)

  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1, name: '__PROJECT_DISPLAY_NAME__' })).toBeVisible()
  await expectSignedIn(page, email)
  await expectNoSeriousViolations(page)
})

test('logout, then login again with the same account', async ({ page }) => {
  const email = await signupThroughUi(page)

  await logoutThroughUi(page, email)
  await expectNoSeriousViolations(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Login' })).toBeVisible()

  await fillLogin(page, email)

  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
  await expectSignedIn(page, email)
  await expectNoSeriousViolations(page)
})

// The header's user menu: a visitor's lists Login and Signup; an account's names its email and
// logs out to the login screen.
test('the user menu leads a visitor to login and logs an account out', async ({ page }) => {
  await page.goto('/')
  const banner = page.getByRole('banner')
  await banner.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByRole('menuitem', { name: 'Signup' })).toHaveAttribute('href', '/signup')
  await page.getByRole('menuitem', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 })

  const email = await signupThroughUi(page)
  await banner.getByRole('button', { name: /^Account menu, / }).click()
  await expect(page.getByRole('menu').getByText(email)).toBeVisible()
  // The scan runs with the menu closed: an open Radix menu hides the rest of the page from
  // assistive technology, which axe reports as aria-hidden-focus.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expectNoSeriousViolations(page)

  await banner.getByRole('button', { name: /^Account menu, / }).click()
  await page.getByRole('menuitem', { name: 'Logout' }).click()

  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 })
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/, { timeout: 15_000 })
})

test('a wrong password shows our copy and logs nobody in', async ({ page }) => {
  // An unknown email and a wrong password are the same 401 by design, so no account is needed.
  await page.goto('/login')

  await fillLogin(page, uniqueEmail(), `${PASSWORD} but wrong`)

  await expect(page.getByText('Email or password is wrong.')).toBeVisible()
  await expect(page.getByText("Can't reach the server")).toHaveCount(0)
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 })
  await expectNoSeriousViolations(page)
})

test('a taken email is shown on its field and not as a toast', async ({ page }) => {
  const email = await signupThroughUi(page)
  await logoutThroughUi(page, email)

  await page.goto('/signup')
  await fillSignup(page, email)

  const field = page.getByLabel('Email')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert').filter({ hasText: 'already registered' })).toBeVisible()
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  await expect(page).toHaveURL(/\/signup$/, { timeout: 15_000 })
  await expectNoSeriousViolations(page)
})

test('a signed-in account is kept out of the login screen', async ({ page }) => {
  await signupThroughUi(page)

  await page.goto('/login')

  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
})

test('a guarded page sends a visitor to login and back after logging in', async ({ page }) => {
  const email = await signupThroughUi(page)
  await logoutThroughUi(page, email)

  await page.goto('/profile')

  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/, { timeout: 15_000 })
  await expectNoSeriousViolations(page)

  await fillLogin(page, email)

  await expect(page).toHaveURL(/\/profile$/, { timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible()
  await expect(page.getByRole('main').getByText(email)).toBeVisible()
  await expectNoSeriousViolations(page)
})
