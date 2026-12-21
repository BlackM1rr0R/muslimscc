// Səhifələrin ortaq hissəsi: dil, tema, DOM köməkçisi, sayt keçidləri. chrome.* API-si İŞLƏDİLMİR (icazə yoxdur).
import az from '../_locales/az/messages.json'
import en from '../_locales/en/messages.json'
import ru from '../_locales/ru/messages.json'
import tr from '../_locales/tr/messages.json'
import ar from '../_locales/ar/messages.json'
import { pickLang, readSettings } from './logic.js'

const DICT = { az, en, ru, tr, ar }

// Yaddaş bağlı olanda localStorage-in ÖZÜNƏ müraciət də xəta atır
export const store = (() => { try { return globalThis.localStorage } catch { return null } })()

// Chrome Azərbaycan dilini interfeys dili kimi tanımır (chrome.i18n həmişə ingiliscə qaytarardı) —
// ona görə mətnlər eyni _locales fayllarından birbaşa oxunur və dil ayarlardan seçilə bilir.
export function applyPrefs() {
  const s = readSettings(store)
  const lang = pickLang(s.lang, navigator.languages)
  const el = document.documentElement
  el.lang = lang
  el.dir = lang === 'ar' ? 'rtl' : 'ltr'
  if (s.theme === 'auto') delete el.dataset.theme
  else el.dataset.theme = s.theme
  return { s, lang, t: (k) => DICT[lang][k].message }
}

/** h('a', { class, href, text, onclick }, ...uşaqlar) — innerHTML heç yerdə işlədilmir */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue
    if (k === 'text') el.textContent = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...kids.filter((x) => x !== null && x !== undefined && x !== false && x !== ''))
  return el
}
