// The site frame's header and its menu, rendered through Astro's container: the brand link home
// first, the main navigation from the nav table it is given with the current entry marked, the
// theme control, and the phone's open button and sheet holding the same menu. The brand's words
// and styles are the product's (ADR 0010 R20): nothing here reads them.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'

import AppHeader from '../../src/components/app-header/app-header.astro'
import AppMenu from '../../src/components/app-menu/app-menu.astro'

const NAV = [
  { path: '/', label: 'Home' },
  { path: '/about', label: 'About' },
]

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const links = (html: string) =>
  [...html.matchAll(/<a\b([^>]*)>\s*([^<]*?)\s*<\/a>/g)].map((match) => ({
    attrs: match[1] ?? '',
    text: match[2] ?? '',
  }))

describe('app-menu', () => {
  const menu = (current: string) =>
    container.renderToString(AppMenu, { props: { entries: NAV, current } })

  it('is the navigation named Main with one link per nav entry', async () => {
    const html = await menu('/')
    expect(html).toMatch(/<nav[^>]*aria-label="Main"/)
    expect(links(html).map((link) => link.text)).toEqual(['Home', 'About'])
    expect(links(html).map((link) => /href="([^"]*)"/.exec(link.attrs)?.[1])).toEqual([
      '/',
      '/about',
    ])
  })

  it('marks the current entry, and only it, with aria-current="page"', async () => {
    for (const current of ['/about', '/about.html', '/about/']) {
      const marked = links(await menu(current)).filter((link) =>
        link.attrs.includes('aria-current="page"'),
      )
      expect(
        marked.map((link) => link.text),
        current,
      ).toEqual(['About'])
    }
  })

  it('marks no entry on a page outside the table', async () => {
    expect(await menu('/404')).not.toContain('aria-current')
  })
})

describe('app-header', () => {
  let html = ''
  beforeAll(async () => {
    html = await container.renderToString(AppHeader, { props: { nav: NAV, current: '/' } })
  })

  it('is one header whose first element is a link home', () => {
    expect(html.match(/<header\b/g)).toHaveLength(1)
    const first = /<header[^>]*>\s*<a\b([^>]*)>/.exec(html)
    expect(first?.[1]).toMatch(/href="\/"/)
  })

  it('holds the main navigation, then the controls: Open navigation and Theme', () => {
    const nav = html.indexOf('aria-label="Main"')
    const open = html.indexOf('aria-label="Open navigation"')
    const theme = html.indexOf('aria-label="Theme"')
    expect(nav).toBeGreaterThan(-1)
    expect(open).toBeGreaterThan(nav)
    expect(theme).toBeGreaterThan(open)
    expect(html).toMatch(/<button[^>]*aria-label="Open navigation"/)
  })

  it('has the sheet: a dialog named Navigation holding the same menu and a close button', () => {
    const sheet = /<dialog[^>]*aria-label="Navigation"[^>]*>([\s\S]*?)<\/dialog>/.exec(html)
    expect(sheet).not.toBeNull()
    const inside = sheet?.[1] ?? ''
    expect(inside).toMatch(/<nav[^>]*aria-label="Main"/)
    expect(links(inside).map((link) => link.text)).toEqual(['Home', 'About'])
    expect(inside).toMatch(/<button[^>]*aria-label="Close navigation"/)
  })

  it('marks the current entry in the bar and in the sheet', () => {
    expect(html.match(/aria-current="page"/g)).toHaveLength(2)
  })
})
