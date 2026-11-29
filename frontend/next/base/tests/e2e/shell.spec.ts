import { expect, test, type Page } from '@playwright/test'

import { NAV } from '../../src/app/nav'

import { expectNoSeriousViolations, openMenu } from './support'

test('the skip link is first in the tab order and moves focus to main', async ({ page }) => {
  await page.goto('/')

  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  const skipBox = await skip.boundingBox()
  expect(skipBox?.height ?? 0).toBeGreaterThanOrEqual(44)

  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()

  await expectNoSeriousViolations(page)
})

test('the page has exactly one main, with the id the skip link points at', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.locator('main')).toHaveAttribute('id', 'main')
})

test('main reaches the bottom of the viewport on a short page', async ({ page }) => {
  await page.goto('/')

  const gap = await page.evaluate(
    () => (document.querySelector('main')?.getBoundingClientRect().bottom ?? 0) - window.innerHeight,
  )
  expect(gap).toBeGreaterThanOrEqual(-1)
})

for (const path of ['/', '/no/such/page']) {
  test(`${path} has no horizontal overflow`, async ({ page }) => {
    await page.goto(path)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    await expectNoSeriousViolations(page)
  })
}

test('an unknown URL answers 404 and renders inside main', async ({ page }) => {
  const response = await page.goto('/no/such/page')

  expect(response?.status()).toBe(404)
  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.getByRole('main').getByText('Page not found')).toBeVisible()
})

// The frame per type (ADR 0022), by landmark, role and nav-table entry, never by the brand's words
// or styles (ADR 0010 R20).
test('the banner holds a link to the home page', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('banner')).toHaveCount(1)
  await expect(page.getByRole('banner').locator('a[href="/"]').first()).toBeVisible()
})

// @nosidenav-start
test('the Main navigation sits inside the banner', { tag: '@desktop' }, async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  for (const entry of NAV) {
    await expect(nav.getByRole('link', { name: entry.label, exact: true })).toHaveAttribute('href', entry.href)
  }
})
// @nosidenav-end
// @sidenav-start
test('the Main navigation sits outside the banner', { tag: '@desktop' }, async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(0)
  for (const entry of NAV) {
    await expect(nav.getByRole('link', { name: entry.label, exact: true })).toHaveAttribute('href', entry.href)
  }
})
// @sidenav-end

test('the banner holds the controls', async ({ page }) => {
  await page.goto('/')

  const banner = page.getByRole('banner')
  await expect(banner.getByRole('button', { name: /^Account menu/ })).toBeVisible() // @server:auth
  await expect(banner.getByRole('button', { name: 'Theme' })).toBeVisible() // @noserver:auth
})

test(
  'on a phone the nav opens in the Navigation sheet, and choosing an entry closes it',
  { tag: '@phone' },
  async ({ page }) => {
    await page.goto('/')
    // The in-page nav leaves the accessibility tree on a phone; the sheet holds it.
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

    const dialog = page.getByRole('dialog', { name: 'Navigation' })
    const first = NAV[0] ?? { href: '/', label: 'Home' }
    await openMenu(
      page.getByRole('banner').getByRole('button', { name: 'Open navigation' }),
      dialog.getByRole('link', { name: first.label, exact: true }),
    )
    await expect(dialog.getByRole('link')).toHaveCount(NAV.length)
    for (const entry of NAV) {
      await expect(dialog.getByRole('link', { name: entry.label, exact: true })).toHaveAttribute('href', entry.href)
    }
    await expectNoSeriousViolations(page)

    await dialog.getByRole('link', { name: first.label, exact: true }).click()

    await expect(dialog).toHaveCount(0)
  },
)

// The 44 px rule is the touch rule, so its checks are tagged @phone and the desktop project
// leaves them out; the 36 px and 32 px densities are @desktop. The projects in playwright.config.ts select
// by tag, so no test is skipped at run time.

// A locator pierces open shadow roots; a hidden element has no box and is skipped. The skip link
// is visually hidden until focused, so it is outside this set; the header's links and buttons are in.
async function controlSizes(page: Page) {
  return page.locator('header a, header button, main a, main button').evaluateAll((elements) =>
    elements.flatMap((element) => {
      const { width, height } = element.getBoundingClientRect()
      if (width === 0 && height === 0) return []
      return [{ text: element.getAttribute('aria-label') ?? element.textContent, width, height }]
    }),
  )
}

// The 404's one control, the way back to the start, and the header's controls: the brand, the
// user menu or the theme menu, and the navigation button.
async function expectTouchTargets(page: Page) {
  const sizes = await controlSizes(page)
  const names = sizes.map((size) => size.text)
  expect(names).toContain('Back to the start')
  expect(names).toContain('Open navigation')
  expect(names.some((name) => name.startsWith('Account menu'))).toBe(true) // @server:auth
  expect(names).toContain('Theme') // @noserver:auth
  for (const size of sizes) {
    expect(size.width, size.text).toBeGreaterThanOrEqual(44)
    expect(size.height, size.text).toBeGreaterThanOrEqual(44)
  }
}

test('touch targets are 44 px on the phone project only', { tag: '@phone' }, async ({ page }) => {
  await page.goto('/no/such/page')
  await expect(page.getByRole('link', { name: 'Back to the start' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Account menu/ })).toBeVisible() // @server:auth

  await expectTouchTargets(page)

  await expectNoSeriousViolations(page)
})

// `--density compact` sets data-density on <html> at generation; setting it here exercises the
// same CSS without a second build (the generator's emission of the attribute is covered by the
// catalog's generator tests). Compact shrinks fine-pointer controls only.
test(
  'compact density does not shrink touch targets on the phone project',
  { tag: '@phone' },
  async ({ page }) => {
    await page.goto('/no/such/page')
    await expect(page.getByRole('link', { name: 'Back to the start' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Account menu/ })).toBeVisible() // @server:auth
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })

    await expectTouchTargets(page)
  },
)

test(
  'controls keep the 36 px and 32 px densities on the desktop project',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/no/such/page')

    // The generated density is not the test's business: clear it for the comfortable size, then
    // set compact, as the phone test does. Polled because the control sizes animate.
    const height = async () =>
      (await page.getByRole('link', { name: 'Back to the start' }).boundingBox())?.height

    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-density')
    })
    await expect.poll(height).toBe(36)

    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })
    await expect.poll(height).toBe(32)

    await expectNoSeriousViolations(page)
  },
)
