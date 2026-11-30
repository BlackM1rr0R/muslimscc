// Namaz təlimatı — «Oflayn saxla» paketi (components/OfflinePack.jsx pack="prayer", utils/offlinePacks.js)
// Səhifə, zikr və hərf səsləri, Fatihə/İxlas mənası və qiraəti istifadəçi basanda keşə yazılır.
import { test, expect, reach } from './fixtures.js'

test('namaz təlimatı oflayn paketi: səhifə, səslər, məna və chunk-lar keşə yazılır', async ({ page }) => {
  await page.route(/api\.alquran\.cloud\/v1\/surah\/(1|112)\//, r => {
    const s = r.request().url().match(/surah\/(\d+)\//)[1]
    const n = s === '1' ? 7 : 4
    return r.fulfill({ json: { code: 200, data: { edition: { name: 'Test' }, ayahs: Array.from({ length: n }, (_, i) => ({ text: `m ${i + 1}` })) } } })
  })
  await page.route(/verses\.quran\.com\//, r => r.fulfill({ contentType: 'audio/mpeg', body: Buffer.alloc(64, 1) }))
  // fixtures.js bütün .wav/.mp3 sorğularını kəsir (abort) — paketin öz səsləri üçün cavab ver,
  // yoxsa hər fayl 3 cəhd + gözləmə ilə (≈4.5 s) uğursuz olur və test 30 s-ə çatmır
  await page.route(/\/audio\/(prayer|arabic)\/[a-z0-9]+\.wav$/, r => r.fulfill({ contentType: 'audio/wav', body: Buffer.alloc(64, 2) }))
  await page.goto('/prayerguide')
  const p = await reach(page, 'offline-pack-prayer')
  await p.getByTestId('offline-pack-prayer-run').click()
  await expect(p.locator('.op__status')).toContainText('Saxlanıb', { timeout: 30000 })
  await expect(p.locator('.op__status')).not.toContainText('yüklənmədi')
  const got = await page.evaluate(async () => {
    const keys = async (n) => (await (await caches.open(n)).keys()).map(k => new URL(k.url).pathname + (k.url.includes('alquran') ? '@alquran' : ''))
    return { pack: await keys('muslims-cc-pack-v1'), audio: (await (await caches.open('qm-audio-v1')).keys()).length }
  })
  expect(got.pack).toContain('/prayerguide')
  expect(got.pack).toContain('/audio/prayer/takbir.wav')
  expect(got.pack).toContain('/audio/arabic/sad.wav')
  expect(got.pack).toContain('/v1/surah/1/az.mammadaliyev@alquran')
  expect(got.pack.some(u => /^\/assets\/PrayerGuidePage-.+\.js$/.test(u))).toBe(true)
  expect(got.audio).toBe(11)
})
