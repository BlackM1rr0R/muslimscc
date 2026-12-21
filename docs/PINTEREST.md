# Pinterest pinləri

Kod: `server/pinterest.js`, `server/socialOauth.js` (YouTube ilə ortaq OAuth), `src/components/admin/SocialPublishManager.jsx`
(admin bölməsi "YouTube / Pinterest"). Test: `tests/unit/server-social-publish.test.js`.

Günün ayə, hədis və dua / Allahın adı kartı (Instagram kartlarının eynisi) sahibin seçdiyi lövhəyə pin kimi əlavə olunur. Hər pin
muslims.cc-dəki öz səhifəsinə aparır.

**Susmaya görə tam sönülüdür:** `PINTEREST_ENABLED=1` + `PINTEREST_APP_ID` + `PINTEREST_APP_SECRET` olmasa heç bir sorğu getmir.

## Pinterest-in qaydaları (rəsmi sənədlər, 2026-12-21)

- **Trial (ilk giriş):** yaradılan pin və lövhələr "visible only to creator" — onları **yalnız siz görürsünüz**. Hamıya açıq pin üçün
  **Standard** giriş lazımdır. https://developers.pinterest.com/docs/getting-started/access-tiers/
- **Limit:** Trial — gündə 1000 sorğu; Standard — hər istifadəçi üçün saniyədə 100
  (https://developers.pinterest.com/docs/reference/rate-limits/).
- **Yalnız öz hesabınız üçün olmaz? Olar.** Həmin access-tiers səhifəsi: "If you are the only intended user of the Pinterest API, we
  will still require a video recording of the OAuth flow. We accept screen recordings of calls on your terminal or through tools
  such as Postman."
- **Avtomatik pin olmaz.** https://policy.pinterest.com/en/developer-guidelines: "the end user must choose each Pin to be published".
  Buna görə planlayıcı yoxdur — hər pini paneldə özünüz işarələyirsiniz.
- **Pinterest-dən gələni saxlamaq olmaz** (həmin səhifə: "you may not store any information accessed through any Pinterest Materials").
  Lövhələr və hesab adı hər dəfə canlı soruşulur; bazada yalnız öz qeydimiz var: gün, yuva, vəziyyət.
- 2026-09-14-dən sonra yaradılan tətbiqlərdə adi (biznes olmayan) hesab `403 PINNER_DATA_ACCESS_DENIED` ala bilər — **biznes hesabı** işlədin.

## Daha asan yol: RSS (API-siz, hələ qurulmayıb)

Pinterest biznes hesabı təsdiqlənmiş saytın RSS lentindən pinləri özü yarada bilir: gündə 200-ə qədər, 24 saat ərzində, API tətbiqi və
Standard yoxlaması olmadan (https://help.pinterest.com/en/business/article/auto-publish-pins-from-your-rss-feed). Bunun üçün saytda
şəkilli RSS lenti lazımdır. Avtomatik pin istəyirsinizsə, düzgün yol budur.

## Sahibin addımları (API yolu)

1. https://www.pinterest.com → **biznes hesabı** (pulsuz) → *Settings → Claimed accounts* → `muslims.cc`-ni təsdiqləyin. Pinlər üçün
   lövhə yaradın.
2. https://developers.pinterest.com → *My apps → Connect app*. Ad: `muslims.cc`. Təsviri düz yazın: "Publishes the daily verse, hadith and
   dua cards of muslims.cc to our own Pinterest account. We are the only user." Privacy policy: `https://muslims.cc/en/privacy`.
3. Trial təsdiqini gözləyin → tətbiqdə *Redirect URI*: `https://muslims.cc/api/pinterest/callback` (dəqiq bu).
4. *App ID* və *App secret key* — **çata və repoya yazmayın**. Serverdə `/opt/muslimscc/api.env`:
   ```
   PINTEREST_ENABLED=1
   PINTEREST_APP_ID=…
   PINTEREST_APP_SECRET=…
   ```
   Sonra api konteyneri kəsintisiz yenilənir (docs/TIKTOK.md, addım 6).
5. Admin → **YouTube / Pinterest** → Pinterest → **Hesabı qoş** → icazə verin → lövhəni seçin → **Bu günün kartlarını göstər** →
   istədiyinizi işarələyin → paylaşın. Trial-da pini yalnız siz görürsünüz.
6. **Standard üçün:** 5-ci addımı əvvəldən axıra ekran videosuna çəkin (qoşulma, icazə səhifəsi, lövhə, pinin yaranması; açar və şifrə
   görünməsin) → tətbiqdə *Upgrade access* → videonu göndərin. Təsdiqdən sonra pinlər hamıya görünür.

## Env

| Env | Susmaya görə | Mənası |
|---|---|---|
| `PINTEREST_LANG` | `en` | Kartların, mətnin və keçidin dili: `en`, `az`, `ru`, `tr`, `ar` |
| `PINTEREST_SANDBOX` | — | `1` — api-sandbox.pinterest.com (yalnız sınaq) |
| `PINTEREST_REDIRECT_URI` | `https://muslims.cc/api/pinterest/callback` | Yalnız başqa domen üçün |

## Necə işləyir

- **Bir dəfə:** `social_posts (network, day, slot) UNIQUE`. Nəticə bilinmirsə `unknown` — təkrar etməzdən əvvəl lövhəyə baxın.
- **Token** şifrəlidir (AES-256-GCM), 30 gün işləyir; yeniləmə icazəsi 60 gündür və həftədə bir yenilənir. "Hesabı ayır" qeydi silir.

| Marşrut | Rol | |
|---|---|---|
| `GET /api/admin/pinterest` | admin+ | vəziyyət |
| `GET /api/pinterest/connect` · `/callback` | superadmin | Pinterest razılığı |
| `GET /api/admin/pinterest/boards` · `/cards` · `/card/:slot` | superadmin | lövhələr (canlı), günün kartları, şəkil |
| `POST /api/admin/pinterest/publish` `{confirm, boardId, pins:[{slot, title, description}]}` | superadmin | seçilmiş pinlər |
| `POST /api/admin/pinterest/disconnect` `{confirm}` | superadmin | ayırma |
