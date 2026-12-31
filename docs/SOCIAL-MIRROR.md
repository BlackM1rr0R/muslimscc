# Güzgü: Telegram kanalı, Facebook səhifəsi, Threads

Instagram-a avtomatik gedən hər post (kart, film / video, karusel) açıq olan kanallara da **bir dəfə** gedir. Məzmun seçilmir və
yazılmır — eyni fayl, eyni mətn. Story-lər və YouTube-un uzun filmi (Instagram-a getmir) güzgülənmir. Kod: `server/socialMirror.js`.

**Susmaya görə hər kanal SÖNÜLÜDÜR.** Açarı olmayan kanal üçün heç bir sorğu və log yoxdur. Instagram avtoposteri (`IG_ENABLED=1`)
işləməlidir: güzgü ondan qidalanır.

| Kanal | `api.env` açarları |
|---|---|
| Telegram kanalı | `TELEGRAM_BOT_TOKEN` (botun mövcud tokeni) + `TELEGRAM_CHANNEL=@kanal_adı` |
| Facebook səhifəsi | `FB_PAGE_ID` + `FB_PAGE_TOKEN` (istəyə bağlı `FB_API_VERSION`, susmaya görə `v27.0`) |
| Threads | `THREADS_USER_ID` + `THREADS_TOKEN` |

Tokenləri yalnız serverdəki `api.env`-ə yazın — repo hamıya açıqdır. Sonra api kəsintisiz yenilənir (docs/TIKTOK.md, addım 6-dakı kimi;
adi `docker compose up -d` yox). Vəziyyət: Admin → **Instagram** → "Digər kanallar".

## Sahibin addımları

### Telegram kanalı

1. Telegram-da **açıq** (public) kanal yaradın və ona ad verin (`@…`).
2. Kanal → Administratorlar → botu əlavə edin; icazə: yalnız **"Post messages"**.
3. `api.env`: `TELEGRAM_CHANNEL=@kanal_adı`. Bot tokeni artıq varsa, başqa heç nə lazım deyil.

### Facebook səhifəsi

1. Facebook səhifəsi (Page) olmalıdır; siz onun administratorusunuz.
2. Meta Business Settings → **System users** → mövcud istifadəçiyə səhifəni (tam idarə) və tətbiqi təyin edin.
3. **Generate token** → icazələr: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` → müddət "Never".
4. Graph API Explorer-də həmin tokenlə `GET /me/accounts?fields=id,name,access_token` → səhifənin `id`-si və **öz** `access_token`-i.
5. `api.env`: `FB_PAGE_ID=…`, `FB_PAGE_TOKEN=…` (səhifənin tokeni, sistem istifadəçisininki yox).

### Threads

1. developers.facebook.com → tətbiq → **Access the Threads API** use case → `threads_basic` + `threads_content_publish`.
2. App roles → **Threads Tester** kimi öz hesabınızı əlavə edin; Threads → Settings → Website permissions → Invites → qəbul edin.
   Öz hesabınız üçün App Review tələb olunmur.
3. Use case → Settings → **User Token Generator** → uzunmüddətli token və istifadəçi id-si. Bu düymə yoxdursa, rəsmi OAuth yolu:
   https://developers.facebook.com/docs/threads/get-started
4. `api.env`: `THREADS_USER_ID=…`, `THREADS_TOKEN=…`. Token 60 günlükdür; server onu həftədə bir özü yeniləyir (bazada şifrəli).
5. Threads profili **açıq** olmalıdır (gizli profildə icazə 90 gündən sonra bitir; 2027-03-22-dən API yalnız açıq, 18+ profillər üçündür).

## Necə işləyir

- **Bir dəfə:** `social_mirror (network, day, item) UNIQUE` + atom claim — deploy zamanı yanaşı işləyən iki proses eyni postu iki dəfə göndərmir.
- **Təkrar:** 2 / 5 / 15 / 30 dəq, ən çox 5 cəhd; 12 saatdan köhnə post göndərilmir. Göndərişdən sonra nəticə bilinmirsə vəziyyət
  `unknown` olur, avtomatik təkrar **yoxdur** — kanala baxın. İstisna Threads: eyni `creation_id` ikinci post yaratmır.
- **İcazə xətası:** kanal 1 saat dayanır, loga bir dəfə yazılır; digər kanallar və Instagram təsirlənmir.
- **Mətn kəsilmir:** hədd (Telegram 1024, Threads 500) aşılırsa başlıq + keçiddən ibarət qısa variant gedir — mətn kartın özündədir.
- **Gizlilik:** xəta yalnız kodla (`tg_403`, `graph_190`) saxlanır; şəbəkənin cavab mətni və token yazılmır. İstifadəçi məlumatı yoxdur. Sətirlər 90 gün qalır.

Söndürmək: kanalın açarını `api.env`-dən silin.

## Rəsmi sənədlər (2026-12-31 yoxlanılıb)

https://core.telegram.org/bots/api · https://developers.facebook.com/docs/pages-api/posts ·
https://developers.facebook.com/docs/graph-api/reference/page/photos/ · https://developers.facebook.com/docs/video-api/guides/reels-publishing ·
https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived · https://developers.facebook.com/docs/threads/posts ·
https://developers.facebook.com/docs/threads/get-started/long-lived-tokens · https://developers.facebook.com/docs/threads/troubleshooting
