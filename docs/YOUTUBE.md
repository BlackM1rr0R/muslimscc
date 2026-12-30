# YouTube Shorts yükləyicisi

Kod: `server/youtube.js` (yükləmə, planlayıcı, admin API), `server/socialOauth.js` (Pinterest ilə ortaq OAuth, token, kilid),
`src/components/admin/SocialPublishManager.jsx` (admin bölməsi "YouTube / Pinterest"). Test: `tests/unit/server-social-publish.test.js`.

Günün 3 videosu — Instagram-a gedən EYNİ MP4-lər (`/data/ig-cards`, `.github/workflows/ig-reel.yml`) — sahibin öz YouTube
kanalına yüklənir. Modul faylı yalnız oxuyur. Şaquli və ≤ 3 dəqiqə olduğu üçün YouTube onları özü Shorts sayır
(https://support.google.com/youtube/answer/15424877).

**Susmaya görə tam sönülüdür.** `api.env`-də `YOUTUBE_ENABLED=1` + `YOUTUBE_CLIENT_ID` + `YOUTUBE_CLIENT_SECRET` olmasa heç bir
sorğu getmir. Açarlar olsa da baş admin kanalı qoşub görünməni seçməyincə heç nə yüklənmir.

## Google-un qaydaları (rəsmi sənədlər, 2026-12-21)

**1. Yoxlanmamış layihədən yüklənən video məxfi qalırmı? Xeyr — artıq yox.**
- https://developers.google.com/youtube/v3/revision_history (2 noyabr 2026): "Videos uploaded through the videos.insert method
  from unverified API projects are no longer restricted to private viewing mode. This change reverses the policy announced on
  July 28, 2020…"
- https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits: "…so you don't need an audit to upload public or
  unlisted videos within your default quota."
- Köhnə kömək səhifəsi (https://support.google.com/youtube/answer/7300965) hələ əvvəlki qaydanı yazır. Buna görə ilk videonu
  "Hamı" ilə yükləyib YouTube Studio-da görünməsini yoxlayın.

**2. Kvota.** `videos.insert`-in ayrıca limiti var: gündə 100 yükləmə, hər yükləmə 1 vahid
(https://developers.google.com/youtube/v3/docs/videos/insert, https://developers.google.com/youtube/v3/determine_quota_cost).
Bizə 3 lazımdır. Kanalın öz gündəlik limiti ayrıdır (`uploadLimitExceeded`) — bu halda həmin gün təkrar cəhd olunmur.

**3. TikTok-dakı kimi "yalnız özün üçün olmaz" qaydası varmı? Tapılmadı.** Audit yalnız əlavə kvota üçündür və onun formasında
belə tətbiqlər ayrıca seçimdir: "Internal Company Tool — For proprietary tools exclusively utilized by your organization's
employees and not distributed or sold externally." (https://support.google.com/youtube/contact/yt_api_form)

**4. Google girişi üçün yoxlama lazım deyil — "Personal" rejim.** https://support.google.com/cloud/answer/13464323: "If you are
the only user of your app, you can create your project and OAuth client in Personal mode". Belə tətbiq yalnız onu yaradan Google
hesabı ilə işləyir, yoxlama tələb etmir. https://support.google.com/cloud/answer/15549945: "not subject to the OAuth user cap or
7-day test user token expiration".
- *External + Testing* seçməyin: orada icazə 7 günə bitir (https://developers.google.com/identity/protocols/oauth2).
- 6 ay işlədilməyən icazə də bitir; server onu həftədə bir yeniləyir.

**5. Panelin quruluşu qaydadan gəlir.** Başlıq (≤ 100 simvol, `<` `>` olmaz), təsvir (≤ 5000 bayt) və görünməni istifadəçi seçir,
yükləmə onun açıq razılığı ilədir (https://developers.google.com/youtube/terms/required-minimum-functionality,
https://developers.google.com/youtube/terms/developer-policies). Avtomatik yükləmə buna görə susmaya görə sönülüdür. 90 gün
işlədilməyən layihənin girişini Google məhdudlaşdıra bilər.

**Risk.** Quran videosunda qiraət var; YouTube Content ID hüquq iddiası qoya bilər. Hədis və dua videolarında qiraət yoxdur. İstəsəniz
yalnız onları yükləyin: `YOUTUBE_TIMES=10:00,15:00,off`.

## Sahibin addımları (bir dəfə)

1. **Kanal.** YouTube-da kanalınız olsun. Onu hansı Google hesabı ilə açmısınızsa, aşağıdakı bütün addımları **həmin hesabla** edin.
2. https://console.cloud.google.com → yeni layihə: `muslims-cc-youtube`.
3. *APIs & Services → Library* → **YouTube Data API v3** → *Enable*.
4. *Google Auth Platform* → *Get started* → tətbiqin adı `muslims.cc`, e-poçtunuz. Rejim soruşulanda **Personal** seçin (seçim
   bir dəfəlikdir). Bu seçim görünməsə, dayanın və rəhbərə (lead) deyin.
5. *Clients → Create client* → tip **Web application** → *Authorized redirect URIs*: `https://muslims.cc/api/youtube/callback`
   (dəqiq bu, sonda `/` yox).
6. *Client ID* və *Client secret* — **çata və repoya yazmayın**. Serverdə `/opt/muslimscc/api.env`-ə yazılır:
   ```
   YOUTUBE_ENABLED=1
   YOUTUBE_CLIENT_ID=…
   YOUTUBE_CLIENT_SECRET=…
   ```
   Sonra api konteyneri kəsintisiz yenilənir (docs/TIKTOK.md, addım 6-dakı kimi; adi `docker compose up -d` yox).
7. Admin → **YouTube / Pinterest** → YouTube → **Hesabı qoş** → kanalın hesabını seçin → icazə verin.
8. **Sınaq.** Bir videoda görünməni seçin → **YouTube-a yüklə**. YouTube Studio-da videonu, görünməni və hüquq iddiası olub-olmadığını yoxlayın.
9. Hər şey yaxşıdırsa: görünməni seçib **Avtomatik yükləməni aç**.

## Env

| Env | Susmaya görə | Mənası |
|---|---|---|
| `YOUTUBE_TIMES` | `10:00,15:00,20:00` | Bakı vaxtı, sıra ilə: hədis, dua / Allahın adı, Quran ayələri. `off` — həmin yuva avtomatik yüklənmir. |
| `YOUTUBE_REDIRECT_URI` | `https://muslims.cc/api/youtube/callback` | Yalnız başqa domen üçün; Google-dakı ilə eyni olmalıdır. |

## Necə işləyir

- **Bir dəfə:** `social_posts (network, day, slot) UNIQUE` — kəsintisiz deploydakı iki prosesdən yalnız biri yükləyir.
- **Nəticə bilinmirsə** (videonun baytları gedəndən sonra əlaqə qırılıb) vəziyyət `unknown` olur və avtomatik təkrar **yoxdur**: əvvəlcə
  kanala baxın, video yoxdursa paneldən yükləyin.
- **Token** AES-256-GCM ilə şifrəlidir (açar client secret-dən), loga və brauzerə düşmür. "Hesabı ayır" icazəni Google-da ləğv edir
  və qeydi silir. İcazəni https://myaccount.google.com/permissions-dan da ləğv etmək olar.
- İstifadəçi məlumatı yoxdur; bazada yalnız gün, yuva, vəziyyət, video id-si və görünmə qalır.

| Marşrut | Rol | |
|---|---|---|
| `GET /api/admin/youtube` | admin+ | vəziyyət, günün videoları, qoşulma |
| `GET /api/youtube/connect` · `/callback` | superadmin | Google razılığı |
| `POST /api/admin/youtube/upload` `{confirm, slot, title, description, privacy}` | superadmin | bir video |
| `POST /api/admin/youtube/auto` `{confirm, on, privacy}` | superadmin | gündəlik yükləmə |
| `POST /api/admin/youtube/disconnect` `{confirm}` | superadmin | ayırma |

## Yalnız animasiyalı filmlər (2026-12-26-dan)

Sahibin qərarı ilə köhnə gündəlik postlar dayandırılıb: paylaşılan yalnız `server/films.js`-dəki filmlərdir (`.github/workflows/film.yml`, `scripts/film`). Instagram 18:00 və YouTube avtomatik, TikTok paneldən əl ilə. Yeni film: MP4 (≤ 15 MB) `films` buraxılışına, qeyd `FILMS`-ə öz günü ilə. Geri qaytarmaq: `api.env`-də və repo dəyişənlərində `SOCIAL_FILMS_ONLY=0`.

## Kanal cilası: kadr şəkli, fəsillər, pleylistlər (2026-12-30)

- **Kadr şəkli (uzun film):** `longfilm-render.yml` concat işi filmin ~55%-dəki kadrından `scripts/film/thumb.mjs` (+ `thumb.html`)
  ilə 1280×720 JPEG (≤ 2 MB) qurur: sol tərəfdə tünd keçid, yan-faylın başlığı (" — Quran s:a" kiçik ikinci sətirdə), pirinc /
  perqament vurğu, "muslims.cc". Yeni dini mətn yoxdur. `longfilm.yml` onu `ci-gate longfilm-thumb <gün> <id>` ilə
  `/data/ig-cards/<gün>-long-<id>.jpg`-ə yazır (uzun film faylları ilə eyni TTL). Server uzun video yükləndikdən sonra
  `thumbnails.set` çağırır (youtube.upload scope-u kifayətdir). Xüsusi kadr şəkli üçün **kanal telefonla təsdiqlənməlidir**
  (https://www.youtube.com/verify); yoxsa 403 — video yenə yüklənir, xəta gündə bir dəfə loglanır və statusda `thumbs.lastError`.
- **Fəsillər:** render planı yan-fayla `chapters: [{ t, label }]` yazır (sabit ingiliscə adlar + istinad). Server ≥ 3 fəsil,
  ilki 0:00, hər biri ≥ 10 s olanda təsvirin başlıqdan sonrakı abzasına "0:00 Introduction" sətirlərini qoyur (≤ 5000 bayt).
- **Pleylistlər:** qoşulmada əlavə (istəyə bağlı) `https://www.googleapis.com/auth/youtube` icazəsi istənir. Yükləmə yalnız
  `youtube.upload` ilə də işləyir; əlavə icazə varsa 3 public pleylist ("Seerah & Battle Maps", "Quran Themes",
  "Daily Ayah Shorts") bir dəfə yaradılır (eyni adlı varsa o götürülür) və hər yükləmə uyğun pleylistə əlavə olunur
  (playlistItems.insert, 50 vahid). Köhnə token-lə panel "Reconnect YouTube to enable playlists" göstərir. Yenidən qoşulma
  avtomatik yükləmə razılığını sıfırlayır — qoşulandan sonra "Hər gün avtomatik"-i yenidən açın.
