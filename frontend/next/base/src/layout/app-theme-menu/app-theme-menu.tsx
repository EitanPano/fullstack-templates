'use client'

import { Button } from '@/shared/components/button/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/components/dropdown-menu/dropdown-menu'
import { SunMoonIcon } from '@/shared/components/icons'
import { useAppTheme } from '@/shared/components/theme/theme'

const CHOICES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const

// The theme control in both forms: standalone (a `Theme` button and its menu, in a header without
// auth) and, with `items`, the labelled group inside another menu (the user menu). `theme` is
// undefined until the provider has mounted, which reads as System, the provider's own default.
export function AppThemeMenu({ items = false }: { items?: boolean }) {
  const { theme, setTheme } = useAppTheme()
  const group = (
    <>
      <DropdownMenuLabel>Theme</DropdownMenuLabel>
      <DropdownMenuRadioGroup aria-label="Theme" value={theme ?? 'system'} onValueChange={setTheme}>
        {CHOICES.map((choice) => (
          <DropdownMenuRadioItem key={choice.value} value={choice.value}>
            {choice.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
  if (items) return group
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme">
          <SunMoonIcon aria-hidden="true" className="icon" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{group}</DropdownMenuContent>
    </DropdownMenu>
  )
}
