// ═══════════════════════════════════════════════════════
// Repoya düşən fayllarda açar / token axtarır (CI və npm run check). Repo bağlı olduqda GitHub-ın pulsuz
// secret scanning-i işləmir — bu onu əvəz edir. Dəyər HEÇ VAXT çap olunmur, yalnız fayl:sətir və növ.
// ═══════════════════════════════════════════════════════
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'

export const RULES = [
  ['Google OAuth client secret', /GOCSPX-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ['AWS açarı', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['OpenRouter / Anthropic / OpenAI açarı', /\bsk-(?:or-|ant-|proj-)[A-Za-z0-9_-]{24,}/],
  ['Resend açarı', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ['Meta tokeni', /\bEAA[A-Za-z0-9]{80,}/],
  ['Telegram bot tokeni', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/],
  ['Slack tokeni', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ['Gizli açar (PEM)', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----\s*\r?\n?[A-Za-z0-9+/=]{40,}/],
]
export const scan = (text) => RULES.flatMap(([name, re]) => { const m = re.exec(text); return m ? [{ name, line: text.slice(0, m.index).split('\n').length }] : [] })

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/check-secrets.mjs')) {
  const files = execFileSync('git', ['ls-files', '-z'], { maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean)
  const bad = []
  for (const f of files) {
    if (/(^|\/)\.env($|\.(?!public$|example$))|\.(pem|key|p12|pfx)$/.test(f)) bad.push(`${f}: sirr faylı repoda olmamalıdır`)
    if (/\.(png|jpe?g|webp|gif|ico|mp3|mp4|woff2?|glb|pdf|zip|gz|avif|ogg|wasm)$/i.test(f)) continue
    let s
    try { if (statSync(f).size > 5e6) continue; s = readFileSync(f, 'utf8') } catch { continue }
    for (const h of scan(s)) bad.push(`${f}:${h.line}: ${h.name}`)
  }
  if (bad.length) { for (const b of bad) console.error('✗ ' + b); process.exit(1) }
  console.log(`✓ Sirr sızması yoxdur (${files.length} fayl)`)
}
