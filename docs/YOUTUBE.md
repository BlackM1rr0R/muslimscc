# YouTube Shorts yükləyicisi

> **2027-01-02-dən bütün videolar YALNIZ QURANDIR** (`server/quran-queue.js`, `scripts/film/quran-film.js`): gündə 3 Short (ayə / tam qısa surə, ≤ 60 s) + 20:00 1 tam surə. Təfsir, diktor, xəritə yoxdur. Aşağıdakı xəritə / kolleksiya təsvirləri köhnə növbəyə aiddir.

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

## Axtarış görünməsi (SEO): başlıq, təsvir, etiketlər, altyazı (2026-12-30)

Şablonlar bir yerdədir: `server/youtube-seo.js` (test: `tests/unit/server-youtube-seo.test.js`). Dini mətn yalnız yan-faylın
yoxlanmış mətnidir; əlavə olunan sözlər sabit ingiliscə şablonlar, surə adları (Quran.com, `src/data/mushafIndex.js` ilə eyni)
və hadisə adlarıdır (`src/data/seerah.js` ilə sözbəsöz eyni — test yoxlayır). AI / tərcümə yoxdur.

- **Başlıq (≤ 100, açar söz əvvəldə):** xəritə Short-u `The Day of Badr | Quran 3:123 | Animated Seerah Map` (siyər hadisəsi
  deyilsə `Animated Map`); uzun hekayə `The Day of Badr Explained | Quran 3:123-126 | Animated Map & Tafsir Ibn Kathir`;
  kolleksiya `Patience in the Quran | 7 Ayahs with Tafsir Ibn Kathir`; 3D ayə Short-u `Surah Ar-Rum 30:50 | Quran Recitation & Translation`.
  Sığmırsa sondakı hissələr atılır.
- **Təsvir:** 1-ci sətir faktiki qarmaqdır (~150 simvol: "Animated map of the Battle of Badr (2 AH) with Quran 3:123 recited by
  Mishary Rashid Alafasy, the Saheeh International translation and Tafsir Ibn Kathir."), sonra fəsillər (uzun), sözbəsöz ayə /
  təfsir / hədis, mənbələr + "Narration: synthetic voice", saytın səhifəsi (`/en/seerah` — hadisə varsa, `/en/quran/<s>?a=<a>`),
  pleylist keçidi (məlumdursa), sonda 3–5 heşteq (YouTube ilk 3-ü başlığın üstündə göstərir). ≤ 5000 bayt; sığmırsa sözbəsöz
  mətn bütöv çıxarılır.
- **snippet.tags** (cəmi ≤ 500, YouTube sayımı ilə): hadisə, surə, `Quran s:a`, yer adları (seerah.js), Tafsir Ibn Kathir,
  Mishary Alafasy, Saheeh International və s. `defaultLanguage: en`, `defaultAudioLanguage: en` (diktor ingiliscə sintetik
  səsdir), `categoryId: 27`. Əl ilə yükləmədə (panel) dəyişiklik yoxdur.
- **Lokallaşdırılmış başlıqlar** (`part=…,localizations`): yalnız hekayə `STORY_EVENT` xəritəsində olanda (əmin olunanlar) —
  az/ru/ar/tr başlıq = seerah.js hadisə adı + ` | Quran s:a` (başqa söz yoxdur); təsvir ingiliscə ilə eyni.
- **Altyazı (ingiliscə SRT):** render yan-fayla `cues: [{ s, e, text }]` yazır (`scripts/film/films.mjs` `filmCues`/`withCues`:
  Saheeh tərcümə kartları + diktor parçaları, ekrandakı mətnin özü, ≤ 300 simvolluq hissələr). Yan-fayl artıq kompakt JSON-dur;
  ci-gate həddinə (film-meta 8 KB, longfilm-meta 32 KB) sığmırsa cue-lar birləşdirilir, yenə sığmırsa yazılmır. Server
  `FILMS.parseCues` yoxlayır (≤ 400, artan, mətn ≤ 300, `<>`/`-->` yox; yararsızdırsa yalnız altyazı atılır) və yükləmədən
  sonra `captions.insert` (multipart, 400 vahid) çağırır. Xəta yükləməni uğursuz saymır; statusda `captions.lastError`.
- **İcazə:** əlavə (istəyə bağlı) scope indi `https://www.googleapis.com/auth/youtube.force-ssl`-dir (pleylist, altyazı,
  videos.update). Yalnız `youtube.upload` ilə yükləmə əvvəlki kimi işləyir (`scopeOk`); əvvəlki `youtube` scope-u pleylist və
  geri doldurma üçün qəbul olunur, altyazı üçün yox. Panel "Reconnect YouTube to enable subtitles…" göstərir.
- **Köhnə videoların yenilənməsi (geri doldurma):** Admin → YouTube → "Titles and descriptions of older videos" →
  `POST /api/admin/youtube/seo-backfill {confirm, on}` (superadmin, CSRF). Planlayıcı 10 dəqiqədə bir ≤ 5, gündə ≤ 20 video
  (`videos.list` 1 + `videos.update` 50 vahid) yeniləyir — gündəlik 10 000 kvotadan 4 yükləmə (6 400) + 4 altyazı (1 600) +
  pleylist / şəkil qalandan sonra. Yalnız yan-faylı diskdə olan və YouTube-dakı başlığı köhnə formulaya (və ya artıq yenisinə)
  uyğun gələn videolar; sahibin əl ilə dəyişdiyi başlıqlara toxunulmur. `quotaExceeded` → sabaha qədər dayanır. Hamısı bitəndə `done`.

| Marşrut | Rol | |
|---|---|---|
| `POST /api/admin/youtube/seo-backfill` `{confirm, on}` | superadmin | köhnə videoların SEO yenilənməsi |

## Videolar saytda və statistika (2026-12-30)

Kod: `server/youtube-videos.js`, `src/components/media/SiteVideo.jsx`, `src/utils/siteVideos.js`. Test: `tests/unit/server-youtube-videos.test.js`.

- **Hansı film idi:** film id-si, surə, ayə, hadisə **yükləmə anında** `youtube_videos` cədvəlinə yazılır. Növbənin rotasiyası dəyişir,
  ona görə keçmiş gün üçün yuvadan film hesablanmır. Əvvəlki videolar gündəlik yoxlamada yan-fayl + YouTube başlığı ilə tapılır;
  birmənalı deyilsə saytda göstərilmir. Yan-fayllar qısa saxlanır (qısa film 2 gün, uzun 7 gün), ondan köhnə videolar bərpa olunmur.
- **`GET /api/videos/map`** (açıq, 10 dəq keş, dəqiqədə 60): hər hadisə və surə üzrə ən yeni qısa + ən yeni uzun video. Saytda: `/seerah`
  hadisə kartı və surə səhifəsinin sonu. YouTube pleyeri yalnız basanda yüklənir.
- **Gizlədilir:** `EXCLUDED` siyahısı; YouTube-un public olmayan, yerləşdirilə bilməyən, yaş həddi olan, silinmiş və ya hər hansı ölkədə
  bloklanmış saydığı videolar. Yoxlama gündə bir dəfə (21:00-dan sonra, 50 video = 1 vahid).
- **Statistika:** eyni sorğuda baxış / bəyənmə / şərh → `youtube_video_stats` (30 gün saxlanır). Panel hər yuva üçün 7 günlük yaşda baxış
  medianını və video sayını göstərir; 5 videodan az olanda "məlumat azdır". Yükləmə vaxtları avtomatik dəyişmir.
- **İcazə:** `videos.list` `youtube.force-ssl` (və ya `youtube`) scope-u istəyir. Yoxdursa yoxlama və statistika işləmir, yükləmə işləyir.

Instagram Reels və TikTok caption-ları üçün eyni qayda: `server/social-seo.js` (açar sözlü ilk sətir, mövzu heşteqləri sonda —
IG 5–8, TikTok 3–5, spam heşteq yox — "Full tafsir: muslims.cc/en/quran/…" keçidi, ≤ 2200 simvol).

## Cümə

Növbədə Əl-Kəhf surəsinə aid yoxlanmış element **yoxdur**. Cümə ayəsi (62:9) yalnız `c-prayer` kolleksiyasındadır: 2027-01-08-dən sonra
başlayan dövrlərdə o, öz gününə ən yaxın cüməyə çəkilir (`server/longfilm-queue.js` → `pickCollection`), dövrdə yenə bir dəfə çıxır.
Əl-Kəhf filmi üçün rəyçi yoxlamalıdır: seçilən ayələr və rəsmi tərcümə, həmin ayələrin İbn Kəsir mətnindən sözbəsöz cümlələr,
hədis varsa yalnız Buxari / Müslim, xəritə / tema. Cümə günü Kəhf oxumaq rəvayəti Buxari / Müslimdə deyil — növbənin qaydasına uyğun gəlmir.

## Altyazı tr / ru / ar / id (yalnız araşdırma, 2026-12-31)

- Yan-fayldakı `cues` ayə nömrəsi və ayənin öz vaxtını saxlamır — başqa dilin rəsmi tərcüməsini düzgün yerləşdirmək olmur. Əvvəl render hər ayə üçün
  `{ ref, s, e }` yazmalıdır (`scripts/film/films.mjs`).
- Yalnız ayə hissələri altyazılana bilər (`tr.diyanet`, `ru.kuliev`, `quran-uthmani`, `id.indonesian`); təfsir, hədis və bağlayıcı
  mətn üçün rəsmi tərcümə yoxdur — boş qalar. AI tərcümə qadağandır. Nəşrlərin YouTube-da istifadə şərtləri yoxlanmayıb.
- Kvota (`captions.insert` 400 vahid, https://developers.google.com/youtube/v3/determine_quota_cost): indi gündə ≈ 2 900 / 10 000; 4 dil × 4
  video + 6 400 → ≈ 9 300 (sərhəddə); yalnız uzun film + 1 600. Scope: `youtube.force-ssl` — hesab əlavə icazə ilə qoşulubsa kifayətdir.
