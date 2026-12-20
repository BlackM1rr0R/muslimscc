#!/usr/bin/env node
// PWA quraşdırma pəncərəsi üçün manifest ekran görüntüləri (round 44, maddə 36).
//   npm run build && npx vite preview --port 4173   (başqa terminalda)
//   node scripts/pwa-screenshots.mjs [http://localhost:4173]
// Nəticə: public/screenshots/*.webp (kiçik, q≈68) + public/site.webmanifest «screenshots» bölməsi.
// Şəkil limiti: hamısı birlikdə ~600 KB-dan az olmalıdır — aşarsa skript xəta ilə dayanır.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const OUT = path.join(ROOT, 'public', 'screenshots')
const MAX_TOTAL = 600 * 1024

// Ekran görüntüləri: dar (telefon) və geniş (masaüstü). Etiketlər manifestin dili (az) ilədir.
export const SHOTS = [
  { file: 'home-narrow',   url: '/',       form: 'narrow', label: 'Ana səhifə: növbəti namaz və günün ayəsi' },
  { file: 'prayer-narrow', url: '/prayer', form: 'narrow', label: 'Namaz vaxtları və aylıq cədvəl' },
  { file: 'quran-narrow',  url: '/quran',  form: 'narrow', label: 'Quran: oxu və dinlə' },
  { file: 'duas-narrow',   url: '/duas',   form: 'narrow', label: 'Gündəlik dualar və zikrlər' },
  { file: 'home-wide',     url: '/',       form: 'wide',   label: 'Muslims.cc — İslami platforma' },
  { file: 'prayer-wide',   url: '/prayer', form: 'wide',   label: 'Namaz vaxtları — masaüstü görünüş' },
]
const VIEW = {
  narrow: { viewport: { width: 390, height: 844 }, scale: 1.5, out: [540, 1170] },
  wide:   { viewport: { width: 1280, height: 800 }, scale: 1,  out: [1280, 800] },
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const entries = []
  let total = 0
  try {
    for (const s of SHOTS) {
      const v = VIEW[s.form]
      const ctx = await browser.newContext({
        viewport: v.viewport, deviceScaleFactor: v.scale, isMobile: s.form === 'narrow', hasTouch: s.form === 'narrow',
        locale: 'az-AZ', timezoneId: 'Asia/Baku', colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block',
      })
      // İlk açılış dəvətləri (bildiriş, quraşdırma) görüntüyə düşməsin
      await ctx.addInitScript(() => {
        try {
          localStorage.setItem('qm_tour_v1', '{"offered":true}')
          localStorage.setItem('home_nudge_v1', '{"pd":true,"w":"9999-12-31"}')
        } catch { /* yox */ }
      })
      // Öz /api/* sorğuları canlı sayta getməsin (preview proksisi) — görüntü deterministik qalsın
      await ctx.route(u => u.origin === new URL(BASE).origin && u.pathname.startsWith('/api/'), r => r.abort())
      const page = await ctx.newPage()
      await page.goto(BASE + s.url, { waitUntil: 'load' })
      // Məzmun real çəkilənə qədər gözlə (boş ağ kadr olmasın)
      await page.locator('main h1, main h2').first().waitFor({ state: 'visible', timeout: 30_000 })
      await page.waitForTimeout(2500)
      const png = await page.screenshot({ type: 'png' })
      await ctx.close()
      const [w, h] = v.out
      const st = await sharp(png).stats()
      if (st.channels.every(c => c.stdev < 4)) throw new Error(`${s.file}: kadr boşdur`)
      const buf = await sharp(png).resize(w, h, { fit: 'cover', position: 'top' }).webp({ quality: 68, effort: 6 }).toBuffer()
      fs.writeFileSync(path.join(OUT, `${s.file}.webp`), buf)
      total += buf.length
      entries.push({ src: `/screenshots/${s.file}.webp`, sizes: `${w}x${h}`, type: 'image/webp', form_factor: s.form, label: s.label })
      console.log('✓', s.file, (buf.length / 1024).toFixed(1), 'KB')
    }
  } finally {
    await browser.close()
  }
  if (total > MAX_TOTAL) throw new Error(`ekran görüntüləri çox böyükdür: ${(total / 1024).toFixed(0)} KB > ${MAX_TOTAL / 1024} KB`)
  const mfPath = path.join(ROOT, 'public', 'site.webmanifest')
  const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'))
  mf.screenshots = entries
  fs.writeFileSync(mfPath, JSON.stringify(mf, null, 2) + '\n')
  console.log('cəmi', (total / 1024).toFixed(1), 'KB →', path.relative(ROOT, mfPath))
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error(e); process.exit(1) })
}
