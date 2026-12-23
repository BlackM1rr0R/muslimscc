// Məscid stikeri (utils/mosqueSticker): ünvan, src oxuma/silmə, Web NFC dəstəyi, xəta növləri,
// vəziyyət maşını, yazma (bir URL qeydi, makeReadOnly yoxdur); canonical sorğusuzdur
import { describe, it, expect } from 'vitest'
import {
  stickerUrl, parseStickerSrc, withoutSrc, nfcSupport, nfcErrorKind, nfcReducer, NFC_INITIAL, writeSticker,
} from '../../src/utils/mosqueSticker.js'
import { urlFor } from '../../src/seo/routes.js'
import { parseMosqueId, parseConfig } from '../../src/utils/iqamah.js'

const O = 'https://muslims.cc'

describe('stiker ünvanı', () => {
  it('məscid ekranına aparır: m, city, src; dil prefiksi', () => {
    expect(stickerUrl({ origin: O, lang: 'az', mosqueId: 'w123', city: 'Baku', src: 'nfc' }))
      .toBe('https://muslims.cc/mosque-tv?m=w123&city=Baku&src=nfc')
    expect(stickerUrl({ origin: `${O}/`, lang: 'en', mosqueId: 'n5', city: 'New York', src: 'qr' }))
      .toBe('https://muslims.cc/en/mosque-tv?m=n5&city=New+York&src=qr')
  })
  it('məscid ekranı ünvanı düzgün oxuyur (id + şəhər)', () => {
    const u = new URL(stickerUrl({ origin: O, lang: 'ru', mosqueId: 'r77', city: 'Saint Petersburg', src: 'nfc' }))
    expect(parseMosqueId(u.search)).toBe('r77')
    expect(parseConfig(u.search).city).toBe('Saint Petersburg')
    expect(parseStickerSrc(u.search)).toBe('nfc')
  })
  it('yanlış id → boş; yanlış şəhər və src yazılmır', () => {
    expect(stickerUrl({ origin: O, lang: 'az', mosqueId: 'w1/../x', city: 'Baku', src: 'nfc' })).toBe('')
    expect(stickerUrl({ origin: O, lang: 'az', mosqueId: '', src: 'nfc' })).toBe('')
    expect(stickerUrl({ origin: O, lang: 'az', mosqueId: 'w1', city: '<x>', src: 'evil' })).toBe('https://muslims.cc/mosque-tv?m=w1')
  })
  it('NTAG213 (144 bayt) üçün kifayət qədər qısadır', () => {
    const u = stickerUrl({ origin: O, lang: 'tr', mosqueId: 'w123456789012', city: 'Kuala Lumpur', src: 'nfc' })
    expect(new TextEncoder().encode(u).length).toBeLessThan(120)
  })
  it('canonical sorğusuzdur — ?src=nfc ikinci canonical yaratmır', () => {
    expect(urlFor('mosquetv', 'az')).toBe('https://muslims.cc/mosque-tv')
    expect(urlFor('mosquetv', 'en')).not.toContain('?')
  })
})

describe('src parametri', () => {
  it('yalnız nfc | qr qəbul olunur', () => {
    expect(parseStickerSrc('?m=w1&src=nfc')).toBe('nfc')
    expect(parseStickerSrc('src=qr')).toBe('qr')
    expect(parseStickerSrc(new URLSearchParams('src=qr'))).toBe('qr')
    expect(parseStickerSrc('?src=ad')).toBe(null)
    expect(parseStickerSrc('')).toBe(null)
    expect(parseStickerSrc(undefined)).toBe(null)
  })
  it('withoutSrc qalan ayarları saxlayır', () => {
    expect(withoutSrc('?m=w1&city=Baku&src=nfc')).toBe('?m=w1&city=Baku')
    expect(withoutSrc('?src=qr')).toBe('')
    expect(withoutSrc('?m=w1&iq=20,10,10,5,10&src=nfc')).toBe('?m=w1&iq=20,10,10,5,10')
    expect(withoutSrc('?m=w1')).toBe('?m=w1')
    expect(withoutSrc('')).toBe('')
  })
})

describe('Web NFC dəstəyi', () => {
  it('NDEFReader + təhlükəsiz kontekst → ok, qalanı → none', () => {
    function NDEFReader() {}
    expect(nfcSupport({ NDEFReader, isSecureContext: true })).toBe('ok')
    expect(nfcSupport({ NDEFReader })).toBe('ok')
    expect(nfcSupport({ NDEFReader, isSecureContext: false })).toBe('none')
    expect(nfcSupport({ isSecureContext: true })).toBe('none')
    expect(nfcSupport({ NDEFReader: {} })).toBe('none')
    expect(nfcSupport(null)).toBe('none')
  })
  it('xəta adları → növ', () => {
    const e = (name) => Object.assign(new Error('x'), { name })
    expect(nfcErrorKind(e('NotAllowedError'))).toBe('denied')
    expect(nfcErrorKind(e('NotReadableError'))).toBe('off')
    expect(nfcErrorKind(e('NotSupportedError'))).toBe('incompatible')
    expect(nfcErrorKind(e('NetworkError'))).toBe('io')
    expect(nfcErrorKind(e('AbortError'))).toBe('aborted')
    expect(nfcErrorKind(e('TypeError'))).toBe('other')
    expect(nfcErrorKind(null)).toBe('other')
  })
})

describe('vəziyyət maşını', () => {
  const run = (...actions) => actions.reduce(nfcReducer, NFC_INITIAL)
  it('yoxlanana qədər heç nə başlamır; dəstək yoxdursa unsupported qalır', () => {
    expect(run({ type: 'start' })).toEqual({ s: 'checking', err: null })
    expect(run({ type: 'detect', support: 'none' }, { type: 'start' }, { type: 'done' })).toEqual({ s: 'unsupported', err: null })
  })
  it('idle → waiting → written → reset', () => {
    const ok = { type: 'detect', support: 'ok' }
    expect(run(ok)).toEqual({ s: 'idle', err: null })
    expect(run(ok, { type: 'start' })).toEqual({ s: 'waiting', err: null })
    expect(run(ok, { type: 'start' }, { type: 'done' })).toEqual({ s: 'written', err: null })
    expect(run(ok, { type: 'start' }, { type: 'done' }, { type: 'reset' })).toEqual({ s: 'idle', err: null })
  })
  it('xəta, ləğv; gözləmədən kənar hadisələr nəzərə alınmır', () => {
    const ok = { type: 'detect', support: 'ok' }
    expect(run(ok, { type: 'start' }, { type: 'fail', kind: 'io' })).toEqual({ s: 'error', err: 'io' })
    expect(run(ok, { type: 'start' }, { type: 'fail' })).toEqual({ s: 'error', err: 'other' })
    expect(run(ok, { type: 'start' }, { type: 'fail', kind: 'aborted' })).toEqual({ s: 'idle', err: null })
    expect(run(ok, { type: 'start' }, { type: 'cancel' })).toEqual({ s: 'idle', err: null })
    // ləğvdən sonra gecikmiş "done" — yazıldı demir
    expect(run(ok, { type: 'start' }, { type: 'cancel' }, { type: 'done' })).toEqual({ s: 'idle', err: null })
    expect(run(ok, { type: 'done' })).toEqual({ s: 'idle', err: null })
    expect(run(ok, { type: 'fail', kind: 'io' })).toEqual({ s: 'idle', err: null })
    expect(run(ok, { type: 'nope' })).toEqual({ s: 'idle', err: null })
  })
})

describe('stikerə yazma', () => {
  it('bir URL qeydi, overwrite; makeReadOnly çağırılmır', async () => {
    const calls = []
    class FakeNDEF {
      write(msg, opts) { calls.push(['write', msg, opts]); return Promise.resolve() }
      makeReadOnly() { calls.push(['makeReadOnly']); return Promise.resolve() }
    }
    const ac = new AbortController()
    await writeSticker('https://muslims.cc/mosque-tv?m=w1&src=nfc', { NDEF: FakeNDEF, signal: ac.signal })
    expect(calls).toHaveLength(1)
    expect(calls[0][1]).toEqual({ records: [{ recordType: 'url', data: 'https://muslims.cc/mosque-tv?m=w1&src=nfc' }] })
    expect(calls[0][2]).toEqual({ overwrite: true, signal: ac.signal })
  })
  it('NDEFReader yoxdursa NotSupportedError; yazma xətası ötürülür', async () => {
    await expect(writeSticker('x', { NDEF: undefined })).rejects.toMatchObject({ name: 'NotSupportedError' })
    class Bad { write() { return Promise.reject(Object.assign(new Error('lost'), { name: 'NetworkError' })) } }
    await expect(writeSticker('x', { NDEF: Bad })).rejects.toMatchObject({ name: 'NetworkError' })
  })
})
