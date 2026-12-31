// Testlər üçün MÜSTƏQİL QR oxuyucusu (ISO/IEC 18004, versiya 1–6, səviyyə M, bayt rejimi). src/utils/qrCode.js-dən
// heç nə götürmür: format → maska → ziqzaq oxu → bloklar → Reed–Solomon sindromu (sıfır olmalıdır) → mətn.
// (node_modules-da hazır oxuyucu yoxdur. Fayl adı *.test.js deyil — ayrıca test kimi işləmir.)
const TOTAL = [0, 26, 44, 70, 100, 134, 172]
const ECC_M = [0, 10, 16, 26, 18, 24, 16]     // blok başına
const BLOCKS_M = [0, 1, 1, 1, 2, 2, 4]
const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]
// GF(256) log cədvəlləri (0x11D)
const EXP = [], LOG = []
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d }

/** grid[sətir][sütun] (true = tünd) → { text, version, mask } ; uyğunsuzluqda xəta */
export function decodeQr(grid) {
  const n = grid.length, version = (n - 17) / 4
  if (!Number.isInteger(version) || version < 1 || version > 6) throw new Error(`version ${version}`)
  // Format: sol-yuxarı nüsxə, ən böyük bitdən
  const cells = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]
  const fmt = cells.reduce((v, [r, c]) => (v << 1) | (grid[r][c] ? 1 : 0), 0) ^ 0b101010000010010
  if (fmt >>> 13 !== 0) throw new Error('level is not M')
  const mask = (fmt >>> 10) & 7
  const align = version > 1 ? 4 * version + 10 : -99
  const isFn = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 ||
    (Math.abs(r - align) <= 2 && Math.abs(c - align) <= 2)
  // Məlumat bitləri: sağdan sola sütun cütləri, növbə ilə yuxarı / aşağı
  const bits = []
  let up = true
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5
    for (let k = 0; k < n; k++) {
      const r = up ? n - 1 - k : k
      for (const c of [right, right - 1]) if (!isFn(r, c)) bits.push(Boolean(grid[r][c]) !== MASKS[mask](r, c) ? 1 : 0)
    }
    up = !up
  }
  const words = []
  for (let i = 0; i < TOTAL[version]; i++) words.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2))
  // Blokları ayır (1–6 versiyada M səviyyəsinin blokları bərabərdir)
  const b = BLOCKS_M[version], ecc = ECC_M[version], per = TOTAL[version] / b, dataPer = per - ecc
  let data = []
  for (let i = 0; i < b; i++) {
    const block = []
    for (let j = 0; j < per; j++) block.push(words[j * b + i])
    for (let s = 0; s < ecc; s++) {
      let v = 0
      for (const w of block) { v = v ? EXP[(LOG[v] + s) % 255] : 0; v ^= w }
      if (v !== 0) throw new Error(`syndrome ${s} of block ${i}`)
    }
    data = data.concat(block.slice(0, dataPer))
  }
  const stream = data.map((w) => w.toString(2).padStart(8, '0')).join('')
  if (stream.slice(0, 4) !== '0100') throw new Error('not byte mode')
  const len = parseInt(stream.slice(4, 12), 2)
  const bytes = Uint8Array.from({ length: len }, (_, i) => parseInt(stream.slice(12 + i * 8, 20 + i * 8), 2))
  if (stream.slice(12 + len * 8, 16 + len * 8) !== '0000') throw new Error('terminator')
  return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), version, mask }
}
