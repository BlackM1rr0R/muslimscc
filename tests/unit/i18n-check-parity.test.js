// Tərcümə təklifi yoxlaması: server/i18nCheck.js (CJS) ≡ src/utils/i18nCheck.js (ESM, brauzer)
//   • qaydaların mətni hərfi eynidir (export/module.exports-dan başqa)
//   • eyni nümunələrdə eyni nəticə; SAFE_HREF (LegalDocument.jsx) yalnız http(s)/mailto/saytdaxili yol
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import * as web from '../../src/utils/i18nCheck.js'

const require = createRequire(import.meta.url)
const srv = require('../../server/i18nCheck.js')
const root = path.resolve(__dirname, '../..')

/** Qayda hissəsi: "// Təklif olunmayan" sətrindən sona; export / module.exports / 'use strict' atılır */
const rules = (file) => {
  const s = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')
  return s.slice(s.indexOf('// Təklif olunmayan'))
    .replace(/^export /gm, '')
    .replace(/\nmodule\.exports = .*\n?$/, '\n')
    .trimEnd()
}

const KEY = 'For anything else, [get in touch]({toContact}). **Note:** {brand} — the Prophet ﷺ said.'
const CASES = [
  ['Close', 'Schließen'], ['Close', ' '], ['Close', '<b>x</b>'], ['Close', 'x evil.com'], ['Close', 'ｗｗｗ．x'],
  ['Close', '[a](#b)'], ['Close', 'Zu​⁠\u{E0041}'], ['Close', 'x'.repeat(500)], ['{0} days', 'Noch Tage'],
  [KEY, 'Sonst [schreib]({toContact}). **Hinweis:** {brand} — der Prophet ﷺ sagte.'],
  [KEY, 'Sonst [schreib](javascript:alert(1)). **Hinweis:** {brand} — ﷺ.'],
  [KEY, 'Sonst schreib. **Hinweis:** {brand} — ﷺ.'],
  [KEY, 'Sonst [schreib]({toContact}). Hinweis: {brand} — ﷺ.'],
  [KEY, 'Sonst [schreib]({toContact}). **Hinweis:** — der Prophet sagte.'],
  ['DELETE', 'LÖSCHEN'], ['en-GB', 'x'], [' No open reports.', 'Nichts.'],
]

describe('i18nCheck paritet', () => {
  it('qaydaların mətni eynidir', () => {
    expect(rules('src/utils/i18nCheck.js')).toBe(rules('server/i18nCheck.js'))
  })
  it('eyni nəticələr', () => {
    for (const [k, t] of CASES) {
      expect(web.checkText(k, t), `${k} | ${t}`).toEqual(srv.checkText(k, t))
      expect(web.keyAllowed(k)).toBe(srv.keyAllowed(k))
      expect(web.structureDiff(k, t)).toEqual(srv.structureDiff(k, t))
    }
  })
  it('structureDiff: link / qalın / yer tutucu', () => {
    expect(web.structureDiff('[a]({toX}) **b** {n}', '[c]({toX}) **d** {n}')).toEqual([])
    expect(web.structureDiff('[a]({toX}) **b** {n}', '[c](https://e.x) b {m}')).toEqual(['links', 'bold', 'placeholders'])
  })
})

describe('SAFE_HREF (LegalDocument.jsx xarici link)', () => {
  it('yalnız http(s), mailto və saytdaxili yol', () => {
    for (const ok of ['https://muslims.cc/x', 'http://a.b', 'mailto:a@b.c', '/en/privacy', 'HTTPS://X.Y']) expect(web.SAFE_HREF.test(ok), ok).toBe(true)
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:x', 'data:text/html,x', '//evil.example', 'vbscript:x', 'evil.example', ' javascript:x']) expect(web.SAFE_HREF.test(bad), bad).toBe(false)
  })
  it('LegalDocument xarici linki SAFE_HREF ilə süzür', () => {
    const src = fs.readFileSync(path.join(root, 'src/components/LegalDocument.jsx'), 'utf8')
    expect(src).toMatch(/import \{ SAFE_HREF \} from '..\/utils\/i18nCheck'/)
    expect(src).toMatch(/else if \(SAFE_HREF\.test\(href\)\)/)
  })
})
