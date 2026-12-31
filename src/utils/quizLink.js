// ═══════════════════════════════════════════════════════
// Dosta göndərilən kviz — hər şey keçidin fraqmentindədir (serverə getmir, heç yerdə saxlanmır)
//
//   #f=1.<açarlar>             suallar (hər açar 7 simvol — components/quiz/quizBank.js → questionId)
//   #fr=1.<açarlar>.<cavablar> dostun cavabları (hər sual bir simvol: 0–3; '-' — cavab yoxdur)
// Göndərənin öz cavabları yalnız onun cihazındadır (localStorage 'quiz_friend_v1', son 20 dəst) — dost cavabını
// geri göndərsə, yan-yana göstərmək üçün. Ad, xal və reytinq yoxdur.
// tests/unit/quiz-link.test.js
// ═══════════════════════════════════════════════════════
const LEN = 7
const MAX = 20
export const FRIEND_KEY = 'quiz_friend_v1'
const ID_BLOCK = new RegExp(`^(?:[0-9a-z]{${LEN}}){1,${MAX}}$`)

const ANS = (a) => (Number.isInteger(a) && a >= 0 && a <= 3 ? String(a) : '-')
export const askHash = (ids) => `#f=1.${ids.join('')}`
export const replyHash = (ids, answers) => `#fr=1.${ids.join('')}.${ids.map((_, i) => ANS(answers[i])).join('')}`

/** Fraqment → { kind: 'ask'|'reply', ids, answers? } | { kind: 'bad' } | null (kviz keçidi deyil) */
export function parseQuizHash(hash) {
  const m = /^#(f|fr)=(.*)$/.exec(String(hash || ''))
  if (!m) return null
  const [v, block = '', ans = ''] = m[2].split('.')
  if (v !== '1' || !ID_BLOCK.test(block)) return { kind: 'bad' }
  const ids = block.match(new RegExp(`.{${LEN}}`, 'g'))
  if (new Set(ids).size !== ids.length) return { kind: 'bad' }
  if (m[1] === 'f') return { kind: 'ask', ids }
  if (!/^[0-3-]+$/.test(ans) || ans.length !== ids.length) return { kind: 'bad' }
  return { kind: 'reply', ids, answers: [...ans].map((c) => (c === '-' ? null : Number(c))) }
}

const read = () => {
  try { const v = JSON.parse(localStorage.getItem(FRIEND_KEY)); return Array.isArray(v) ? v.filter((x) => x && typeof x.k === 'string' && typeof x.a === 'string') : [] } catch { return [] }
}
/** Öz cavablarını yadda saxla (eyni suallar — üstünə yazılır) */
export function saveMine(ids, answers) {
  const k = ids.join('')
  const list = [{ k, a: ids.map((_, i) => ANS(answers[i])).join('') }, ...read().filter((x) => x.k !== k)].slice(0, MAX)
  try { localStorage.setItem(FRIEND_KEY, JSON.stringify(list)) } catch { /* yaddaş bağlıdır */ }
}
export function loadMine(ids) {
  const x = read().find((q) => q.k === ids.join(''))
  return x && x.a.length === ids.length ? [...x.a].map((c) => (/[0-3]/.test(c) ? Number(c) : null)) : null
}
