// The one layout every page shares: the frame in order (skip link, header, the page's one main, the
// toast region; no footer) and the theme script as a file. The layout is the template's own glue,
// so it is rendered once through Astro's container.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'

import BaseLayout from '../../src/layouts/base-layout.astro'

let html = ''
beforeAll(async () => {
  const container = await AstroContainer.create()
  html = await container.renderToString(BaseLayout, {
    props: { title: 'About us', description: 'What we do.' },
    slots: { default: '<h1>Inside</h1>' },
  })
})

describe('base layout', () => {
  it('puts the skip link before main and points it at main', () => {
    const skip = html.indexOf('class="skip-link"')
    expect(skip).toBeGreaterThan(-1)
    expect(skip).toBeLessThan(html.indexOf('<main'))
    expect(html).toContain('href="#main"')
  })

  it('has exactly one main with the id the skip link targets, holding the slot', () => {
    expect(html.match(/<main\b/g)).toHaveLength(1)
    expect(html).toMatch(/<main[^>]*id="main"/)
    expect(html).toMatch(/<main[^>]*>[\s\S]*<h1>Inside<\/h1>[\s\S]*<\/main>/)
  })

  it('sets the title and the description', () => {
    expect(html).toContain('<title>About us</title>')
    expect(html).toContain('<meta name="description" content="What we do."')
  })

  it('loads the theme script as a file, first, and no other classic script', () => {
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((match) => match[1] ?? '')
    expect(scripts[0]).toMatch(/src="\/theme-init\.js"/)
    // The header's behaviour is Astro's bundled module scripts (hashed into the policy).
    for (const attrs of scripts.slice(1)) expect(attrs).toContain('type="module"')
  })

  it('declares the language and the density on the root element', () => {
    expect(html).toMatch(/<html[^>]*lang="en"/)
    expect(html).toMatch(/<html[^>]*data-density="(comfortable|compact)"/)
  })

  it('renders the frame in order: skip link, header, main, toast region, and no footer', () => {
    const order = ['class="skip-link"', '<header', '<main', 'data-toast-region'].map((mark) =>
      html.indexOf(mark),
    )
    expect(order.every((at) => at > -1)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(html.match(/<header\b/g)).toHaveLength(1)
    expect(html).not.toMatch(/<footer\b/)
  })

  it('puts the main navigation inside the header, from the nav table', () => {
    const header = /<header\b[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
    expect(header).toMatch(/<nav[^>]*aria-label="Main"/)
    expect(header).toMatch(/<a[^>]*href="\/"/)
  })
})
