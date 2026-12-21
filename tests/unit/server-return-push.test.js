// Server: "Qaldığın yerdən davam et" — könüllü qayıdış bildirişi (server/returnPush.js)
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const R = require('../../server/returnPush.js')

let dir
afterEach(() => { if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
const EP = 'https://fcm.googleapis.com/fcm/send/x'
const add = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)

describe('qaydalar (saf)', () => {
  it('normBack: yalnız mövcud tarix; true / false / səhv — sönülü', () => {
    expect(R.normBack('2026-12-01')).toBe('2026-12-01')
    for (const v of [undefined, null, true, false, '', '2026-02-31', '2026-12-01T10:00']) expect(R.normBack(v)).toBeNull()
  })
  it('isAway: 7 gün; isSendTime: yalnız yerli 11-ci saat', () => {
    expect(R.isAway('2026-12-01', '2026-12-07')).toBe(false)
    expect(R.isAway('2026-12-01', '2026-12-08')).toBe(true)
    expect(R.isAway(null, '2026-12-08')).toBe(false)
    expect(['10:59', '11:00', '11:59', '12:00', '23:11', '03:11', ''].map(R.isSendTime)).toEqual([false, true, true, false, false, false, false])
  })
  it('mətn neytraldır, ünvan ana səhifədir; tanınmayan dil — az', () => {
    expect(R.buildReturnMessage('ru').data.url).toBe('/ru')
    expect(R.buildReturnMessage('xx').data.url).toBe('/')
    for (const l of ['az', 'en', 'ru', 'ar', 'tr']) {
      const m = R.buildReturnMessage(l)
      expect(m.notification.title && m.notification.body).toBeTruthy()
      expect(`${m.notification.title} ${m.notification.body}`).not.toMatch(/darıx|miss you|streak|скуч|özled|unut|günah/i)
    }
  })
})

describe('claim', () => {
  it('həftədə ən çoxu bir; 3 cavabsızdan sonra susur; sayt açılanda say sıfırlanır', () => {
    const p = R.createReturnPush(openDb(':memory:'))
    const seen = '2026-11-01'
    const sent = []
    for (let i = 0; i < 90; i++) if (p.claim(EP, seen, add(seen, i))) sent.push(i)
    expect(sent).toEqual([7, 14, 21])
    // yenidən açılıb, sonra yenə 7 gün yoxdur
    const s2 = add(seen, 90)
    const sent2 = []
    for (let i = 0; i < 60; i++) if (p.claim(EP, s2, add(s2, i))) sent2.push(i)
    expect(sent2).toEqual([7, 14, 21])
  })
  it('iki proses (köhnə + yeni api) eyni bazada: yalnız biri göndərir', () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-return-'))
    const a = openDb(path.join(dir, 'c.db')), b = openDb(path.join(dir, 'c.db'))
    const pa = R.createReturnPush(a), pb = R.createReturnPush(b)
    expect(pa.claim(EP, '2026-12-01', '2026-12-08')).toBe(true)
    expect(pb.claim(EP, '2026-12-01', '2026-12-08')).toBe(false)
    expect(pb.claim(EP, '2026-12-01', '2026-12-15')).toBe(true)
    expect(pa.claim(EP, '2026-12-01', '2026-12-15')).toBe(false)
    a.close(); b.close()
  })
  it('bazada endpoint açıq saxlanılmır; seçim söndürülübsə və ya abunəlik yoxdursa qeyd silinir', () => {
    const db = openDb(':memory:')
    const p = R.createReturnPush(db)
    p.claim(EP, '2026-12-01', '2026-12-08')
    p.claim(`${EP}2`, '2026-12-01', '2026-12-08')
    const rows = () => db.raw.prepare('SELECT * FROM return_push').all()
    expect(JSON.stringify(rows())).not.toContain('fcm')
    expect(p.purge([{ id: EP, back: '2026-12-01' }, { id: `${EP}2`, back: false }])).toBe(1)
    expect(rows()).toHaveLength(1)
    expect(p.purge([])).toBe(1)
  })
})

describe('run', () => {
  const now = { hhmm: '11:20', dateKey: '2026-12-21' }
  const entries = [
    { id: 'a', lang: 'az', back: '2026-12-10' },   // 11 gün — gedir
    { id: 'b', lang: 'en', back: '2026-12-18' },   // 3 gün — yox
    { id: 'c', lang: 'az', back: null },           // seçim sönülü
    { id: 'd', lang: 'ru', back: '2026-12-01' },   // keşdə köhnə, amma indicə açıb
  ]
  const fresh = (id) => ({ a: '2026-12-10', b: '2026-12-18', c: false, d: '2026-12-21' })[id]
  it('yalnız seçimi açıq və uzaqda olana, dil üzrə; eyni saatda təkrar yox; vaxtdan kənar yox', async () => {
    const p = R.createReturnPush(openDb(':memory:'))
    const out = []
    const deliver = async (list, msg) => { out.push([list.map((e) => e.id), msg.data.url]) }
    expect(await p.run(entries, { ...now, hhmm: '10:59' }, { fresh, deliver })).toBe(0)
    expect(await p.run(entries, { ...now, hhmm: '23:00' }, { fresh, deliver })).toBe(0)
    expect(await p.run(entries, now, { fresh, deliver })).toBe(1)
    expect(await p.run(entries, now, { fresh, deliver })).toBe(0)
    expect(out).toEqual([[['a'], '/']])
  })
})
