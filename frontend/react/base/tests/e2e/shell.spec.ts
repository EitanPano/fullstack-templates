import { expect, test, type Page } from '@playwright/test'

import { NAV } from '../../src/app/nav'
import { expectNoSeriousViolations } from './support'

// The frame (ADR 0022) is asserted by landmark, role and nav-table entry, never by the brand's
// words or styles: the first frontend task restyles or replaces it, and this spec changes with it.
const ENTRIES = NAV.map((entry) => entry.label)
// The header's control: the user menu with the server's auth, the Theme button without it.
const CONTROL = 'Account menu' // @server:auth
const CONTROL = 'Theme' // @noserver:auth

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

// A full-bleed screen fills the viewport without a layout prop: main takes the rest of the column.
test('main reaches the bottom of the viewport on a short page', async ({ page }) => {
  await page.goto('/')

  const bottom = await page.locator('main').evaluate((main) => main.getBoundingClientRect().bottom)
  const viewport = await page.evaluate(() => window.innerHeight)
  expect(bottom).toBeGreaterThanOrEqual(viewport - 1)
})

test('the banner opens with a link home and holds the header control', async ({ page }) => {
  await page.goto('/no/such/page')

  const banner = page.getByRole('banner')
  await expect(banner).toHaveCount(1)
  await expect(banner.getByRole('link').first()).toHaveAttribute('href', '/')
  await expect(banner.getByRole('button', { name: CONTROL, exact: true })).toBeVisible()
})

// @nosidenav-start
test(
  'the Main navigation sits in the banner and lists the nav table',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/')

    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link')).toHaveText(ENTRIES)
  },
)
// @nosidenav-end
// @sidenav-start
test(
  'the Main navigation sits beside main, outside the banner, and lists the nav table',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(
      ENTRIES,
    )
    await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(0)
  },
)
// @sidenav-end

test(
  'on a phone the navigation opens in a sheet that closes when an entry is chosen',
  { tag: '@phone' },
  async ({ page }) => {
    const first = NAV[0]
    if (first === undefined) throw new Error('app/nav.ts has no entry')
    await page.goto('/no/such/page')
    await expect(page.getByRole('navigation', { name: 'Main', includeHidden: true })).toBeHidden()

    await page.getByRole('banner').getByRole('button', { name: 'Open navigation' }).click()

    const sheet = page.getByRole('dialog', { name: 'Navigation' })
    await expect(sheet.getByRole('link')).toHaveText(ENTRIES)
    await expectNoSeriousViolations(page)

    await sheet.getByRole('link', { name: first.label }).click()

    await expect(sheet).toBeHidden()
    await expect(page).toHaveURL((url) => url.pathname === first.to)
  },
)

test('an unknown URL renders not-found inside main', async ({ page }) => {
  await page.goto('/no/such/page')

  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.getByRole('main').getByText('Page not found')).toBeVisible()
})

// A locator pierces open shadow roots; a hidden element has no box and is skipped (the header's
// nav on a phone). The skip link is visually hidden until focused, so it is outside this set.
async function controlSizes(page: Page) {
  return page.locator('button, header a, main a').evaluateAll((elements) =>
    elements.flatMap((element) => {
      const { width, height } = element.getBoundingClientRect()
      if (width === 0 && height === 0) return []
      return [{ text: element.getAttribute('aria-label') ?? element.textContent, width, height }]
    }),
  )
}

// The 404's way back to the start, and the header's brand and controls: every one at 44 px. The
// brand is in the set by its box, never by its words.
async function expectTouchTargets(page: Page) {
  await expect(page.getByRole('banner').getByRole('button', { name: CONTROL })).toBeVisible()
  const sizes = await controlSizes(page)
  expect(sizes.map((size) => size.text)).toEqual(
    expect.arrayContaining(['Back to the start', 'Open navigation', CONTROL]),
  )
  for (const size of sizes) {
    expect(size.width, size.text).toBeGreaterThanOrEqual(44)
    expect(size.height, size.text).toBeGreaterThanOrEqual(44)
  }
}

test('touch targets are 44 px on the phone project only', { tag: '@phone' }, async ({ page }) => {
  await page.goto('/no/such/page')
  await expect(page.getByRole('link', { name: 'Back to the start' })).toBeVisible()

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
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })

    await expectTouchTargets(page)
  },
)

test(
  'controls keep the desktop densities on the desktop project',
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

// The page container owns the vertical padding (main has none): 24 px comfortable, 16 px compact,
// the values `main` carried before 5.0.0.
test(
  'compact density tightens the page container padding on the desktop project',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/')
    const padding = () =>
      page.locator('main > .page').evaluate((element) => ({
        top: getComputedStyle(element).paddingBlockStart,
        bottom: getComputedStyle(element).paddingBlockEnd,
        main: getComputedStyle(element.parentElement as HTMLElement).paddingBlockStart,
      }))

    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-density')
    })
    expect(await padding()).toEqual({ top: '24px', bottom: '24px', main: '0px' })

    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })
    expect(await padding()).toEqual({ top: '16px', bottom: '16px', main: '0px' })
  },
)

// The no-flash theme script is a file because the deployed pages carry `script-src 'self'`. In
// container mode this is the nginx or server image's own answer; `vite preview` sets no CSP, so
// there the violation check passes trivially and the content type is what counts.
test('the theme script is served as JavaScript and the page raises no CSP violation', async ({
  page,
  request,
}) => {
  const response = await request.get('/theme-init.js')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/javascript/)

  await page.addInitScript(() => {
    const violations: string[] = []
    Object.assign(window, { cspViolations: violations })
    document.addEventListener('securitypolicyviolation', (event) => {
      violations.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()

  const violations = await page.evaluate(
    () => (window as unknown as { cspViolations: string[] }).cspViolations,
  )
  expect(violations).toEqual([])
})
