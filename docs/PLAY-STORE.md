# Google Play tətbiqi (Trusted Web Activity)

Tətbiq ayrıca yazılmır: Android qabığı mövcud saytı (muslims.cc) Chrome ilə tam ekranda açır. Sayt yenilənəndə
tətbiqin məzmunu da yenilənir. Aşağıdakı qaydalar 21 dekabr 2026-da Google-un rəsmi səhifələrindən oxunub;
göndərməzdən əvvəl keçidləri yenidən açıb yoxlayın.

## Qısa cavab

- Ən azı **iki həftə** test müddəti nəzərdə tutun: yeni şəxsi hesabda 12 testçi 14 gün fasiləsiz qoşulu qalmalıdır. Ondan sonra Google baxışı gəlir.
- Hesab üçün birdəfəlik **25 $**, şəxsiyyət sənədi və əsl Android telefon lazımdır.
- Google tətbiqi rədd edə bilər. Əsas risklər aşağıda açıq yazılıb.

## Addımlar

### Yalnız siz edə bilərsiniz

1. **Hesab növünü seçin.** Şəxsi hesab sadədir, amma 12 testçi / 14 gün tələbi var. Təşkilat hesabında bu test tələbi yoxdur, amma pulsuz verilən D-U-N-S nömrəsi və təşkilat sənədi lazımdır. Seçimdən əvvəl "Risklər" bölməsinin 1-ci bəndini oxuyun.
2. **Play Console hesabı açın** (18 yaşdan yuxarı, 25 $). Azərbaycan qeydiyyata icazə verilən ölkələrdəndir. Google hüquqi adınızla şəxsiyyət sənədi istəyə bilər; məlumat səhv olsa, 25 $ qaytarılmır.
3. **Hesabı təsdiqləyin:** şəxsiyyət, e-poçt, telefon. Yeni şəxsi hesabda Play Console tətbiqini root olunmamış, Android 10 və ya daha yeni telefonda açıb cihazı da təsdiqləyin.
4. **İmza açarını yaradın və saxlayın** (aşağıda "Yığmaq"). Açarı və parolu heç kimə, o cümlədən mənə göndərməyin; iki ayrı yerdə nüsxəsini saxlayın.
5. **Barmaq izlərini mənə verin** (bunlar sirr deyil, açıq fayla yazılır): Play Console → App signing bölməsindəki "App signing key certificate" və "Upload key certificate" SHA-256 dəyərləri.
6. **Formaları doldurun** (hazır cavablar aşağıdadır), test siyahısını yaradın, 12 nəfər tapın, 14 gün gözləyin, sonra "Apply for production" düyməsini basın və testlə bağlı sualları cavablandırın.

### Mən edə bilərəm

- Barmaq izini `.env.public` faylına yazıb saytı yeniləmək və `https://muslims.cc/.well-known/assetlinks.json` ünvanını yoxlamaq.
- 1080×1920 ekran şəkilləri və 1024×500 başlıq şəkli hazırlamaq (canlı varlıq təsviri olmadan).
- Testçilərin tapdığı səhvləri düzəltmək, hədəf Android versiyası dəyişəndə `twa/twa-manifest.json`-u yeniləmək.

### Artıq hazırdır

- `twa/twa-manifest.json` — Bubblewrap ayarları. Rəsmi `@bubblewrap/core` yoxlamasından keçir. İçində açar, parol və barmaq izi yoxdur.
- `/.well-known/assetlinks.json` — `.env.public`-də `TWA_SHA256_FINGERPRINTS` doldurulana qədər **yaranmır** (404). Səhv yazılsa, build dayanır.
- Hesabın silinməsi ünvanı: `https://muslims.cc/en/privacy#deletion`.

## Yığmaq (sizin kompüterinizdə)

> **Paket adı `cc.muslims.app` ilk yükləmədən sonra dəyişdirilə bilmir.** Başqa ad istəyirsinizsə, əvvəlcədən deyin.
> Repodakı köhnə Expo layihəsi (`mobile/`) başqa ad işlədir (`cc.muslim.app`). İkisini birdən yayımlamayın: Google eyni təcrübəni təkrarlayan tətbiqlərə icazə vermir.

```
npm i -g @bubblewrap/cli
cd twa
bubblewrap update --skipVersionUpgrade
keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000
bubblewrap build
```

İlk əmrlər Java və Android alətlərini endirməyi təklif edəcək. Nəticə: `app-release-bundle.aab` (Play-ə yüklənir) və
`app-release-signed.apk` (telefonda sınaq üçün). `*.keystore`, `*.aab` və `*.apk` repoya düşmür (`.gitignore`).

Barmaq izi olmadan tətbiq açılır, amma yuxarıda brauzerin ünvan zolağı görünür. Play App Signing istifadə olunanda
telefondakı imza sizin açarınız deyil, Google-undur. Ona görə hər **iki** barmaq izi lazımdır.

## Google-un hazırkı tələbləri

| Mövzu | Tələb | Bizdə vəziyyət | Mənbə |
|---|---|---|---|
| Hədəf Android | "New apps and app updates must target Android 16 (API level 36) or higher" (31 avqust 2026-dan) | Bubblewrap-ın hazırkı şablonu 36 yazır | [answer/11926878](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en), [Bubblewrap build.gradle](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/core/template_project/app/build.gradle) |
| Test | 13 noyabr 2023-dən sonra açılmış şəxsi hesab: "a minimum of 12 testers who have been opted in continuously for at least 14 days" | Sizdən asılıdır | [answer/14151465](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) |
| Ödəniş | "US$25 one-time registration fee" | Sizdən asılıdır | [answer/6112435](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) |
| Ölkə | Azərbaycan qeydiyyat siyahısındadır | Uyğundur | [answer/9306917](https://support.google.com/googleplay/android-developer/answer/9306917?hl=en) |
| Şəxsiyyət | Şəxsi hesab: rəsmi şəxsiyyət sənədi. Təşkilat: D-U-N-S və təşkilat sənədi | Sizdən asılıdır | [answer/10841920](https://support.google.com/googleplay/android-developer/answer/10841920?hl=en) |
| Cihaz | Yeni şəxsi hesab əsl Android telefonla təsdiqlənir | Sizdən asılıdır | [answer/14316361](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en) |
| Data safety | Hər tətbiq formanı doldurur; tətbiqin idarə etdiyi veb-səhifənin topladığı məlumat da daxildir | Cavablar aşağıda | [answer/10787469](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) |
| Hesabın silinməsi | "provide users with an in-app path" və "a web link resource" | Hər ikisi var | [answer/13327111](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) |
| Ödəniş siyasəti | Tətbiq istifadəçini Google ödənişindən kənar üsula yönəldə bilməz (istisnalar var) | Sayt pul qəbul etmir | [answer/9858738](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en) |
| Faydalılıq | "We do not allow apps that only have limited functionality and content" | Risk 2 | [answer/9898783](https://support.google.com/googleplay/android-developer/answer/9898783?hl=en) |
| Webview | Sahibinin icazəsi olmadan saytı göstərən tətbiq olmaz | Sayt sizindir, assetlinks bunu sübut edir | [answer/9899034](https://support.google.com/googleplay/android-developer/answer/9899034?hl=en) |
| İstifadəçi məzmunu | Şərtləri qəbul etdirmək, şikayət, istifadəçini bloklamaq | Risk 3 | [answer/9876937](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en) |
| AI cavabları | "in-app user reporting or flagging features" | "Faydalı deyil" qiymətləndirməsi var | [answer/13985936](https://support.google.com/googleplay/android-developer/answer/13985936?hl=en) |
| Sağlamlıq forması | Hər tətbiq doldurur; dövr izləməsi ayrıca bəyan edilir | Risk 1 | [answer/14738291](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en) |
| Maliyyə forması | Hər tətbiq doldurur, funksiya olmasa da | "Maliyyə xidməti yoxdur" | [answer/13849271](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en) |

### İanə səhifəsi

`/donate` səhifəsi yalnız məlumatdır: "Muslims.cc ianə və ya ödəniş qəbul etmir". Bu halda Play ödəniş qaydası ilə
ziddiyyət görmürəm. Gələcəkdə "Bizə dəstək ol" düyməsi, kart nömrəsi və ya xarici ödəniş keçidi əlavə olunsa, vəziyyət
dəyişir: Google yalnız vergidən azad ianələri istisna edir və tətbiqdən başqa ödəniş üsuluna yönəltməyi qadağan edir.
Belə düyməni əlavə etməzdən əvvəl qaydanı yenidən yoxlayın.

## Risklər

1. **Heyz təqvimi və hesab növü.** Google dövr izləməsini "Health" funksiyası sayır və formada bəyan edilməsini istəyir. Başqa səhifədə isə "Health apps, such as medical apps" üçün təşkilat hesabı tələb olunur ([answer/13634885](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)). Bizim təqvim ibadət günlərini hesablamaq üçündür, tibbi alət deyil, amma Google-un necə qərar verəcəyini bilmirəm. Seçimlər: təşkilat hesabı açmaq; şəxsi hesabla göndərib dəqiq bəyan etmək və rədd riskini qəbul etmək; bu bölməni tətbiqdə göstərməmək (ayrıca iş tələb edir). Gizlətmək və ya "yoxdur" yazmaq olmaz.
2. **"Sadəcə saytdır" deyə rədd.** Offline Quran, azan bildirişləri, qiblə, zikr və qısayollar tətbiqin faydasını göstərir, amma qərarı Google verir. Baxış qeydində bu funksiyaları sadalayın (mətn aşağıda).
3. **İstifadəçi məzmunu.** Dua divarı və cənazə elanları moderatordan keçir, şikayət düymələri var, qeydiyyatda şərtlərə keçid göstərilir. Amma **başqa istifadəçini bloklamaq funksiyası yoxdur**, Google isə açıq məzmunlu tətbiqlərdən bunu istəyir. Göndərməzdən əvvəl bunu həll etmək məsləhətdir (ayrıca iş).
4. **Uşaq bölməsi.** Hədəf yaşa 13-dən kiçikləri seçsəniz, Google-un "Families" qaydaları tətbiq olunur. Tövsiyə: 13–15, 16–17, 18+; mağaza şəkillərində uşaq bölməsini göstərməyin. Buna baxmayaraq, Google tətbiqin uşaqlara yönəldiyini hesab edib əlavə tələb qoya bilər.
5. **Məxfilik mətnindəki bir cümlə.** Siyasətdə "mobil tətbiqdə namaz xatırlatmaları cihazın özündə qurulur" yazılıb; bu, köhnə Expo layihəsinə aiddir. Play tətbiqi saytın push bildirişlərini işlədir, yəni bildiriş ünvanı serverə gedir. Tətbiq yayımlanmazdan əvvəl bu qeyd dəyişdirilməlidir.
6. **Chrome-suz telefonlar.** Uyğun brauzer yoxdursa, tətbiq adi brauzer vərəqi kimi (ünvan zolağı ilə) açılır.
7. **Açarın itməsi.** Yükləmə açarı itsə, Play Console-da yenisini istəmək lazım gəlir. Açar başqasının əlinə keçsə, sizin adınızdan yeniləmə hazırlaya bilər.

## PWA manifestinin yoxlanışı

Fayl: `public/site.webmanifest` (əl ilə yazılır, build olduğu kimi köçürür).

| Sahə | Vəziyyət |
|---|---|
| `id`, `scope`, `start_url` | `/` — uyğundur |
| `display` | `standalone` — uyğundur |
| İkonlar | 192, 512 və ayrıca `maskable` 192, 512 — uyğundur |
| Qısayollar | 4 ədəd, hər birinin 192 px ikonu var — uyğundur |
| `share_target` | `/share` (GET) — tətbiqə də keçir |
| Ekran şəkilləri | Sayt üçün yaxşıdır, **Play üçün yaramır**: WebP-dir; Play PNG və ya JPEG istəyir, tövsiyə 1080×1920 |
| Təsvir | "5 dildə" → "50 dildə" düzəldildi |

## Mağaza mətni

Ad (ən çox 30 işarə): `Muslims.cc: Quran, namaz, dua` / `Muslims.cc: Quran and Prayer`

### Azərbaycanca

Google Play-də "Azerbaijani – az-AZ" mağaza dili kimi seçilir.

Qısa təsvir (ən çox 80):

> Namaz vaxtları, Quran, hədis, dua və zikr. Pulsuz, reklamsız, 50 dildə.

Tam təsvir:

> Muslims.cc gündəlik ibadət və öyrənmə üçün pulsuz və reklamsız tətbiqdir. Hesab açmaq məcburi deyil.
>
> Namaz: şəhəriniz üzrə vaxtlar, növbəti namaza geri sayım, istəyə bağlı azan bildirişi, qiblə istiqaməti və aylıq cədvəl.
>
> Quran: ərəb mətni, məna tərcümələri, qiraət, oxuduğunuz yerdən davam etmək və offline istifadə üçün endirmə.
>
> Hədis və dua: mənbəsi göstərilmiş hədislər, gündəlik dualar və zikr sayğacı.
>
> Şəxsi izləmə: hifz, qəza namazları, oruc və öz qeydləriniz. Reytinq və başqaları ilə müqayisə yoxdur.
>
> Məxfilik: qeydləriniz cihazınızda qalır. Sinxronizasiyanı özünüz açırsınız və məlumat əvvəlcə cihazınızda şifrələnir.
>
> Namaz vaxtları hesablanmış vaxtlardır; yerli məscidinizin cədvəlinə üstünlük verin. Tətbiq dini fətva və ya tibbi məsləhət vermir. AI köməkçinin cavabları səhv ola bilər, onları etibarlı alimdən dəqiqləşdirin.

### English

Short description (80 max):

> Prayer times, Quran, hadith, duas and dhikr. Free, no ads, in 50 languages.

Full description:

> Muslims.cc is a free app for daily worship and learning, without ads. You do not need an account.
>
> Prayer: times for your city, a countdown to the next prayer, optional adhan notifications, qibla direction and a monthly timetable.
>
> Quran: Arabic text, translations of the meanings, recitation, a saved reading position and downloads for offline use.
>
> Hadith and duas: hadiths with their sources, daily duas and a dhikr counter.
>
> Personal tracking: hifz, missed prayers, fasting and your own notes. There are no rankings and no comparisons with other people.
>
> Privacy: your records stay on your device. Sync is off until you turn it on, and your data is encrypted on your device first.
>
> Prayer times are calculated; prefer the timetable of your local mosque. The app does not issue fatwas or give medical advice. Answers from the AI assistant can be wrong, so check them with a trusted scholar.

### Google baxışı üçün qeyd (İngiliscə yapışdırın)

> This app is published by the owner of muslims.cc and opens our own website as a verified Trusted Web Activity (see https://muslims.cc/.well-known/assetlinks.json). App features include adhan push notifications, offline Quran, qibla compass, dhikr counter, launcher shortcuts and an Android share target. An account is optional. Test account: [e-mail and password you create for the reviewers].

Test hesabını özünüz yaradın: adi istifadəçi olsun, admin olmasın və iki addımlı yoxlama açılmasın.

Kateqoriya: Books & Reference və ya Lifestyle. Reklam: yoxdur. Məxfilik siyasəti: `https://muslims.cc/en/privacy`.

## Data safety cavabları

Mənbə: `src/pages/PrivacyPage.jsx` (kod auditi), `server/`, `src/utils/`. "Collected" cihazdan çıxan məlumatdır.
Yalnız cihazda qalan qeydlər bəyan edilmir. Hamısı istəyə bağlıdır ("Optional"), statistika və xəta hesabatı istisnadır.

**Ümumi suallar:** məlumat toplanır — *Yes*; ötürülmə zamanı şifrələnir — *Yes* (HTTPS); istifadəçi silinməsini istəyə bilər — *Yes*; hesab yaratmaq olar — *Yes* (e-poçt və şifrə, passkey, Google); silmə ünvanı — `https://muslims.cc/en/privacy#deletion`.

| Google-un növü | Toplanır | Paylaşılır | Niyə və haradan |
|---|---|---|---|
| Approximate location | Bəli | Bəli | Push üçün şəhər (`server/push.js`). Azərbaycandan kənarda aladhan.com, ana səhifədəki hava üçün open-meteo.com koordinat alır |
| Precise location | Bəli | Bəli | "Yaxınlıqdakı məscidlər" koordinatı Overpass-a (OpenStreetMap) göndərir; öz yerini seçən istifadəçinin koordinatı push qeydində də ola bilər |
| Name | Bəli | Xeyr | İstəyə bağlı görünən ad |
| Email address | Bəli | Xeyr | Hesab. Məktubları bizim adımıza Resend çatdırır (xidmət təminatçısı) |
| User IDs | Bəli | Xeyr | Hesab nömrəsi, Google hesab identifikatoru |
| Political or religious beliefs | Bəli | Xeyr | Həftəlik hesabat, ailə dairəsi və Ramazan lövhəsindəki ibadət sayları (yalnız açsanız) |
| Other info | Bəli | Xeyr | Dua və cənazə qeydlərindəki yaxınların adları, xatırlatma tarixləri |
| Other financial info | Bəli | Xeyr | Zəkat xatırlatması: tarix və yalnız yazsanız məbləğ |
| Other in-app messages | Bəli | Xeyr | AI köməkçiyə suallar (OpenRouter və Gemini emal edir), ailə dua istəkləri |
| In-app search history | Bəli | Xeyr | Quranda mənaya görə axtarış; diskə yazılmır, amma qısa müddət server yaddaşında qalır, ona görə "ephemeral" seçməyin |
| Other user-generated content | Bəli | Xeyr | Dua divarı, icma elanları, rəylər, açıq profil |
| App interactions | Bəli (Required) | Xeyr | Anonim ziyarət statistikası (`server/analytics.js`) |
| Crash logs, Diagnostics | Bəli (Required) | Xeyr | Avtomatik xəta hesabatı və sürət ölçüsü (`clientErrors.js`, `webVitals.js`) |
| Device or other IDs | Bəli | Xeyr | Push bildiriş ünvanı |

**"Xeyr" yazılacaqlar:** payment info, purchase history, photos, videos, contacts, calendar, SMS, installed apps, web browsing history. Reklam identifikatoru işlədilmir.

**Göndərməzdən əvvəl özünüz qərar verin:**

- **Health info.** Heyz təqvimi cihazda qalır, sinxronizasiyada şifrəlidir. Google uçdan-uca şifrələnmiş məlumatı bəyan etməməyə icazə verir, amma şərt odur ki, onu serverdə heç kim oxuya bilməsin. Sinxronizasiya açarı hesab şifrəsi ilə bağlananda şifrə girişdə serverdən keçir (məxfilik siyasəti bunu açıq yazır). Ehtiyatlı cavab: "Health info — collected, optional".
- **OpenRouter/Gemini.** Yuxarıda onlar "service provider" sayılıb (bizim adımıza emal edir). Onların şərtlərində məlumatı öz məqsədi üçün işlətmək icazəsi varsa, "Shared: Yes" seçin.

## Yayımdan sonra

- Hər il avqustda hədəf Android versiyasını yoxlayın: `bubblewrap` yenilənir, `appVersionCode` artırılır, yeni `.aab` yüklənir. Saytın adi yenilənməsi üçün yükləmə lazım deyil.
- `.well-known/assetlinks.json` və `TWA_SHA256_FINGERPRINTS` silinməsin: silinsə, tətbiqdə ünvan zolağı görünəcək.
- Məxfilik siyasəti dəyişəndə Data safety formasını da yeniləyin.
