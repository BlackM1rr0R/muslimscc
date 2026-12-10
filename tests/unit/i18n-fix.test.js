// "Tərcüməni düzəlt" — ekrandakı yazı → ingiliscə açar (src/utils/i18nFix.js)
//   • lüğətin tərsi: normallaşdırma, eyni tərcümə → bir neçə açar, şablon/texniki/DELETE açarları yox
//   • findTarget: uşaq elementdən yuxarı, ikonlu düymə, aria-label/placeholder, böyük konteynerdə dayanır,
//     lüğətdə olmayan mətn (ayə) — null, öz UI-mız — null
//   • checkSuggestion server qaydaları ilə eyni
import { describe, it, expect } from 'vitest'
import { buildReverse, findTarget, checkSuggestion, normText, placeholdersOf } from '../../src/utils/i18nFix.js'

const DICT = {
  Close: 'Schließen',
  'Close panel': 'Schließen',
  'Prayer times': 'Gebetszeiten',
  'Search…': 'Suchen …',
  '{0} days left': 'Noch {0} Tage',
  ' No open reports.': ' Keine  offenen Meldungen.',
  DELETE: 'DELETE',
  'en-GB': 'de-DE',
  '1': '1',
}

// Minimal DOM oxşarı (vitest node mühitində)
function el(tag, { text, attrs = {}, children = [], type } = {}) {
  const node = { nodeType: 1, tagName: tag.toUpperCase(), parentElement: null, type, attrs, childNodes: [] }
  if (text != null) node.childNodes.push({ nodeType: 3, nodeValue: text })
  for (const c of children) { c.parentElement = node; node.childNodes.push(c) }
  node.getAttribute = (a) => (a in node.attrs ? node.attrs[a] : null)
  Object.defineProperty(node, 'textContent', { get: () => node.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('') })
  return node
}

describe('buildReverse', () => {
  const rev = buildReverse(DICT)
  it('normallaşdırılmış tərcümə → açar(lar)', () => {
    expect(rev.get('Gebetszeiten')).toEqual(['Prayer times'])
    expect(rev.get('Schließen')).toEqual(['Close', 'Close panel'])
    expect(rev.get('Keine offenen Meldungen.')).toEqual([' No open reports.'])
    expect(normText('  a  b\n')).toBe('a b')
  })
  it('şablon, texniki, DELETE və hərfsiz dəyərlər xəritədə yoxdur', () => {
    expect([...rev.values()].flat()).not.toContain('{0} days left')
    expect(rev.has('DELETE')).toBe(false)
    expect(rev.has('de-DE')).toBe(false)
    expect(rev.has('1')).toBe(false)
    expect(buildReverse(null).size).toBe(0)
  })
})

describe('findTarget', () => {
  const rev = buildReverse(DICT)
  it('mətn düyünü / span → özü; ikonlu düymədə svg-dən yuxarı', () => {
    const span = el('span', { text: 'Gebetszeiten' })
    el('a', { children: [span] })
    expect(findTarget(span, rev)).toMatchObject({ el: span, keys: ['Prayer times'], shown: 'Gebetszeiten' })
    const svg = el('svg')
    const btn = el('button', { children: [svg] })
    btn.childNodes.push({ nodeType: 3, nodeValue: ' Schließen ' })
    expect(findTarget(svg, rev)).toMatchObject({ el: btn, keys: ['Close', 'Close panel'] })
  })
  it('yalnız ikon: aria-label; input: placeholder', () => {
    const svg = el('svg')
    const b = el('button', { attrs: { 'aria-label': 'Schließen' }, children: [svg] })
    expect(findTarget(svg, rev).el).toBe(b)
    const inp = el('input', { attrs: { placeholder: 'Suchen …' } })
    expect(findTarget(inp, rev).keys).toEqual(['Search…'])
  })
  it('lüğətdə olmayan mətn (ayə), şablonla qurulan yazı, böyük konteyner — null', () => {
    const ayah = el('p', { text: 'Indeed, with hardship comes ease.' })
    el('article', { children: [ayah] })
    expect(findTarget(ayah, rev)).toBeNull()
    expect(findTarget(el('span', { text: 'Noch 27 Tage' }), rev)).toBeNull()
    const big = el('section', { text: 'x'.repeat(700) })
    expect(findTarget(big, rev)).toBeNull()
    expect(findTarget(null, rev)).toBeNull()
  })
  it('öz UI-mız (skip) və body/main-də dayanır', () => {
    const s = el('span', { text: 'Schließen' })
    expect(findTarget(s, rev, () => true)).toBeNull()
    const main = el('main', { children: [el('div', { text: 'nothing' })] })
    expect(findTarget(main.childNodes[0], rev)).toBeNull()
  })
})

describe('checkSuggestion', () => {
  it('server qaydaları', () => {
    expect(checkSuggestion('Close', '  ', 'Schließen')).toBe('empty')
    expect(checkSuggestion('Close', 'Schließen ', 'Schließen')).toBe('unchanged')
    expect(checkSuggestion('Close', 'Zu', 'Schließen')).toBe('')
    expect(checkSuggestion('Close', 'x'.repeat(201), '')).toBe('too_long')
    expect(checkSuggestion('Close', '<b>Zu</b>', '')).toBe('html')
    expect(checkSuggestion('{0} days left', 'Noch Tage', '')).toBe('placeholders')
    expect(checkSuggestion('{0} days left', 'Noch {0} Tage übrig', '')).toBe('')
    expect(checkSuggestion('The Prophet ﷺ said', 'Der Prophet sagte', '')).toBe('arabic')
    expect(placeholdersOf('{0} of {1}, {0}')).toEqual(['{0}', '{1}'])
    expect(placeholdersOf('[x]({toContact}) {brand}')).toEqual(['{toContact}', '{brand}'])
    const LEGAL = 'For more, [get in touch]({toContact}). **Note:** {brand}.'
    expect(checkSuggestion(LEGAL, 'Mehr: [schreib uns](javascript:alert(1)). **Hinweis:** {brand}.', '')).toBe('markup')
    expect(checkSuggestion(LEGAL, 'Mehr: [schreib uns](//evil.example). **Hinweis:** {brand}.', '')).toBe('markup')
    expect(checkSuggestion(LEGAL, 'Mehr: schreib uns. **Hinweis:** {brand}.', '')).toBe('markup')
    expect(checkSuggestion(LEGAL, 'Mehr: [schreib uns]({toContact}). Hinweis: {brand}.', '')).toBe('markup')
    expect(checkSuggestion(LEGAL, 'Mehr: [schreib uns]({toContact}). **Hinweis:** wir.', '')).toBe('placeholders')
    expect(checkSuggestion(LEGAL, 'Mehr: [schreib uns]({toContact}). **Hinweis:** {brand}.', '')).toBe('')
    expect(checkSuggestion('Close', 'Zu\u200B', 'Schließen')).toBe('')
  })
})
