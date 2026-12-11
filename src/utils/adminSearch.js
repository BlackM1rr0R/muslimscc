// Admin paneli ümumi axtarışının saf hissəsi (components/admin/AdminSearch.jsx) — klient indeksi.
// Məzmun siyahıları (hədis, dua, elan, hadisə) bir dəfə indeksə çevrilir; axtarış — bütün sözlər, diakritikasız.
import { pickLang } from './pickLang'

// AdminUi.adminPick ilə eyni: cari dildə mətn və ya '' — başqa dilə düşmür (komponent faylını idxal etmədən)
const adminPick = (v, lang) => pickLang(v, lang, { warn: false })

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// Axtarış üçün normallaşdırma: kiçik hərf, diakritika atılır (ə→e deyil, amma ç→c, ı/i birləşir)
export const norm = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/\s+/g, ' ').trim()
const allText = (v) => (v && typeof v === 'object' ? LANGS.map((k) => v[k] || '').join(' ') : String(v || ''))

/** Məzmun siyahıları → indeks sətirləri { type:'item', tab, id, title, sub, hay } (bir dəfə qurulur) */
export function buildIndex(lists, lang) {
  const out = []
  const add = (tab, items, title, sub, hay) => {
    for (const x of Array.isArray(items) ? items : []) {
      if (!x || x.id == null) continue
      out.push({ type: 'item', tab, id: x.id, title: title(x) || '—', sub: sub(x) || '', hay: norm(hay(x)) })
    }
  }
  add('hadiths', lists.hadiths, (h) => adminPick(h.text, lang) || h.ar, (h) => h.source, (h) => `${allText(h.text)} ${h.ar || ''} ${h.source || ''}`)
  add('duas', lists.duas, (d) => adminPick(d.text, lang) || d.translit || d.ar, (d) => d.source, (d) => `${allText(d.text)} ${d.ar || ''} ${d.translit || ''} ${d.source || ''}`)
  add('announcements', lists.announcements, (a) => adminPick(a.title, lang) || adminPick(a.message, lang), (a) => adminPick(a.message, lang), (a) => `${allText(a.title)} ${allText(a.message)}`)
  add('events', lists.events, (e) => adminPick(e.name, lang), (e) => adminPick(e.desc, lang), (e) => `${allText(e.name)} ${allText(e.desc)}`)
  return out
}

/** Bütün sözlər haystack-də olmalıdır */
export function matches(hay, q) {
  const words = norm(q).split(' ').filter(Boolean)
  return words.length > 0 && words.every((w) => hay.includes(w))
}

