// Kviz bankı və dosta göndərilən keçid (components/quiz/quizBank.js, utils/quizLink.js, api/quizRoom.js)
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { QUESTIONS, QUIZ_CATEGORIES, pickQuestions, questionById, questionId } from '../../src/components/quiz/quizBank'
import { askHash, FRIEND_KEY, loadMine, parseQuizHash, replyHash, saveMine } from '../../src/utils/quizLink'
import { cleanCode, quizJoinLink, readQuizCode } from '../../src/api/quizRoom'
import { FQ, LQ, lqError } from '../../src/components/quiz/quizText'

const all = QUIZ_CATEGORIES.flatMap((k) => QUESTIONS[k])
describe('sual bankı', () => {
  it('açarlar təkrarsız, 7 simvol, geri tapılır; hər sualın 4 variantı var', () => {
    const ids = all.map(questionId)
    expect(new Set(ids).size).toBe(all.length)
    for (const [i, id] of ids.entries()) { expect(id).toMatch(/^[0-9a-z]{7}$/); expect(questionById(id)).toBe(all[i]) }
    for (const q of all) { expect(q.options).toHaveLength(4); expect(q.correct).toBeGreaterThanOrEqual(0); expect(q.correct).toBeLessThan(4) }
    expect(questionById('zzzzzzz')).toBeUndefined()
  })
  it('açar ingiliscə mətndən asılı deyil (əlavə dildə en yerində əvəz olunur)', () => {
    const q = all[0]
    expect(questionId({ ...q, q: { ...q.q, en: 'x' } })).toBe(questionId(q))
  })
  it('seçim: istənilən say, təkrarsız', () => {
    const p = pickQuestions('mixed', 20)
    expect(new Set(p).size).toBe(20)
    expect(pickQuestions('ibadah', 20)).toHaveLength(QUESTIONS.ibadah.length)
    expect(pickQuestions('yox', 5)).toEqual([])
  })
})

describe('keçid', () => {
  const ids = all.slice(0, 10).map(questionId)
  it('suallar: göndərənin cavabı və nəticəsi keçiddə yoxdur', () => {
    const h = askHash(ids)
    expect(h).toBe(`#f=1.${ids.join('')}`)
    expect(parseQuizHash(h)).toEqual({ kind: 'ask', ids })
  })
  it('cavab: boş cavab da saxlanır', () => {
    const a = [0, 1, 2, 3, null, 0, 1, 2, 3, 0]
    expect(parseQuizHash(replyHash(ids, a))).toEqual({ kind: 'reply', ids, answers: a })
  })
  it('pozuq keçidlər', () => {
    expect(parseQuizHash('')).toBeNull()
    expect(parseQuizHash('#main')).toBeNull()
    for (const h of ['#f=', '#f=1.', '#f=2.' + ids[0], '#f=1.abc', '#f=1.' + ids[0] + ids[0], '#f=1.' + '<script>', '#f=1.' + 'a'.repeat(7 * 21),
      `#fr=1.${ids[0]}`, `#fr=1.${ids[0]}.12`, `#fr=1.${ids[0]}.9`]) expect(parseQuizHash(h)).toEqual({ kind: 'bad' })
  })
  describe('öz cavabları (yalnız cihazda)', () => {
    beforeEach(() => { const m = {}; globalThis.localStorage = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v) } } })
    afterEach(() => { delete globalThis.localStorage })
    it('saxla / tap / 20 dəst həddi / pozuq yaddaş', () => {
      expect(loadMine(ids)).toBeNull()
      saveMine(ids, [1, null, 2])
      expect(loadMine(ids)).toEqual([1, null, 2, null, null, null, null, null, null, null])
      for (let i = 10; i < 32; i++) saveMine([questionId(all[i])], [0])
      expect(JSON.parse(localStorage.getItem(FRIEND_KEY))).toHaveLength(20)
      expect(loadMine(ids)).toBeNull()
      localStorage.setItem(FRIEND_KEY, '{"x":1}')
      expect(loadMine(ids)).toBeNull()
    })
  })
})

describe('canlı kviz — kod və yazılar', () => {
  it('kod: boşluq, ərəb rəqəmləri; keçid', () => {
    expect(cleanCode('12 34-567')).toBe('123456')
    expect(cleanCode('١٢٣٤٥٦')).toBe('123456')
    expect(readQuizCode(new URL(quizJoinLink('https://muslims.cc', '/live-quiz', '012345')).hash)).toBe('012345')
    expect(readQuizCode('#c=12')).toBe('')
  })
  it('beş dildə eyni açarlar', () => {
    for (const T of [LQ, FQ]) for (const l of ['en', 'ru', 'tr', 'ar']) expect(Object.keys(T[l]).sort()).toEqual(Object.keys(T.az).sort())
    expect(lqError({ status: 429 }, LQ.az)).toBe(LQ.az.err.rate)
    expect(lqError(new TypeError('x'), LQ.az)).toBe(LQ.az.err.net)
  })
})
