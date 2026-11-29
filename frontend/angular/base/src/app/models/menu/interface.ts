import type { MenuItem } from './type'

// A run of menu rows. With `labelKey` (a key of the copy table) the rows are a named group, read
// out as "Theme" or "Language"; without it they are a plain section.
export interface MenuGroup {
  labelKey?: string
  items: readonly MenuItem[]
}
