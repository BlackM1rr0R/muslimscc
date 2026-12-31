// ═══════════════════════════════════════════════════════════
// "Canlı kviz" — klient (server/quizRoom.js)
// Yaratma girişlidir (cookie); şagirdin qoşulması, bileti və cavabı — iştirakçı sirri ilə, hesabsız və adsız.
// Bu vərəqdəki iştirak — sessionStorage "mcc_quiz_room" (vərəq bağlananda silinir: ortaq telefonda iz qalmır).
// Müəllim vərəqi bağlayıbsa, otağı hesabı ilə geri alır (reclaim).
// ═══════════════════════════════════════════════════════════
import { authFetch } from './userSession'

const base = '/api/quiz-rooms'
const at = (id) => `${base}/${encodeURIComponent(id)}`
export const createQuizRoom = (questions) => authFetch(`${base}/rooms`, { method: 'POST', body: { questions } })
export const myQuizRooms = () => authFetch(`${base}/mine`)
export const reclaimQuizRoom = (id) => authFetch(`${base}/rooms/${encodeURIComponent(id)}/reclaim`, { method: 'POST', body: {} })
export const joinQuizRoom = (code) => authFetch(`${base}/join`, { method: 'POST', body: { code } })
export const quizTicket = (s) => authFetch(`${at(s.room)}/ticket`, { method: 'POST', body: { pid: s.pid, secret: s.secret } }).then((r) => r.ticket)
export const quizAction = (s, body) => authFetch(`${at(s.room)}/action`, { method: 'POST', body: { ...body, pid: s.pid, secret: s.secret } })
export const quizEventsUrl = (room, ticket) => `${at(room)}/events?t=${encodeURIComponent(ticket)}`

const KEY = 'mcc_quiz_room'
export function loadQuizSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY))
    return s && [s.room, s.pid, s.secret].every((x) => typeof x === 'string' && x) ? s : null
  } catch { return null }
}
export function saveQuizSession(s) {
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s))
    else sessionStorage.removeItem(KEY)
  } catch { /* yaddaş bağlıdır */ }
}

/** Yazılan kod → 6 rəqəm (boşluq, tire və ərəb/fars rəqəmləri də qəbul olunur) */
export const cleanCode = (v) => String(v || '')
  .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0)
  .replace(/\D/g, '').slice(0, 6)
/** /live-quiz#c=123456 — kod fraqmentdədir (nginx loguna və Referer-ə düşmür) */
export const quizJoinLink = (origin, path, code) => `${origin}${path}#c=${code}`
export function readQuizCode(hash) {
  const m = /(?:^#|&)c=(\d{6})(?:&|$)/.exec(String(hash || ''))
  return m ? m[1] : ''
}
