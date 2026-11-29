'use client'

import { Toaster as Sonner, toast } from 'sonner'

import './toaster.scss'

// The one file that imports the toast library: the toaster, in the theme it is given, and the
// function that shows a toast. `layout/app-toast-host` mounts it once; its look is in toaster.scss.
export function Toaster({ theme = 'system' }: { theme?: string }) {
  return <Sonner theme={theme === 'light' || theme === 'dark' ? theme : 'system'} className="toaster" />
}

// Shows an error toast. Call it from a Client Component.
export function toastError(message: string) {
  toast.error(message)
}
