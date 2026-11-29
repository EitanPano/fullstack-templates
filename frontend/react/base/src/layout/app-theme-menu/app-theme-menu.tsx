import { useId } from 'react'

import { toTheme } from '@/core/theme/theme'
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
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectTheme, themeChanged } from '@/store/theme.slice'

const CHOICES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const

// The theme group: a label and the three choices as radio items, for any open menu. The listener
// behind the slice writes data-theme and the stored choice.
function ThemeItems() {
  const theme = useAppSelector(selectTheme)
  const dispatch = useAppDispatch()
  const label = useId()

  return (
    <>
      <DropdownMenuLabel id={label}>Theme</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        aria-labelledby={label}
        value={theme}
        onValueChange={(value) => {
          dispatch(themeChanged(toTheme(value)))
        }}
      >
        {CHOICES.map((choice) => (
          <DropdownMenuRadioItem key={choice.value} value={choice.value}>
            {choice.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}

// One control, two forms. `standalone` is the header's button named Theme with its own menu
// (the header without auth); without it, the group renders as items of the user menu.
export function AppThemeMenu({ standalone = false }: { standalone?: boolean }) {
  if (!standalone) return <ThemeItems />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme">
          <SunMoonIcon aria-hidden="true" className="icon" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ThemeItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
