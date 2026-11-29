// One top-level route in `app/nav.ts`. It lives here, not in `app/`, so the menu in `layout/`
// can take the table as a prop.
export interface NavEntry {
  href: string
  label: string
}
