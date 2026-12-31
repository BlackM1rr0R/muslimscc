// ═══════════════════════════════════════════════════════════
// Sübh yoldaşı — klient (server/fajrBuddy.js, /fajr-buddy). Gizli keçid: /fajr-buddy#t=<token> —
// token yalnız URL fraqmentindədir, serverə POST gövdəsində gedir.
// ═══════════════════════════════════════════════════════════
import { authFetch, AuthError } from './userSession'

export { AuthError }

const B = '/api/fajr-buddy'
export const getFajrBuddy = () => authFetch(B)
export const inviteFajrBuddy = (lang) => authFetch(`${B}/invite`, { method: 'POST', body: { consent: true, lang } })
export const acceptFajrBuddy = (token, lang) => authFetch(`${B}/accept`, { method: 'POST', body: { token, consent: true, lang } })
export const upFajrBuddy = () => authFetch(`${B}/up`, { method: 'POST', body: {} })
export const pauseFajrBuddy = (paused) => authFetch(`${B}/pause`, { method: 'PUT', body: { paused } })
export const leaveFajrBuddy = () => authFetch(B, { method: 'DELETE' })

export const buddyLink = (origin, path, token) => `${origin}${path}#t=${token}`
/** '#t=<token>' → token | '' */
export const parseBuddyHash = (hash) => (/(?:^#|&)t=([A-Za-z0-9_-]{43})(?:&|$)/.exec(String(hash || '')) || [])[1] || ''
