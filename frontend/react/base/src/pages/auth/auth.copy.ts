// Copy for each outcome, keyed by the envelope's `code` (services/call.ts has the defaults). A
// wrong password and an unknown email are the same 401, by design of the API.
export const LOGIN_COPY = {
  unauthenticated: 'Email or password is wrong.',
  forbidden: 'This account is blocked. Contact support.',
  rate_limited: 'Too many login attempts. Wait a few minutes and try again.',
}

export const SIGNUP_COPY = {
  conflict: 'That email is already registered. Use Login instead.',
  rate_limited: 'Too many signup attempts. Wait a few minutes and try again.',
}
