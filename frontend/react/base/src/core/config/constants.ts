// Paths the guards, the API client and the user menu send a visitor to, and the one table of
// localStorage keys, so no file spells a key twice. The theme key is also read by
// public/theme-init.js before paint.
export const LOGIN_PATH = '/login' // @server:auth
export const SIGNUP_PATH = '/signup' // @server:auth
export const FORBIDDEN_PATH = '/forbidden' // @server:auth

export const STORAGE_KEYS = {
  theme: 'theme',
  sessionHint: 'session-hint', // @server:auth
} as const
