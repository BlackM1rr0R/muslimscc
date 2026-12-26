# TikTok

## Vəziyyət (2026-12-21): videolar ƏL İLƏ paylaşılır

TikTok istehsal (Production) tətbiqini **rədd etdi**, çünki tətbiq yalnız sahibin öz hesabı üçündür. Bu, TikTok-un yazılı qaydasıdır:

- https://developers.tiktok.com/doc/app-review-guidelines — "Apps must not be for private or personal use."
- https://developers.tiktok.com/doc/content-sharing-guidelines — "API Clients must not be limited to test applications and should be
  intended for a wide audience, not limited to internal groups/private use."

Tətbiqin təsvirini dəyişib yenidən göndərmək olmaz: istifadə məqsədi həqiqətən budur, onu gizlətmək yanlış məlumat olardı. API yolu
yalnız TikTok bu qaydanı dəyişsə (və ya saytın hər istifadəçiyə açıq real TikTok funksiyası olsa) yenidən mənalıdır.

### Əl ilə paylaşma — hər gün

Admin → **TikTok** → **Əl ilə paylaş**. TikTok qoşulması, açar və `TIKTOK_ENABLED` **lazım deyil**.

1. Videolar Bakı vaxtı ilə təxminən 06:30-da hazır olur (`.github/workflows/ig-reel.yml`, Instagram ilə eyni fayllar).
2. **Telefonda:** *Mətni kopyala* → *Paylaş* → siyahıdan TikTok → mətni yapışdırın → dərc edin. ("Hazırdır — bir də basın" yazılsa,
   düyməyə ikinci dəfə toxunun.)
   **Kompüterdə:** *Videonu endir* → *TikTok-un yükləmə səhifəsini aç* (https://www.tiktok.com/upload) → faylı seçin → mətni yapışdırın.
3. Videonun altında **Paylaşdım** işarəsini qoyun. İşarə bazadadır — bütün cihazlarda və adminlərdə görünür. API haçansa açılsa,
   işarəli video avtomatik göndərilmir.

| Marşrut | Rol | |
|---|---|---|
| `GET /api/admin/tiktok/manual` | admin+ | günün 3 videosu, mətn, işarələr |
| `GET /api/admin/tiktok/manual/video/:name` (`?dl=1` — endirmə) | admin+ | MP4 (Range ilə) |
| `POST /api/admin/tiktok/manual` `{day, slot, posted}` | admin+ | "Paylaşdım" işarəsi (`tiktok_manual` cədvəli, 180 gün) |

---

Aşağıdakılar **API yolu** haqqındadır — hazırda istifadə olunmur, paneldə "API qoşulması" altında yığılıb.

## API yükləyicisi

Kod: `server/tiktok.js` (OAuth qoşulması, token, planlayıcı, yükləmə, admin API), `src/components/admin/TikTokManager.jsx`
(admin bölməsi "TikTok"). Test: `tests/unit/server-tiktok.test.js`.

Günün **reel videosu** — Instagram-a gedən EYNİ MP4 (`/data/ig-cards/<YYYY-MM-DD>-reel.mp4` + `.json`, `.github/workflows/ig-reel.yml`
GitHub Actions-da çəkir, `ci-gate.sh ig-reel` serverə yazır) — gündə bir dəfə @muslimscc TikTok hesabına göndərilir.
Bu modul faylı **yalnız oxuyur** (`instagramReel.js` köməkçiləri ilə), heç nə çəkmir və dəyişmir.

**Açarlar yoxdursa tam sönülüdür:** `api.env`-də `TIKTOK_ENABLED=1` + `TIKTOK_CLIENT_KEY` + `TIKTOK_CLIENT_SECRET` olmasa
`/api/tiktok/*` → 404, planlayıcı işləmir, TikTok-a heç bir sorğu getmir. Kod hesab qurulmadan deploy oluna bilər.
Açarlar olsa da hesab admin panelindən **qoşulmayana** qədər heç nə göndərilmir.

## Sahibin addımları (bir dəfə)

1. **TikTok hesabı.** Telefonda @muslimscc hesabını yaradın (və ya mövcud hesab). Hesabın özünə toxunulmur — tətbiq yalnız
   video göndərmək icazəsi alır, şifrə heç vaxt lazım deyil.
2. **Developer hesabı.** https://developers.tiktok.com → *Log in* (eyni TikTok hesabı və ya ayrıca developer hesabı) →
   *Manage apps* → **Connect an app / Create app**. Tip: *Web*. Ad: `muslims.cc`, kateqoriya: *Education* / *Lifestyle*,
   təsvir: "Posts the verse-of-the-day video of muslims.cc to our own TikTok account". İkon, Terms URL
   (`https://muslims.cc/en/terms`), Privacy URL (`https://muslims.cc/en/privacy`), Platform: *Web*, Website `https://muslims.cc`.
3. **Məhsullar (Products → Add products):**
   - **Login Kit** → *Redirect URI* (Web): `https://muslims.cc/api/tiktok/callback` (dəqiq bu, sonda `/` YOX, parametr yox).
   - **Content Posting API** → əlavə edin. *Direct Post* ayarını yalnız sonra, birbaşa dərc lazım olanda açın (aşağıda).
4. **Scopes:** `user.info.basic` (susmaya görə), **`video.upload`** (qaralama / inbox rejimi). Birbaşa dərc üçün əlavə olaraq
   **`video.publish`** (Direct Post açılandan sonra).
5. **Sandbox.** Yeni tətbiq əvvəlcə *Sandbox*-dadır: *Sandbox → Target users* bölməsində @muslimscc hesabını əlavə edin
   (yalnız bu hesablar qoşula bilər). Sandbox-da sınaq üçün kifayətdir. Hamı üçün (Production) — *Submit for review*
   (tətbiqin ümumi yoxlaması; video, istifadə təsviri, ekran görüntüləri tələb olunur).
6. **Açarlar serverə.** *App details → Client key* və *Client secret* — **çata və ya repoya YAZMAYIN**. Rəhbər (lead) onları
   serverdə `/opt/muslimscc/api.env`-ə yazır:
   ```
   TIKTOK_ENABLED=1
   TIKTOK_CLIENT_KEY=…
   TIKTOK_CLIENT_SECRET=…
   # istəyə bağlı: TIKTOK_TIME=18:30  TIKTOK_MODE=inbox  TIKTOK_SOURCE=file
   ```
   api.env dəyişikliyi yeni api konteyneri tələb edir (deploy.sh image dəyişməyibsə yenidən yaratmır) — kəsintisiz:
   `docker compose up -d --no-deps --no-recreate --scale api=2 api`, sağlam olanı gözləyin, köhnəni stop + rm.
   **Heç vaxt adi `docker compose up -d` yox** (docs/TEAM.md).
7. **Qoşulma.** Admin paneli → **TikTok** → **TikTok-u qoş** (yalnız baş admin görür) → TikTok səhifəsində @muslimscc ilə
   daxil olun → *Authorize*. Panelə "TikTok hesabı qoşuldu" ilə qayıdırsınız. Bu, bir dəfəlikdir (aşağıda "Token").
8. **Sınaq.** Bu günün videosu hazırdırsa, paneldə **İndi göndər** → bir neçə dəqiqəyə TikTok tətbiqində *Gələnlər (Inbox)*
   bildirişi gəlir → aç → paneldəki **mətni kopyalayıb yapışdırın** → *Post*.
9. **RƏDD EDİLİB (2026-12-21, yuxarıda "Vəziyyət") — audit.** Birbaşa dərc üçün: tətbiqdə *Content Posting API → Direct Post* açın, `video.publish`
   scope-u əlavə edin, tətbiqi **audit**ə göndərin (TikTok-un yoxlaması; ingiliscə təsvir, scope əsaslandırması və demo video
   ssenarisi — **docs/TIKTOK-AUDIT.md**). api.env-ə `TIKTOK_MODE=direct` (təsdiq axını `TIKTOK_APPROVAL=1` direct-də susmaya
   görə açıqdır), paneldən **Yenidən qoş** (yeni scope üçün). Bu andan planlayıcı **heç nə avtomatik dərc etmir** — hər gün
   videolar «Bu günün TikTok videoları» ekranında təsdiq gözləyir; görünməni, qarşılıqlı əlaqəni, açıqlamanı sahib hər dəfə
   özü seçir (aşağıda "Direct Post UX"). Auditə qədər TikTok yalnız `SELF_ONLY` (yalnız mən) qəbul edir və hesab private
   olmalıdır — bax "Audit qaydası" və "Risklər".

## Rejimlər

| Env | Susmaya görə | Mənası |
|---|---|---|
| `TIKTOK_MODE` | `inbox` | `inbox` — video sahibin TikTok *Gələnlər* qutusuna qaralama kimi düşür (`video.upload`), sahib tətbiqdə dərc edir. API caption qəbul ETMİR — mətn admin panelində kopyalanmaq üçün göstərilir. `direct` — birbaşa dərc (`video.publish`), caption = `post_info.title`. |
| `TIKTOK_APPROVAL` | direct-də `1` | Yalnız `direct`: `1` (susmaya görə) — **təsdiq axını**: planlayıcı yuvanı yalnız `ready` (təsdiq gözləyir) edir, TikTok-a sorğu getmir; dərc yalnız admin ekranından, sahibin seçdiyi ayarlarla. `0` — köhnə avtomatik dərc (env ayarları ilə) — TikTok Content Sharing Guidelines-a **uyğun deyil**, audit rədd edə bilər; yalnız sınaq üçün. Inbox rejimində təsiri yoxdur. |
| `TIKTOK_PRIVACY` | `SELF_ONLY` | Yalnız `direct` + `TIKTOK_APPROVAL=0` (təsdiq axınında işlədilmir — görünməni sahib seçir): `SELF_ONLY` / `MUTUAL_FOLLOW_FRIENDS` / `FOLLOWER_OF_CREATOR` / `PUBLIC_TO_EVERYONE`. Hesabın `creator_info`-da qaytardığı seçimlərdə yoxdursa, o gün göndərilmir (`privacy_unavailable`). |
| `TIKTOK_TIMES` | `09:00,14:00,18:30` | Asia/Baku, düz 3 vaxt, sıra ilə yuvalar: **hədis** videosu, **dua / Allahın adı** videosu, **Quran passajı** (tilavətlə). Yuvanı söndürmək: `off` (`off,14:00,18:30`). Yararsızdırsa — susmaya görə. Server o vaxt işləmirdisə, 4 saat ərzində tutur. |
| `TIKTOK_TIME` | `18:30` | Köhnə (tək vaxt): `TIKTOK_TIMES` yoxdursa ayə yuvasının vaxtı. |
| `TIKTOK_SOURCE` | `file` | `file` — FILE_UPLOAD (serverdən PUT, domen təsdiqi lazım deyil). `url` — PULL_FROM_URL: TikTok `https://muslims.cc/api/tiktok/media/<tarix>-reel.mp4`-dən çəkir; developer portalda **URL prefix** `https://muslims.cc/api/tiktok/media/` təsdiqlənməlidir (*Manage apps → URL properties*), yoxsa `url_ownership_unverified`. |
| `TIKTOK_ALLOW` | `comment` | Yalnız `direct` + `TIKTOK_APPROVAL=0` (təsdiq axınında açarlar ekranda işarəsiz başlayır, sahib seçir): icazə verilən qarşılıqlı əlaqə (`comment,duet,stitch`). Duet / stitch susmaya görə bağlıdır (Quran tilavəti üzərində montaj yox). Hesab ayarında bağlıdırsa, həmişə bağlı qalır. |
| `TIKTOK_REDIRECT_URI` | `https://muslims.cc/api/tiktok/callback` | Yalnız başqa domen / lokal sınaq üçün; portaldakı ilə **eyni** olmalıdır. |

## TikTok API — dəqiq (developers.tiktok.com, 2026-11-26 vəziyyəti)

### OAuth v2 (Login Kit, Web)
- Razılıq: `GET https://www.tiktok.com/v2/auth/authorize/?client_key=…&scope=user.info.basic,video.upload&response_type=code&redirect_uri=…&state=…`
  (`disable_auto_auth=1` — razılıq səhifəsi həmişə göstərilir). Redirect URI: https, statik, parametrsiz, `#` yox, ≤ 512 simvol, ən çox 10.
- Qayıdış: `redirect_uri?code=…&scopes=…&state=…` və ya `error=…&error_description=…`.
- Token: `POST https://open.tiktokapis.com/v2/oauth/token/` (`application/x-www-form-urlencoded`): `client_key, client_secret, code,
  grant_type=authorization_code, redirect_uri` → `access_token, expires_in, refresh_token, refresh_expires_in, open_id, scope, token_type=Bearer`.
- Yeniləmə: eyni endpoint, `grant_type=refresh_token, refresh_token` → yeni cüt. **Rotasiya:** hər uğurlu yeniləmə YENİ
  `refresh_token` qaytarır, köhnəsi dərhal etibarsız olur — həmişə sonuncunu saxlayın.
- Ləğv: `POST /v2/oauth/revoke/` (`client_key, client_secret, token`).
- **Müddətlər:** sənəd (2026-11-05): access token **2 saat**, refresh token **180 gün** ("ilk verilmədən"). Köhnə nümunələrdə
  `expires_in: 86400` (24 saat) / `refresh_expires_in: 31536000` (365 gün) görünür. Kod sabit rəqəmə güvənmir — cavabdakı
  `expires_in` / `refresh_expires_in`-i saxlayır.

### Content Posting API (`https://open.tiktokapis.com`, `Authorization: Bearer <access_token>`, `Content-Type: application/json; charset=UTF-8`)
| Endpoint | Scope | Limit | Qeyd |
|---|---|---|---|
| `POST /v2/post/publish/creator_info/query/` | video.publish | 20/dəq | `privacy_level_options`, `max_video_post_duration_sec`, `comment/duet/stitch_disabled`, `creator_nickname`. Direct Post-dan əvvəl MÜTLƏQ. |
| `POST /v2/post/publish/video/init/` (Direct Post) | video.publish | 6/dəq | `post_info` {`title` ≤ 2200 UTF-16, `privacy_level` (creator_info seçimlərindən), `disable_duet/stitch/comment`, `video_cover_timestamp_ms`, `brand_content_toggle` (məcburi), `brand_organic_toggle`, `is_aigc`} + `source_info`. |
| `POST /v2/post/publish/inbox/video/init/` (Upload) | video.upload | 6/dəq | Yalnız `source_info` — **caption yoxdur**. 24 saatda ən çox 5 gözləyən qaralama (`spam_risk_too_many_pending_share`). |
| `POST /v2/post/publish/status/fetch/` | upload/publish | 30/dəq | `{publish_id}` → `status`: `PROCESSING_UPLOAD` / `PROCESSING_DOWNLOAD` / `SEND_TO_USER_INBOX` / `PUBLISH_COMPLETE` / `FAILED` (+ `fail_reason`). |

`source_info`: `FILE_UPLOAD` → `{video_size, chunk_size, total_chunk_count}`, cavabda `upload_url` (1 saat etibarlı);
`PULL_FROM_URL` → `{video_url}` (təsdiqlənmiş domen / URL prefix, https, yönləndirmə yox, 1 saat ərzində endirilməlidir).

**Hissələr (FILE_UPLOAD):** `PUT <upload_url>` + `Content-Type: video/mp4`, `Content-Length`, `Content-Range: bytes <ilk>-<son>/<cəmi>`,
ardıcıl. `< 5 MB` — bütöv (chunk_size = ölçü). Əks halda hər hissə 5–64 MB, `total_chunk_count = floor(video_size / chunk_size)`,
qalıq sonuncu hissəyə (≤ 128 MB), 1–1000 hissə. Cavab: 206 — davam, 201 — hamısı alındı, 5xx — həmin hissəni təkrarla,
403 — upload_url köhnəlib, 416 — Content-Range irəliləyişə uyğun deyil. Kodda: 10 MiB hissə (reel ~ 2–15 MB → adətən 1 PUT).

**Video tələbləri:** MP4 / H.264 (tövsiyə), 23–60 fps, tərəflər 360–4096 px, ≤ 4 GB; hər kəs 3 dəq, bəziləri 5–10 dəq.

**Audit qaydası:** auditdən keçməmiş tətbiqin Direct Post ilə göndərdiyi hər şey **yalnız `SELF_ONLY`** (məxfi) görünür;
24 saatda ən çox 5 istifadəçi; hesab dərc anında private olmalıdır (`unaudited_client_can_only_post_to_private_accounts`).
Inbox (Upload) rejimində dərci sahib özü tətbiqdə edir — görünməni də özü seçir.

## Necə işləyir

- **Qoşulma:** `GET /api/tiktok/connect` (admin sessiyası + superadmin; `Sec-Fetch-Site: cross-site` rədd edilir; admin kukisi
  SameSite=Strict olduğu üçün başqa saytdan keçid sessiyasız gəlir) → state = `<nonce>.<bitmə>.<admin>.<HMAC-SHA256>`
  (açar `TIKTOK_CLIENT_SECRET`-dən törəmə), 10 dəq, nonce bazada **bir dəfəlik** + `__Host-mcc_tt` (HttpOnly, Secure,
  **SameSite=Lax** — TikTok-dan üst səviyyəli qayıdışda gəlir) kukisi ilə brauzerə bağlı (login CSRF yoxdur).
  `GET /api/tiktok/callback` admin kukisini görmür (Strict) — yoxlama state + kuki + nonce ilədir; sonra kod mübadiləsi və
  panelə `303 <ADMIN_PATH>?tiktok=connected|denied|bad_state|exchange_failed|scope_missing`.
- **Token:** `tiktok_state` cədvəlində AES-256-GCM (açar client secret-dən; secret dəyişsə köhnə qeyd açılmır → yenidən qoşun).
  İstifadədən əvvəl ≤ 10 dəq qalıbsa və gündə bir dəfə yenilənir. İki proses (blue/green) eyni anda yeniləməsin deyə bazada
  kilid (`refresh_lock`, 60 s); `invalid_grant` alanda əvvəlcə bazada daha təzə token olub-olmadığı yoxlanır.
  Token, kod, secret heç vaxt loglanmır və admin API-də qaytarılmır.
- **3 yuva (2026-11-27):** hər yuva öz faylını göndərir — hədis `<tarix>-reel-hadith.mp4`, dua / ad `<tarix>-reel-dua.mp4`
  və ya `-name.mp4` (günün növü — instagram.js `kindFor`, 20:00 kartı ilə eyni), ayə `<tarix>-reel.mp4` (hamısını eyni CI
  workflow çəkir — docs/INSTAGRAM.md → "Hədis və dua / Allahın adı videoları"). Hədis / dua caption-u instagram.js-in kart
  caption-u ilə eyni qayda (ingiliscə, saytın verbatim mətni, `— mənbə`, link, ≤ 5 heşteq; tilavət sətri yoxdur).
  Fayl yoxdursa — həmin yuva atlanır (yuva üzrə bir dəfə log), digərləri gedir.
- **Inbox limiti:** TikTok 24 saatda ən çox **5 gözləyən** qaralama qəbul edir (`spam_risk_too_many_pending_share`). Modul
  son 24 saatda `sent` / `processing` (və init edilmiş `claimed`) sətirləri sayır; 5-ə çatıbsa yeni yuva tutulmur (bir dəfə
  log, panel "TikTok limiti doludur" yazır). Gündə 3 video ilə sahib qaralamaları vaxtında dərc edirsə limit dolmur.
  `direct` rejimində bu sayğac işlədilmir.
- **Gündəlik (ayə yuvası):** 30 saniyədə bir; yuvanın vaxtından sonra 4 saat ərzində, fayl varsa: caption (alquran.cloud, ingiliscə,
  dəyişdirilmədən: başlıq + ərəbcə + Asad tərcüməsi + `— Surə s:a` + "Read on the site: https://muslims.cc/en/quran?…" +
  "Recitation: Mishary Rashid Alafasy" + ≤ 5 heşteq; instagram.js-in reel caption qaydası) → (direct: creator_info) → init →
  PUT hissələr → status (~4 dəq). Bitməyibsə `processing`, sonra 30 dəqdən bir 3 gün izlənir (inbox: `sent` → sahib dərc
  edəndə `published`).
- **Bir dəfə:** `tiktok_slot_posts (day, slot) UNIQUE` — `INSERT OR IGNORE` ilə tutan proses göndərir; yarımçıq sətir 15 dəq
  sonra yenidən götürülür. Köhnə `tiktok_posts` (gün UNIQUE) cədvəlindəki həmin günün sətri ayə yuvası sayılır (ikinci dəfə
  getmir); köhnə cədvəl yalnız oxunur və 180 gündən sonra təmizlənir.
- **Xətalar:** 5xx / şəbəkə / `rate_limit_exceeded` → 2 / 5 / 15 / 30 dəq fasilə, ≤ 5 cəhd. `access_token_invalid` → bir dəfə
  məcburi yeniləmə + təkrar. Yenə də, ya `scope_not_authorized`, `invalid_grant`, `auth_removed` → **planlayıcı dayanır**,
  bir dəfə loglanır, panel "yenidən qoşun" göstərir (yeni qoşulma bloku açır). Gündəlik limit (`spam_risk_too_many_posts`,
  `spam_risk_too_many_pending_share`, `reached_active_user_cap`) və konfiqurasiya xətaları (`unaudited_client…`,
  `privacy_level_option_mismatch`, `privacy_unavailable`, `duration_too_long`, `url_ownership_unverified`, `spam_risk*`) →
  o gün `failed`, növbəti gün yenidən.
- **Cədvəllər:** `tiktok_slot_posts` (gün, yuva, növ, rejim, element, caption, publish_id, status; 180 gün), köhnə `tiktok_posts`, `tiktok_state` (token — şifrəli,
  hesabın görünən adı, avtorizasiya xətası, OAuth nonce-ları 3 gün). İstifadəçi məlumatı yoxdur — `users`-ə bağlı deyil,
  hesab ixracına / xülasəyə düşmür. Miqrasiya yoxdur (`CREATE TABLE IF NOT EXISTS`).
- **nginx:** hamısı `/api/` prefiksindədir; callback-in uzantısı yoxdur, `.mp4` statik regex qaydasında deyil — ayrıca location lazım deyil.

## Admin API

| Marşrut | Rol | |
|---|---|---|
| `GET /api/admin/tiktok` | admin+ | vəziyyət, hesab adı, token müddətləri (dəyərsiz), `slots` (3 yuva: vaxt, növ, fayl, göndəriş, caption), `pending` (inbox sayğacı), `today` (ayə yuvası — köhnə klientlər üçün), son göndərişlər |
| `GET /api/tiktok/connect` | superadmin | TikTok razılıq səhifəsinə 302 |
| `POST /api/admin/tiktok/post` `{confirm:true, slot?}` | superadmin | yuvanın (`hadith` / `extra` / `ayah`; yoxdursa `ayah`) bu günkü videosunu indi göndər (gündə / yuvada bir dəfə, eyni sətir), 202; `bad_slot`, `reel_missing`, `pending_limit` |
| `POST /api/admin/tiktok/disconnect` `{confirm:true}` | superadmin | revoke + token silinir |
| `GET /api/admin/tiktok/approval` | superadmin | təsdiq ekranı: **təzə** `creator_info` (nickname, username, avatar, `privacy_level_options`, `comment/duet/stitch_disabled`, `max_video_post_duration_sec`) + bu günün faylı olan yuvaları (fayl, müddət, `durationOk`, hazır caption, vəziyyət, `approvable`). Saatda ≤ 60. `creatorError` — TikTok hazırda dərcə icazə vermir. 409: `not_direct` / `not_connected` / `auth_error` |
| `GET /api/admin/tiktok/video/<ad>.mp4` | superadmin | önizləmə (Range dəstəyi, `no-store`); ad `VIDEO_MP4_RE` + mövcud, yararlı fayl (media marşrutu ilə eyni yoxlama) |
| `POST /api/admin/tiktok/publish` `{confirm:true, slots:[…], captions:{slot: mətn}, choice:{privacy, allowComment, allowDuet, allowStitch, commercial, yourBrand, brandedContent}}` | superadmin | açıq təsdiq: təzə `creator_info` ilə yoxlama (`validateChoice`) → sətirlər tutulur → arxa planda Direct Post (dəqiq bu dəyərlərlə, init-dən dərhal əvvəl yenə `creator_info`), 202. 400: `privacy_required`, `privacy_not_allowed`, `comment_disabled` / `duet_disabled` / `stitch_disabled`, `disclosure_required`, `bad_disclosure`, `branded_private`, `bad_caption`, `duration_too_long`, `bad_slot`, `bad_param`; 409: `already`, `reel_missing`, `creator_unavailable`. `/post` ilə eyni limit (saatda 6) |

Təsdiq axınında `POST /api/admin/tiktok/post` → 409 `approval_required` (env ayarları ilə dərc yoxdur); paneldə "İndi göndər" görünmür.

## Direct Post UX — TikTok Content Sharing Guidelines yoxlama siyahısı

Mənbələr (2026-11-30 oxunub): [Content Sharing Guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines),
[Direct Post API](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post),
[Query Creator Info](https://developers.tiktok.com/doc/content-posting-api-reference-query-creator-info).
Ekran: admin paneli → TikTok → **«Bu günün TikTok videoları»** (`TikTokManager.jsx → Approval`); server: `tiktok.js →
approvalData / approvePublish / validateChoice`.

| # | Tələb (TikTok) | Bizdə |
|---|---|---|
| 1 | Dərc səhifəsi render olunanda **ən son creator_info** alınmalıdır | ✅ ekran açılanda və "Yenilə" ilə `GET /approval` təzə `creator_info` çağırır; dərc sorğusunda və init-dən dərhal əvvəl yenə |
| 2 | Yaradıcının **nickname**-i göstərilməlidir (hansı hesaba gedir) | ✅ avatar (`creator_avatar_url`, https) + nickname + @username, "Video bu TikTok hesabına dərc olunacaq" |
| 3 | creator_info "indi dərc edə bilməz" deyirsə — dərci dayandır, sonra cəhd etməyi təklif et | ✅ `creatorError` (məs. `spam_risk_too_many_posts`, `reached_active_user_cap`) → xəbərdarlıq, ayarlar və düymələr gizlənir |
| 4 | Video müddəti `max_video_post_duration_sec` ilə yoxlanmalıdır | ✅ `durationOk` → kartda xəbərdarlıq, "Dərc et" bağlı; serverdə `duration_too_long` |
| 5 | **Başlıq** — istifadəçi daxil edə / dəyişə bilməlidir; əvvəlcədən doldurulmuş mətn redaktə olunmalıdır | ✅ textarea (hazır caption-la doldurulur), ≤ 2200 UTF-16 (`maxLength` + sayğac + serverdə `validCaption`) |
| 6 | **Görünmə** — `privacy_level_options`-dan açılan siyahı, **susmaya görə dəyər YOXDUR** | ✅ `<select>` "Seçin…" boş, seçilməyincə "Dərc et" bağlı; serverdə `privacy_required` / `privacy_not_allowed` |
| 7 | **Comment / Duet / Stitch** — heç biri susmaya görə işarəli deyil; hesabda bağlıdırsa — **boz və bağlı** | ✅ üçü də işarəsiz başlayır; `*_disabled` → `disabled` + boz + "TikTok ayarlarınızda bağlıdır"; serverdə açıq göndərilsə rədd |
| 8 | **Kommersiya açıqlaması** açarı — susmaya görə **bağlı** | ✅ `AdminSwitch` bağlı başlayır |
| 9 | Açıq olanda iki seçim: **Your brand**, **Branded content** (ikisi də ola bilər) | ✅ iki checkbox + TikTok-un izah mətni |
| 10 | Etiket: Your brand → "Your photo/video will be labeled as 'Promotional content'"; Branded (və ya ikisi) → "… 'Paid partnership'" | ✅ seçimə görə canlı mətn (en — dəqiq TikTok ifadəsi) |
| 11 | Açıqdır, heç nə seçilməyib → dərc düyməsi bağlı; ipucu "You need to indicate if your content promotes yourself, a third party, or both" | ✅ düymə bağlı + `title` ipucu + görünən qeyd; serverdə `disclosure_required` |
| 12 | Branded content **private ola bilməz**: "Yalnız mən" seçilibsə Branded bağlı (izahla); Branded seçilibsə "only me" bağlı, hover: "Branded content visibility cannot be set to private." | ✅ hər iki istiqamət; serverdə `branded_private` |
| 13 | **Bəyannamə** dərc düyməsindən əvvəl: "By posting, you agree to TikTok's Music Usage Confirmation" (keçidlə) | ✅ hər "Dərc et" və "Hamısını dərc et" düyməsinin üstündə, keçid tiktok.com/legal/…/music-usage-confirmation |
| 14 | Branded content seçilibsə: "By posting, you agree to TikTok's Branded Content Policy and Music Usage Confirmation" (hər ikisi keçid); yalnız Your brand — adi musiqi bəyannaməsi | ✅ `Declaration` komponenti |
| 15 | Dərcdən əvvəl məzmunun **önizləməsi** | ✅ `<video controls>` — `GET /api/admin/tiktok/video/<ad>` (admin sessiyası) |
| 16 | İstifadəçi **açıq razılıq vermədən** heç nə göndərilmir (avtomatik dərc yoxdur) | ✅ planlayıcı yalnız `ready` edir; dərc yalnız "Dərc et" / «Hamısını dərc et» basılanda, `confirm:true` ilə; avtomatik təkrar da yoxdur (xəta → `failed`, yenidən basmaq lazımdır) |
| 17 | Emalın bir neçə dəqiqə çəkə biləcəyi və profildə gec görünə biləcəyi bildirilməlidir; status izlənməlidir | ✅ göndərişdən sonra mesaj; status API sorğusu (~4 dəq, sonra 30 dəqdən bir 3 gün), ekran 8 s-dən bir öz statusumuzu yeniləyir |
| 18 | Məzmuna promo watermark / loqo / link əlavə edilməməlidir | ⚠️ reel kadrında "muslims.cc" yazısı varsa — risk (bax "Risklər"; TikTok üçün yazısız variant render agentindədir). Caption-dakı keçid istifadəçi tərəfindən silinə bilər (redaktə) |
| 19 | Auditsiz: yalnız `SELF_ONLY`, 24 saatda ≤ 5 istifadəçi, hesab private | ℹ️ TikTok tərəfi; ekranda seçimlər `creator_info`-dan gəlir |
| 20 | Gündə ~15 dərc / hesab limiti (bütün klientlər birlikdə) | ℹ️ bizdə gündə ≤ 3 |

Qeyd: `is_aigc` həmişə `false` (videolar saytın mətni + tilavətlə avtomatik qurulur, süni intellektlə yaradılmır);
`video_cover_timestamp_ms` — son saniyədən 1 s əvvəl.

## Təsdiq axını — necə işləyir

1. **Planlayıcı** (`tick`, `TIKTOK_APPROVAL=1`): yuvanın vaxtında fayl varsa `tiktok_slot_posts`-a `status='ready'` sətri
   (`INSERT OR IGNORE`, iki proses — bir dəfə) + caption əvvəlcədən hazırlanır; **TikTok-a sorğu yoxdur**. Bir dəfə log:
   "təsdiq gözləyir". Yarımçıq qalmış təsdiqli dərc (`claimed` > 15 dəq, proses öldü) yenidən `ready` (`interrupted`).
2. **Ekran** (`GET /approval`): təzə `creator_info` + bu günün faylı olan yuvaları (vaxtı hələ çatmamış, amma faylı hazır
   yuva da göstərilir və təsdiqlənə bilər).
3. **Dərc** (`POST /publish`): formal yoxlama → təzə `creator_info` → `validateChoice` + müddət + caption → hamısı keçərlidirsə
   sətirlər atom tutulur (`ready` / `failed` / yeni → `claimed`), seçim `tiktok_state`-də `choice:<gün>:<yuva>` (3 gün) —
   statusda "Seçilmiş görünmə" kimi göstərilir. Arxa planda ardıcıl: init-dən dərhal əvvəl yenə `creator_info` + yoxlama →
   `video/init` (`post_info` = dəqiq seçim, `title` = redaktə olunmuş mətn) → PUT → status. Nəticə: `published` / `processing`
   (izlənir) / `failed` (yenidən təsdiqlənə bilər). Yeni sütun / miqrasiya yoxdur.
4. «Hamısını dərc et» — eyni ayarlar bütün dərc oluna bilən videolara, hər birinin öz mətni ilə; yenə də açıq kliklə.

## Risklər və məhdudiyyətlər

- **TikTok-un "Intended Use" qaydası** Direct Post üçün deyir: "A utility tool to help upload contents to the account(s) you or
  your team manages" qəbul edilmir və API müştərisi geniş auditoriya üçün olmalıdır. Yəni öz hesabına avtomatik dərc üçün
  **audit rədd oluna bilər**. Inbox rejimi (qaralama, sahib özü dərc edir) bu riskdən asılı deyil — susmaya görə odur.
- **Watermark qaydası:** TikTok-a göndərilən məzmunda brend adı, loqo, link və ya reklam mətni olmamalıdır. Reel kadrında
  "muslims.cc" yazısı varsa, audit zamanı problem ola bilər (render ayrıca agentdədir — lazım olsa TikTok üçün yazısız variant).
- **FILE_UPLOAD vs PULL_FROM_URL:** sənəd "video artıq serverinizdədirsə PULL_FROM_URL işlədin" deyir. Audit üçün `TIKTOK_SOURCE=url`
  + URL prefix təsdiqi daha uyğundur; FILE_UPLOAD domen təsdiqsiz işləyir və sandbox / inbox üçün sadədir.
- Inbox rejimində caption avtomatik qoyulmur (API sahəsi yoxdur) — paneldən kopyalanır.
- Refresh token 180 gündən sonra (sənəd: "ilk verilmədən") bitə bilər — panel 14 gün qalmış "tezliklə yenidən qoşun" yazır.
- `TIKTOK_CLIENT_SECRET` dəyişsə, saxlanmış token açılmır → yenidən qoşulmaq lazımdır.

## Yalnız animasiyalı filmlər (2026-12-26-dan)

Sahibin qərarı ilə köhnə gündəlik postlar dayandırılıb: paylaşılan yalnız `server/films.js`-dəki filmlərdir (`.github/workflows/film.yml`, `scripts/film`). Instagram 18:00 və YouTube avtomatik, TikTok paneldən əl ilə. Yeni film: MP4 (≤ 15 MB) `films` buraxılışına, qeyd `FILMS`-ə öz günü ilə. Geri qaytarmaq: `api.env`-də və repo dəyişənlərində `SOCIAL_FILMS_ONLY=0`.
