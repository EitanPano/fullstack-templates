import { expect, test } from '@playwright/test' // @noserver:serverless
import { expect } from '@playwright/test' // @server:serverless

import { expectNoAxeViolations, expectNoHorizontalOverflow, expectTouchTargets } from './support' // @noserver:serverless
import { // @server:serverless
  expectNoAxeViolations, // @server:serverless
  expectNoHorizontalOverflow, // @server:serverless
  expectTouchTargets, // @server:serverless
  test, // @server:serverless
} from './support' // @server:serverless

import { NAV } from '../../src/app/nav'

// The frame: the skip link, the banner (brand, the Main navigation on a site or platform, the
// controls), the side nav on an app or admin, and the one main. Asserted by landmark, role and nav
// table entry, never by the brand's words or styles: the first frontend task restyles the frame
// and changes this file with it. The 404 is the screen the size tests measure, because it holds a
// real control and exists whatever the product adds.
const UNKNOWN = '/no/such/page'
const NAV_PATHS = NAV.map((entry) => entry.path)

// The banner's own controls by accessible name: the user menu with auth, else the theme and (with
// i18n) the language menus.
const LANGUAGE = ['Language'] // @i18n
const LANGUAGE: string[] = [] // @noi18n
const CONTROLS = ['Account menu'] // @server:auth
const CONTROLS = ['Theme', ...LANGUAGE] // @noserver:auth
// What the phone shows on the 404: the brand, Open navigation, the controls and the home link.
const PHONE_CONTROLS = 3 + CONTROLS.length

test('the banner holds a link to the home page', async ({ page }) => {
  await page.goto(UNKNOWN)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expect(page.getByRole('banner')).toHaveCount(1)
  await expect(page.getByRole('banner').locator('a[href="/"]').first()).toBeVisible()
})

// @nosidenav-start
test('the Main navigation sits inside the banner', { tag: '@desktop' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  const hrefs = await nav.getByRole('link').evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  )
  expect(hrefs).toEqual(NAV_PATHS)
  await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/')
})
// @nosidenav-end

// @sidenav-start
test('the Main navigation sits beside main, outside the banner', { tag: '@desktop' }, async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(0)
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  const hrefs = await nav.getByRole('link').evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  )
  expect(hrefs).toEqual(NAV_PATHS)
})
// @sidenav-end

test('the banner holds its controls', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  for (const name of CONTROLS) {
    await expect(page.getByRole('banner').getByRole('button', { name, exact: true })).toBeVisible()
  }
})

// @server:auth-start
test('the account menu offers Login, Signup and the preference groups', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('banner').getByRole('button', { name: 'Account menu', exact: true }).click()

  const menu = page.getByRole('menu')
  await expect(menu.getByRole('menuitem', { name: 'Login' })).toHaveAttribute('href', '/auth/login')
  await expect(menu.getByRole('menuitem', { name: 'Signup' })).toHaveAttribute(
    'href',
    '/auth/signup',
  )
  for (const name of ['Theme', ...LANGUAGE]) {
    await expect(menu.getByRole('group', { name })).toBeVisible()
  }
  await expectNoAxeViolations(page)

  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
})
// @server:auth-end

// @noserver:auth-start
test('the Theme menu switches the theme', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('banner').getByRole('button', { name: 'Theme', exact: true }).click()

  const menu = page.getByRole('menu')
  await expect(menu.getByRole('menuitemradio')).toHaveText(['Light', 'Dark', 'System'])
  await expectNoAxeViolations(page)
  await menu.getByRole('menuitemradio', { name: 'Dark' }).click()

  await expect(menu).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
// @noserver:auth-end

test(
  'Open navigation opens the Navigation sheet, and choosing an entry closes it',
  { tag: '@phone' },
  async ({ page }) => {
    await page.goto(UNKNOWN)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // On a phone the navigation is off screen and out of the accessibility tree.
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

    await page.getByRole('banner').getByRole('button', { name: 'Open navigation' }).click()

    const sheet = page.getByRole('dialog', { name: 'Navigation' })
    await expect(sheet).toBeVisible()
    const links = sheet.getByRole('navigation', { name: 'Main' }).getByRole('link')
    const hrefs = await links.evaluateAll((items) => items.map((item) => item.getAttribute('href')))
    expect(hrefs).toEqual(NAV_PATHS)
    await expectNoAxeViolations(page)

    await links.first().click()
    await expect(sheet).toHaveCount(0)
    await expect.poll(() => new URL(page.url()).pathname).toBe(NAV_PATHS[0])
  },
)

test('the skip link is first in the tab order and moves focus to main', async ({ page }) => {
  await page.goto('/')
  // The app renders after the load event: Tab before that reaches nothing.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()

  await expectNoAxeViolations(page)
})

test('the skip link works on a nested screen too', async ({ page }) => {
  // The document has <base href="/">: a bare #main would resolve against it and leave the screen.
  await page.goto(UNKNOWN)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page.locator('main#main')).toBeFocused()
  expect(new URL(page.url()).pathname).toBe(UNKNOWN)
})

test('main reaches the bottom of the viewport on a short page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const gap = await page.evaluate(
    () =>
      window.innerHeight - (document.querySelector('main')?.getBoundingClientRect().bottom ?? 0),
  )
  expect(gap).toBeLessThanOrEqual(1)
})

test('the page has exactly one main, with the id the skip link points at', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.locator('main')).toHaveAttribute('id', 'main')
})

for (const path of ['/', UNKNOWN]) {
  test(`${path} has no horizontal overflow`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    await expectNoHorizontalOverflow(page)
    await expectNoAxeViolations(page)
  })
}

test('an unknown URL renders not-found inside main', async ({ page }) => {
  await page.goto(UNKNOWN)

  await expect(page.locator('main')).toHaveCount(1)
  await expect(
    page.getByRole('main').getByRole('heading', { level: 1, name: 'Page not found' }),
  ).toBeVisible()
})

// The 404 holds its link home and the banner's controls; the count is asserted so a screen that
// loses one does not pass on the rest.
test('the 404 and banner controls are 44 px touch targets', { tag: '@phone' }, async ({ page }) => {
  await page.goto(UNKNOWN)
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeVisible()

  await expectTouchTargets(page, 44, PHONE_CONTROLS)
  await expectNoAxeViolations(page)
})

// `data-density="compact"` is a generation setting; setting it here exercises the same CSS
// without a second build. Compact tightens spacing and never shrinks a touch target.
test(
  'compact density does not shrink a touch target on the phone project',
  { tag: '@phone' },
  async ({ page }) => {
    await page.goto(UNKNOWN)
    await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeVisible()
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })

    await expectTouchTargets(page, 44, PHONE_CONTROLS)
  },
)

test(
  'compact density tightens spacing and keeps the control on the desktop project',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto(UNKNOWN)
    const home = page.getByRole('link', { name: 'Back to the home page' })
    await expect(home).toBeVisible()

    const metrics = async () =>
      page.evaluate(() => {
        const container = document.querySelector('main#main app-page')
        return {
          fontSize: getComputedStyle(document.body).fontSize,
          pagePadding: container ? parseFloat(getComputedStyle(container).paddingBlockStart) : 0,
        }
      })
    const homeHeight = async () => (await home.boundingBox())?.height

    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-density')
    })
    const comfortable = { ...(await metrics()), homeHeight: await homeHeight() }
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
    })
    const compact = { ...(await metrics()), homeHeight: await homeHeight() }

    expect(comfortable.fontSize).toBe('16px')
    expect(compact.fontSize).toBe('14px')
    expect(comfortable.pagePadding).toBeGreaterThan(0)
    expect(compact.pagePadding).toBeLessThan(comfortable.pagePadding)
    // A desktop control keeps its 40 px height in both densities.
    expect(comfortable.homeHeight).toBe(40)
    expect(compact.homeHeight).toBe(40)

    await expectNoAxeViolations(page)
  },
)

// The no-flash theme script is a file because the deployed pages carry `script-src 'self'`. In
// container mode this is the nginx or server image's own answer; the local static server sets no
// CSP, so there the violation check passes trivially and the content type is what counts.
test('the theme script is served as JavaScript and the page raises no CSP violation', async ({
  page,
  request,
}) => {
  const response = await request.get('/theme-init.js')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/javascript/)

  // Beside the Worker the page's policy meta is enforced: a refused script also logs a console error. // @server:serverless
  const consoleErrors: string[] = [] // @server:serverless
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) }) // @server:serverless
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
  expect(consoleErrors.filter((text) => /content security policy/i.test(text))).toEqual([]) // @server:serverless
})
