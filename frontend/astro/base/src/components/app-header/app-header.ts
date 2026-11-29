// app-header.ts belongs: the behaviour of app-header.astro's navigation sheet: the open button
// shows it as a modal dialog (focus moves in, Escape closes, focus returns), the close button, a
// click on the backdrop and choosing an entry close it.
// It does not belong: the markup (app-header.astro) or the theme menu (components/ui/theme-menu).

// Wires every `[data-app-header-sheet]` under `root`; returns the sheets it wired.
export function initAppHeader(root: ParentNode = document): HTMLDialogElement[] {
  const sheets = [...root.querySelectorAll<HTMLDialogElement>('[data-app-header-sheet]')]
  for (const sheet of sheets) {
    const header = sheet.closest('header') ?? root
    const close = () => {
      if (sheet.open) sheet.close()
    }
    header.querySelector('[data-app-header-open]')?.addEventListener('click', () => {
      if (!sheet.open) sheet.showModal()
    })
    sheet.querySelector('[data-app-header-close]')?.addEventListener('click', close)
    // Choosing an entry closes the sheet; the link then navigates.
    for (const link of sheet.querySelectorAll('a[href]')) link.addEventListener('click', close)
    sheet.addEventListener('click', (event) => {
      if (event.target === sheet) close()
    })
  }
  return sheets
}
