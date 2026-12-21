// Google Play tətbiqi (TWA): scripts/assetlinks.mjs, twa/twa-manifest.json və site.webmanifest-in uyğunluğu.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { buildAssetLinks, parseFingerprints } from '../../scripts/assetlinks.mjs'

const ROOT = path.resolve(import.meta.dirname, '../..')
const json = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const twa = json('twa/twa-manifest.json')
const web = json('public/site.webmanifest')
// Yalnız test üçün formatca düzgün dəyər
const FP = Array.from({ length: 32 }, (_, i) => (i + 160).toString(16).toUpperCase()).join(':')

describe('assetlinks.json', () => {
  it('barmaq izi yoxdursa fayl yoxdur', () => {
    for (const v of [undefined, '', ' , ']) expect(buildAssetLinks({ packageId: twa.packageId, fingerprints: v })).toBe(null)
  })

  it('bir neçə barmaq izi (yükləmə və Play imzası), təkrarsız, böyük hərflə', () => {
    const second = FP.replace(/^A0/, '0F')
    const [entry] = JSON.parse(buildAssetLinks({ packageId: 'cc.muslims.app', fingerprints: `${FP.toLowerCase()}, ${second} ${FP}` }))
    expect(entry).toEqual({
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: 'cc.muslims.app', sha256_cert_fingerprints: [FP, second] },
    })
  })

  it('səhv barmaq izi və paket adı build-i dayandırır', () => {
    for (const bad of ['AA:BB', FP.replaceAll(':', ''), `${FP}:00`, 'TODO']) expect(() => parseFingerprints(bad), bad).toThrow()
    expect(() => buildAssetLinks({ packageId: 'muslims', fingerprints: FP })).toThrow()
  })

  it('.env.public-də yalnız boş və ya düzgün dəyər ola bilər', () => {
    const m = /^TWA_SHA256_FINGERPRINTS=(.*)$/m.exec(fs.readFileSync(path.join(ROOT, '.env.public'), 'utf8'))
    expect(m).toBeTruthy()
    expect(() => parseFingerprints(m[1].trim())).not.toThrow()
  })
})

describe('twa-manifest.json ↔ site.webmanifest', () => {
  it('ünvan, ad, ikonlar, qısayollar və paylaşma hədəfi eynidir', () => {
    expect(twa).toMatchObject({ host: 'muslims.cc', startUrl: web.start_url, name: web.name, launcherName: web.short_name, display: web.display })
    expect(web).toMatchObject({ id: '/', scope: '/', start_url: '/' })
    expect(twa.shareTarget).toEqual(web.share_target)
    expect(twa.shortcuts.map((s) => [s.name, s.url])).toEqual(web.shortcuts.map((s) => [s.name, s.url]))
    const srcs = web.icons.filter((i) => i.sizes === '512x512').map((i) => `https://muslims.cc${i.src}`)
    expect(srcs).toEqual(expect.arrayContaining([twa.iconUrl, twa.maskableIconUrl]))
    for (const u of [twa.iconUrl, twa.maskableIconUrl, twa.monochromeIconUrl]) expect(fs.existsSync(path.join(ROOT, 'public', new URL(u).pathname)), u).toBe(true)
  })

  it('repoda açar, parol və uydurma barmaq izi yoxdur', () => {
    expect(twa.fingerprints).toEqual([])
    expect(JSON.stringify(twa)).not.toMatch(/password|storepass|keypass/i)
    expect(fs.readdirSync(path.join(ROOT, 'twa')).filter((f) => /\.(keystore|jks|aab|apk)$/.test(f) && process.env.CI)).toEqual([])
  })
})
