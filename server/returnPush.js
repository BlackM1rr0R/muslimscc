// ═══════════════════════════════════════════════════════
// "Qaldığın yerdən davam et" — KÖNÜLLÜ, yumşaq qayıdış bildirişi (susmaya görə sönülü).
//
// Abunəlikdə prefs.back = 'YYYY-MM-DD' (saytın son açıldığı GÜN — saat yoxdur) | false. Tarixi yalnız
// klient, yalnız seçim açıq olanda göndərir (src/api/push.js → syncPushSeen); söndürüləndə silinir.
//
// QAYDALAR:
//   • sayt ən azı AWAY_DAYS (7) gün açılmayıbsa; iki bildiriş arası da ən azı GAP_DAYS (7) gün;
//   • ardıcıl MAX_UNANSWERED (3) bildirişdən sonra — sükut (sayt yenidən açılana qədər: seen dəyişir);
//   • yalnız gündüz: abunəçinin öz yerli vaxtı ilə 11:00–11:59 (gecə, sübh, axşam heç vaxt);
//   • mətn neytraldır: danlaq, sıra (streak), "darıxdıq", dini təzyiq yoxdur.
//
// BİR DƏFƏ: deploy zamanı iki api prosesi eyni bazada yanaşı işləyir (bax pushClaims.js) — burada da
// göndərmə haqqı bazada ATOM tutulur (şərtli UPSERT: changes === 1 olan proses göndərir). pushClaims 3
// gündən sonra təmizlənir, bura isə həftəlik aralıq və cavabsız say lazımdır — ona görə öz cədvəli var.
// Cədvəldə endpoint yox, SHA-256 həşi; abunəlik və ya seçim yoxdursa sətir silinir (purge).
// tests/unit/server-return-push.test.js
// ═══════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const { LANGS } = require('./prayer-utils')

const AWAY_DAYS = 7
const GAP_DAYS = 7
const MAX_UNANSWERED = 3
const SEND_HOUR = '11'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
/** 'YYYY-MM-DD' → UTC gün nömrəsi | null (mövcud olmayan tarix də null) */
function dayNo(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return null
  const t = Date.parse(`${s}T00:00:00Z`)
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? t / 864e5 : null
}

/** Abunəlikdəki seçim → son açılış günü | null (sönülü) */
const normBack = (v) => (dayNo(v) == null ? null : v)

/** Bu gün bildiriş üçün kifayət qədər vaxt keçibmi (saf) */
function isAway(seen, today) {
  const a = dayNo(seen), b = dayNo(today)
  return a != null && b != null && b - a >= AWAY_DAYS
}

const isSendTime = (hhmm) => String(hhmm || '').slice(0, 3) === `${SEND_HOUR}:`

const TEXTS = {
  az: { title: 'Qaldığınız yerdən davam edin', body: 'Oxuduğunuz yer və seçimləriniz saxlanılıb. Bu xatırlatmanı bildiriş ayarlarından söndürə bilərsiniz.' },
  en: { title: 'Continue where you left off', body: 'Your place and your choices are saved. You can turn this reminder off in the notification settings.' },
  ru: { title: 'Продолжите с того места, где остановились', body: 'Ваше место и выбор сохранены. Это напоминание можно отключить в настройках уведомлений.' },
  ar: { title: 'تابع من حيث توقفت', body: 'موضعك واختياراتك محفوظة. يمكنك إيقاف هذا التذكير من إعدادات الإشعارات.' },
  tr: { title: 'Kaldığınız yerden devam edin', body: 'Kaldığınız yer ve seçimleriniz kayıtlı. Bu hatırlatmayı bildirim ayarlarından kapatabilirsiniz.' },
}

function buildReturnMessage(lang, icons = {}) {
  const L = LANGS.includes(lang) ? lang : 'az'
  const url = L === 'az' ? '/' : `/${L}`
  return {
    notification: { ...TEXTS[L] },
    data: { kind: 'return', tag: 'return', url },
    webpush: {
      // Axşama qədər çatmasa — mənasızdır (gecə gəlməsin)
      headers: { TTL: '21600', Urgency: 'low' },
      notification: { ...icons, tag: 'return' },
      link: url,
    },
  }
}

const hash = (endpoint) => crypto.createHash('sha256').update(String(endpoint)).digest('base64url')

function createReturnPush(db) {
  const raw = db.raw || db
  raw.exec('CREATE TABLE IF NOT EXISTS return_push (k TEXT PRIMARY KEY, seen TEXT NOT NULL, last TEXT NOT NULL, n INTEGER NOT NULL) WITHOUT ROWID')
  const claimSt = raw.prepare(`INSERT INTO return_push (k, seen, last, n) VALUES (?, ?, ?, 1)
    ON CONFLICT(k) DO UPDATE SET n = CASE WHEN seen = excluded.seen THEN n + 1 ELSE 1 END, seen = excluded.seen, last = excluded.last
    WHERE julianday(excluded.last) - julianday(last) >= ${GAP_DAYS} AND (seen <> excluded.seen OR n < ${MAX_UNANSWERED})`)
  const keysSt = raw.prepare('SELECT k FROM return_push')
  const delSt = raw.prepare('DELETE FROM return_push WHERE k = ?')
  // Bu gün artıq yoxlananlar — saat ərzində hər 20 saniyədə bazaya yazma cəhdi olmasın
  let checked = new Set()
  let checkedHour = 0

  /** Göndərmə haqqını tut: true — yalnız bu proses, yalnız indi göndərir */
  const claim = (endpoint, seen, today) => isAway(seen, today) && claimSt.run(hash(endpoint), seen, today).changes === 1

  return {
    claim,
    /**
     * Bir yer qrupunun vaxtı çatan abunəçilərinə göndər. fresh(id) — abunəliyin bazadakı ən təzə seen dəyəri
     * (siyahı 10 dəqiqəlik keşdəndir; istifadəçi indicə saytı aça bilər). deliver(entries, msg, label).
     */
    async run(entries, now, { fresh, deliver, icons = {}, clock = Date.now }) {
      if (!isSendTime(now.hhmm)) return 0
      const h = Math.floor(clock() / 36e5)
      if (h - checkedHour >= 2) { checked = new Set(); checkedHour = h }
      const byLang = new Map()
      for (const e of entries) {
        if (!e.back || !isAway(e.back, now.dateKey)) continue
        const ck = `${e.id}|${now.dateKey}`
        if (checked.has(ck)) continue
        checked.add(ck)
        if (!claim(e.id, normBack(fresh(e.id)), now.dateKey)) continue
        if (!byLang.has(e.lang)) byLang.set(e.lang, [])
        byLang.get(e.lang).push(e)
      }
      let n = 0
      for (const [lang, list] of byLang) {
        await deliver(list, buildReturnMessage(lang, icons), `return [${lang}]`)
        n += list.length
      }
      return n
    },
    /** Abunəliyi və ya seçimi olmayanların qeydini sil. subs — [{ id, back }] */
    purge(subs) {
      const live = new Set(subs.filter((s) => normBack(s.back)).map((s) => hash(s.id)))
      let n = 0
      for (const { k } of keysSt.all()) if (!live.has(k)) n += Number(delSt.run(k).changes)
      return n
    },
  }
}

module.exports = { AWAY_DAYS, GAP_DAYS, MAX_UNANSWERED, SEND_HOUR, TEXTS, normBack, isAway, isSendTime, buildReturnMessage, createReturnPush }
