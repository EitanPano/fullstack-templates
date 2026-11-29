import { screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { renderWithApp } from '@/testing/render'
import { Page } from '@/testing/stubs'

import DropdownMenu from './dropdown-menu.vue'
import DropdownMenuItem from './dropdown-menu-item.vue'
import DropdownMenuLabel from './dropdown-menu-label.vue'
import DropdownMenuRadioGroup from './dropdown-menu-radio-group.vue'
import DropdownMenuRadioItem from './dropdown-menu-radio-item.vue'
import DropdownMenuSeparator from './dropdown-menu-separator.vue'

const routes = [
  { path: '/', component: Page },
  { path: '/elsewhere', component: Page },
]

// A menu with each kind of child: a label, a link item, an action item, a separator and a radio
// group bound to a ref the test reads.
function host(onSelect = vi.fn()) {
  const size = ref('md')
  const Host = defineComponent({
    setup: () => () =>
      h(
        DropdownMenu,
        { label: 'Options', class: 'from-caller' },
        {
          trigger: () => h('span', 'O'),
          default: () => [
            h(DropdownMenuLabel, () => 'ada@example.com'),
            h(DropdownMenuItem, { to: '/elsewhere' }, () => 'Elsewhere'),
            h(DropdownMenuItem, { onSelect }, () => 'Do it'),
            h(DropdownMenuSeparator),
            h(
              DropdownMenuRadioGroup,
              {
                label: 'Size',
                modelValue: size.value,
                'onUpdate:modelValue': (value: string) => {
                  size.value = value
                },
              },
              () => [
                h(DropdownMenuRadioItem, { value: 'sm' }, () => 'Small'),
                h(DropdownMenuRadioItem, { value: 'md' }, () => 'Medium'),
              ],
            ),
          ],
        },
      ),
  })
  return { Host, size, onSelect }
}

describe('DropdownMenu', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is a closed icon button named by its label, with the class it was given', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { Host } = host()
    await renderWithApp(Host, { routes })

    const trigger = screen.getByRole('button', { name: 'Options' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveClass('dropdown-menu__trigger', 'from-caller')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(warn).not.toHaveBeenCalled()
  })

  it('opens a menu with the label, the items and a named radio group', async () => {
    const { Host } = host()
    await renderWithApp(Host, { routes })

    await userEvent.click(screen.getByRole('button', { name: 'Options' }))

    const menu = await screen.findByRole('menu')
    expect(within(menu).getByText('ada@example.com')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Elsewhere' })).toHaveAttribute(
      'href',
      '/elsewhere',
    )
    expect(within(menu).getByRole('separator')).toBeInTheDocument()
    const group = within(menu).getByRole('group', { name: 'Size' })
    expect(within(group).getByRole('menuitemradio', { name: 'Medium' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(within(group).getByRole('menuitemradio', { name: 'Small' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('emits select from an action item and closes', async () => {
    const { Host, onSelect } = host()
    await renderWithApp(Host, { routes })
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))

    await userEvent.click(await screen.findByRole('menuitem', { name: 'Do it' }))

    expect(onSelect).toHaveBeenCalledOnce()
    await vi.waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull()
    })
  })

  it('follows a link item through the router', async () => {
    const { Host } = host()
    const { router } = await renderWithApp(Host, { routes })
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))

    await userEvent.click(await screen.findByRole('menuitem', { name: 'Elsewhere' }))

    await expect.poll(() => router.currentRoute.value.path).toBe('/elsewhere')
    await vi.waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull()
    })
  })

  it('closes on a click outside it', async () => {
    const { Host } = host()
    await renderWithApp(Host, { routes })
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))
    await screen.findByRole('menu')

    // The open menu is modal: the page under it takes no pointer events, as in a browser.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(document.body)

    await vi.waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull()
    })
  })

  it('writes the chosen radio item to the model', async () => {
    const { Host, size } = host()
    await renderWithApp(Host, { routes })
    await userEvent.click(screen.getByRole('button', { name: 'Options' }))

    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Small' }))

    expect(size.value).toBe('sm')
  })

  it('closes on Escape and hands focus back to the trigger', async () => {
    const { Host } = host()
    await renderWithApp(Host, { routes })
    const trigger = screen.getByRole('button', { name: 'Options' })
    await userEvent.click(trigger)
    await screen.findByRole('menu')

    await userEvent.keyboard('{Escape}')

    await vi.waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull()
    })
    expect(trigger).toHaveFocus()
  })
})
