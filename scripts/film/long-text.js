// ── Ortaq mətn qatı (map-film.js və collection-film.js): ayə / tərcümə kartı / diktor / mənbə nişanı / lövhə / son kadr ──
// Bu fayl render.mjs tərəfindən səhnəyə /text.js kimi verilir. makeText(g, F, W, H) → { drawText(t), plate(t) }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
export function makeText(g, F, W, H) {
  const RAM = F.series ? `Ramadan · Day ${F.series} · ` : ''   // Ramazan seriyasının xəritə günü (Bədr)
  const S = F.time, u = Math.min(W, H) / 1080, GOLD = '#ffd27a', P = H > W   // P — 9:16 Short (xəritə kəsiyi)
  const CAP = P ? 0.8 : 0.865, REF = P ? 0.7 : 0.765, BAND = P ? 0.6 : 0.64   // diktor altyazısı / mənbə / tünd zolaq (ekran payı)
  const wrapTo = (words, max) => { const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
  const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best }
  const fit = (words, { font, max, maxH, lh, start, min, rtl = false }) => { for (let size = start; size > min; size -= 2) { g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'; const n = wrap(words, max).length; g.restore(); if (n * size * lh <= maxH) return size } return min }
  function phrase(words, starts, end, t, { y, size, font = 'MS', rtl = false, lh = 1.22, op = 1, max = W * 0.84, solo = GOLD }) {
    if (op <= 0) return
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr'
    const lines = wrap(words, max), sp = g.measureText(' ').width * (rtl ? 1 : 1.3); let n = 0, yy = y - (lines.length - 1) * size * lh / 2
    for (const l of lines) {
      const ws = l.map((w) => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1); let x = W / 2 + (rtl ? tot / 2 : -tot / 2)
      l.forEach((w, i) => {
        const a = starts[n], b = starts[n + 1] ?? end, inn = ss(a - 0.1, a + 0.12, t), cur = inn * (1 - ss(b - 0.03, b + 0.16, t)), all = ss(starts[0] - 0.22, starts[0] + 0.06, t); n++
        g.save(); g.translate(x + (rtl ? -1 : 1) * ws[i] / 2, yy + (1 - all) * size * 0.25); const z = 1 + cur * 0.02; g.scale(z, z)
        g.globalAlpha = op * all * lerp(rtl ? 0.5 : 0.62, 1, inn); g.shadowColor = 'rgba(4,8,18,.85)'; g.shadowBlur = size * 0.42; g.shadowOffsetY = size * 0.03; g.fillStyle = '#fff'; g.fillText(w, 0, 0); g.fillText(w, 0, 0)
        if (cur > 0.02) { g.globalAlpha = op * cur; g.shadowColor = rtl ? 'rgba(255,190,80,.75)' : 'rgba(4,8,18,.6)'; g.shadowOffsetY = 0; g.fillStyle = solo; g.fillText(w, 0, 0) }
        g.restore(); x += (rtl ? -1 : 1) * (ws[i] + sp)
      }); yy += size * lh
    }
    g.restore()
    return lines.length * size * lh
  }
  function line(text, { y, size, font = 'MI', color = '#fff', op = 1, sp = 0, max = W * 0.86 }) {
    if (op <= 0) return
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = sp + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = op; g.fillStyle = color; g.shadowColor = 'rgba(4,8,18,.85)'; g.shadowBlur = size * 0.5
    wrap(text.split(' '), max).forEach((l, i) => g.fillText(l.join(' '), W / 2 + sp / 2, y + i * size * 1.4)); g.restore()
  }
  function pill(text, x, y, op) {
    if (op <= 0) return
    const s = 26 * u; g.save(); g.font = s + 'px MS'; const w = g.measureText(text).width + s * 2.2, h = s * 2.1; g.globalAlpha = op; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = 'rgba(28,18,8,.66)'; g.fill(); g.strokeStyle = 'rgba(255,224,170,.4)'; g.lineWidth = 1.5 * u; g.stroke(); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + s * 0.04); g.restore()
  }
  // Başlıq lövhəsi: perqament + mis çərçivə (öz dizaynımız) — ad + alt sətir (il / ayələr)
  function plate(t) {
    const a = ss(0.15, 0.9, t) * (1 - ss(S.title - 0.7, S.title + 0.1, t)); if (a <= 0) return
    const z = 0.965 + 0.035 * ss(0, S.title, t), pw = Math.min(1180 * u, W * 0.92), ph = (P ? 360 : 310) * u
    g.save(); g.globalAlpha = a; g.translate(W / 2, H * 0.46); g.scale(z, z)
    g.shadowColor = 'rgba(20,10,0,.6)'; g.shadowBlur = 54 * u; g.shadowOffsetY = 18 * u
    const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#f2e6c6'); pg.addColorStop(0.5, '#e7d5a9'); pg.addColorStop(1, '#d4bc8a')
    g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, 20 * u); g.fillStyle = pg; g.fill(); g.shadowColor = 'transparent'
    for (let k = 0; k < 60; k++) { const x = (h2(k, 2) - 0.5) * pw, y = (h2(k, 5) - 0.5) * ph, r = 20 + h2(k, 8) * 70, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,110,60,.08)'); gr.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    const br = g.createLinearGradient(-pw / 2, 0, pw / 2, 0); br.addColorStop(0, '#7a5520'); br.addColorStop(0.5, '#dcae55'); br.addColorStop(1, '#7a5520')
    g.strokeStyle = br; g.lineWidth = 7 * u; g.beginPath(); g.roundRect(-pw / 2 + 13 * u, -ph / 2 + 13 * u, pw - 26 * u, ph - 26 * u, 13 * u); g.stroke()
    g.lineWidth = 2 * u; g.beginPath(); g.roundRect(-pw / 2 + 28 * u, -ph / 2 + 28 * u, pw - 56 * u, ph - 56 * u, 8 * u); g.stroke()
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.save(); g.translate(sx * (pw / 2 - 28 * u), sy * (ph / 2 - 28 * u)); g.rotate(Math.PI / 4); g.fillStyle = br; g.fillRect(-10 * u, -10 * u, 20 * u, 20 * u); g.fillStyle = '#f2e6c6'; g.fillRect(-4 * u, -4 * u, 8 * u, 8 * u); g.restore() }
    g.textAlign = 'center'; g.textBaseline = 'middle'
    const name = String(F.title).split(' — ')[0]
    let fs = 78; g.font = `${fs * u}px AB`; while (g.measureText(name).width > pw * 0.86 && fs > 40) { fs -= 2; g.font = `${fs * u}px AB` }
    if (P && g.measureText(name).width > pw * 0.86) { // 9:16: uzun ad iki sətirə
      const ws = name.split(' '), cut = Math.ceil(ws.length / 2); fs = 70; g.font = `${fs * u}px AB`
      const l1 = ws.slice(0, cut).join(' '), l2 = ws.slice(cut).join(' '); while (Math.max(g.measureText(l1).width, g.measureText(l2).width) > pw * 0.86 && fs > 40) { fs -= 2; g.font = `${fs * u}px AB` }
      g.fillStyle = '#3a2410'; g.fillText(l1, 0, -62 * u); g.fillText(l2, 0, (-62 + fs * 1.08) * u)
    } else { g.fillStyle = '#3a2410'; g.fillText(name, 0, -24 * u) }
    g.fillStyle = br; g.fillRect(-150 * u, (P ? 58 : 30) * u, 300 * u, 2 * u)
    let ss2 = 29; const sub = (RAM + String(F.plateSub || '')).toUpperCase(); g.font = `${ss2 * u}px MS`; g.letterSpacing = 3 * u + 'px'; while (g.measureText(sub).width > pw * 0.86 && ss2 > 16) { ss2 -= 1; g.font = `${ss2 * u}px MS` }
    g.fillStyle = '#6a4a22'; g.fillText(sub, 0, (P ? 104 : 74) * u)
    g.restore()
  }
  /** Ayə / tərcümə ekrandadır: 0…1 (səhnə nişanları bu müddət gizlənir ki, ayənin arxasından yazı görünməsin) */
  const verseOn = (t) => S.items.reduce((m, s) => Math.max(m, ss(s.audio - 0.7, s.audio, t) * (1 - ss(s.narr - 0.6, s.narr + 0.2, t))), 0)
  /** Bütün mətn qatı (pərdə daxil). scrimColor — ayə zamanı səhnənin üstünə tünd pərdə. */
  function drawText(t, { scrimColor = '12,8,4', scrimMax = 0.74 } = {}) {
    const scrim = verseOn(t)
    if (scrim > 0) { g.fillStyle = `rgba(${scrimColor},${scrimMax * scrim})`; g.fillRect(0, 0, W, H) }
    plate(t)
    for (const it of F.items) {
      for (const p of it.phrasesT) {
        const a = p.from - 0.3, b = p.until; if (t < a - 0.05 || t >= b) continue
        const op = ss(a, a + 0.35, t) * (1 - ss(b - 0.3, b, t)); if (op <= 0) continue
        const size = u * fit(p.ar, { font: 'AQ', max: W * (P ? 0.8 : 0.66), maxH: H * (P ? 0.4 : 0.5), lh: 1.8, start: P ? 82 : 86, min: 46, rtl: true })
        phrase(p.ar, p.arStarts, p.to, t, { y: H * 0.47, size, font: 'AQ', rtl: true, lh: 1.8, op, max: W * (P ? 0.8 : 0.66) })
      }
      for (const c of it.cardsT) {
        if (t < c.from - 0.1 || t > c.to + 0.1) continue
        const op = ss(c.from, c.from + 0.4, t) * (1 - ss(c.to - 0.35, c.to, t)), st = Math.min(0.28, (c.to - c.from) * 0.6 / c.words.length)
        const size = u * fit(c.words, { font: 'MS', max: W * (P ? 0.76 : 0.6), maxH: H * 0.4, lh: 1.36, start: 46, min: 30 })
        const hgt = phrase(c.words, c.words.map((_, j) => c.from + j * st), c.to, t, { y: H * 0.47, size, lh: 1.36, op, max: W * (P ? 0.76 : 0.6) })
        line(c.ref, { y: H * 0.47 + hgt / 2 + 44 * u, size: 26 * u, font: 'MS', color: GOLD, sp: 1.5 * u, op: op * 0.95 })   // "Quran s:a · Saheeh International"
      }
    }
    // Diktor: alt zolaq + söz-söz hissələr + mənbə etiketi (şərhi Quran ilə qarışdırmamaq üçün)
    const nsec = F.sections.find((s) => s.name !== 'verse' && t >= s.from && t < s.to)
    if (nsec) {
      const op = ss(nsec.from, nsec.from + 0.4, t) * (1 - ss(nsec.to - 0.4, nsec.to, t))
      const r = g.createLinearGradient(0, H * BAND, 0, H); r.addColorStop(0, 'rgba(12,8,4,0)'); r.addColorStop(P ? 0.35 : 1, `rgba(12,8,4,${(P ? 0.7 : 0.82) * op})`); r.addColorStop(1, `rgba(12,8,4,${0.82 * op})`); g.fillStyle = r; g.fillRect(0, H * BAND, W, H * (1 - BAND))
      line(nsec.ref, { y: H * REF, size: 25 * u, font: 'MS', color: GOLD, sp: 1.5 * u, op: op * 0.95 })
      if (P) pill(RAM + String(F.title), W / 2, H * 0.075, op * (1 - ss(S.outro, S.outro + 0.5, t)))   // Short: hekayənin adı yuxarıda
    }
    for (const c of F.chunks) if (t >= c.from - 0.1 && t < c.to) phrase(c.words, c.starts, c.end, t, { y: H * CAP, size: u * (P ? 48 : 44), op: 1 - ss(c.to - 0.12, c.to, t), max: W * (P ? 0.86 : 0.8) })
    const end = ss(S.outro, S.outro + 0.5, t)
    const sec = F.sections.find((s) => t >= s.from && t < s.to)
    if (sec && sec.name === 'verse' && end < 1) pill(RAM + sec.ref, W / 2, H * 0.075, ss(sec.from, sec.from + 0.4, t) * (1 - ss(sec.to - 0.4, sec.to, t)) * (1 - end))
    if (end > 0) {
      g.fillStyle = 'rgba(12,8,4,' + 0.74 * end + ')'; g.fillRect(0, 0, W, H)
      line(F.brand, { y: H * 0.36, size: 104 * u, font: 'MS', sp: -3 * u, op: end }); line(F.url, { y: H * 0.36 + 92 * u, size: 36 * u, color: GOLD, op: end })
      F.credit.forEach((c, i) => line(c, { y: H * 0.6 + i * 40 * u, size: 25 * u, color: '#e6dccb', op: end }))
    }
    g.save(); g.globalAlpha = 0.75 * (1 - end); g.font = `${24 * u}px MS`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillStyle = '#fff4de'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8 * u; g.fillText('muslims.cc', W - 34 * u, H - 26 * u); g.restore()
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, H - 5 * u, W, 5 * u); g.fillStyle = GOLD; g.fillRect(0, H - 5 * u, W * clamp(t / S.total), 5 * u)
  }
  return { drawText, plate, verseOn }
}
