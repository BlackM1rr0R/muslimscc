// Admin paneli → Təhlükəsizlik (server/adminSecurity.js): fəaliyyət jurnalı, uğursuz girişlər,
// bloklananlar, panel sessiyaları. Hamısı authFetch ilə (cookie + X-Requested-With — CSRF).
import { authFetch } from './userSession'

const qs = (filters = {}) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filters)) if (v !== '' && v != null) p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** { page, actor, category, days, from, to, q } → { entries, page, pageSize, total, actors, categories } */
export const getAuditLog = (filters, signal) => authFetch(`/api/admin/audit${qs(filters)}`, { signal })
/** { page, days, q, known } → { entries, page, pageSize, total } */
export const getLoginFailures = (filters, signal) => authFetch(`/api/admin/security/failures${qs(filters)}`, { signal })
export const getBlocks = () => authFetch('/api/admin/security/blocks')
export const unblockEntry = (source, key) => authFetch('/api/admin/security/unblock', { method: 'POST', body: { source, key } })
export const getAdminSessions = () => authFetch('/api/admin/security/sessions')
export const revokeAdminSession = (userId, id, confirmCurrent = false) =>
  authFetch('/api/admin/security/sessions/revoke', { method: 'POST', body: confirmCurrent ? { userId, id, confirmCurrent: true } : { userId, id } })
export const revokeOtherAdminSessions = () => authFetch('/api/admin/security/sessions/revoke-others', { method: 'POST', body: {} })
