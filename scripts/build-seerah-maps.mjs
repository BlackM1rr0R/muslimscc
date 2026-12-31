#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri (components/seerah/BattleMap.jsx) — relyef şəkli + hündürlük cədvəli
//   node scripts/build-seerah-maps.mjs            — hamısı
//   node scripts/build-seerah-maps.mjs badr       — biri
//
// • Relyefi YouTube filmlərinin mühərriki çəkir (scripts/film/map-film.js, dəyişdirilmir): fayl səhifəyə
//   veriləndə sonuna bir sətir əlavə olunur ki, hazır kətan (terr) və heightAt oxuna bilsin.
//   Telefonda bu iş saniyələrlə CPU istəyir — ona görə bir dəfə burada çəkilir, nəticə repo-dadır.
// • Çıxış (public/images/seerah-map/): <id>.webp 2048×1280 · <id>-sm.webp 640×400 (önizləmə) ·
//   public/data/seerah-map/<id>-h.json — hündürlük cədvəli (GRID.nx×ny, 0–255 = HMIN…HMAX, base64). Şəkil deyil,
//   JSON-dur: məxfilik rejimli brauzerlər kətandan oxunan pikselləri qəsdən dəyişir.
// • Məlumat: scripts/film/maps/<id>.js — filmlərlə eyni (yer, dağ, vadi, yol, quyu, düşərgə).
// ═══════════════════════════════════════════════════════
/* global window */
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { SEERAH_MAP_IDS, FILM_OF, GRID, HMIN, HMAX } from '../src/components/seerah/mapData.js'

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '../public/images/seerah-map')
const DATA = path.join(HERE, '../public/data/seerah-map')
const FILM = path.join(HERE, 'film')
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(DATA, { recursive: true })
const only = process.argv.slice(2)

for (const id of SEERAH_MAP_IDS.filter(x => !only.length || only.includes(x))) {
  const mapData = (await import(pathToFileURL(path.join(FILM, 'maps', `${FILM_OF[id]}.js`)).href)).default
  // Mühərrik üçün minimal "film": mətn və səs yoxdur, kadr çəkilmir — yalnız relyef
  const film = { W: 320, H: 180, theme: 'desert', mapData, time: { title: 0, audio: 1, voice: 2, outro: 3, total: 4, lineAt: [], lineEnd: [] } }
  const files = {
    '/film.json': [JSON.stringify(film), 'application/json'],
    '/film.js': [fs.readFileSync(path.join(FILM, 'map-film.js'), 'utf8') + '\nwindow.__relief = { terr, heightAt }\n', 'text/javascript'],
    '/text.js': ['export const makeText = () => ({ drawText() {} })', 'text/javascript'],
    '/': ['<!doctype html><meta charset="utf-8"><canvas id="out"></canvas><script type="module" src="/film.js"></script>', 'text/html'],
  }
  const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; r.writeHead(f ? 200 : 404, { 'content-type': f?.[1] || 'text/plain' }); r.end(f?.[0] || '') }).listen(0, '127.0.0.1')
  await new Promise(r => srv.once('listening', r))
  const browser = await chromium.launch()
  const page = await browser.newPage()
  page.on('pageerror', e => { console.error(id, e.message); process.exitCode = 1 })
  await page.goto(`http://127.0.0.1:${srv.address().port}/`)
  await page.waitForFunction(() => window.ready && window.__relief, null, { timeout: 120000 })
  const { png, h } = await page.evaluate(async ({ W, H, nx, ny }) => {
    const { terr, heightAt } = window.__relief
    const buf = new Uint8Array(await (await terr.convertToBlob({ type: 'image/png' })).arrayBuffer())
    let png = ''; for (let i = 0; i < buf.length; i += 32768) png += String.fromCharCode(...buf.subarray(i, i + 32768))
    const h = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h.push(+heightAt(i / (nx - 1) * W, j / (ny - 1) * H).toFixed(4))
    return { png: btoa(png), h }
  }, { W: mapData.world.w, H: mapData.world.h, nx: GRID.nx, ny: GRID.ny })
  await browser.close(); srv.close()

  const src = Buffer.from(png, 'base64')
  await sharp(src).resize(2048, 1280, { kernel: 'lanczos3' }).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${id}.webp`))
  await sharp(src).resize(640, 400, { kernel: 'lanczos3' }).webp({ quality: 70, effort: 6 }).toFile(path.join(OUT, `${id}-sm.webp`))
  const lo = Math.min(...h), hi = Math.max(...h)
  if (lo < HMIN || hi > HMAX) throw new Error(`${id}: hündürlük ${lo}…${hi} — ${HMIN}…${HMAX} hədlərindən kənar`)
  const bytes = Buffer.from(h.map(v => Math.round((v - HMIN) / (HMAX - HMIN) * 255)))
  fs.writeFileSync(path.join(DATA, `${id}-h.json`), JSON.stringify({ nx: GRID.nx, ny: GRID.ny, h: bytes.toString('base64') }) + '\n')
  const kb = f => `${f} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)} KB`
  console.log(id, `h ${lo}…${hi}`, kb(`${id}.webp`), kb(`${id}-sm.webp`), `h.json ${(fs.statSync(path.join(DATA, `${id}-h.json`)).size / 1024).toFixed(0)} KB`)
}
