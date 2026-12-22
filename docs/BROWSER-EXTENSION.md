# Brauzer əlavəsi (Chrome və Edge)

Qovluq: `extension/`. Saytın build-inə daxil deyil. Göstərir: növbəti namaz və geri sayım, bu günün vaxtları,
hicri tarix, günün ayəsi (ərəbcə və tərcümə, mənbə ilə), sayta keçidlər. İnternetsiz işləyir.

## Niyə yeni vərəqi dəyişmir

Chrome-da yeni vərəqi əvəzləmək manifestdə sabit yazılır; istifadəçi onu əlavənin ayarlarından söndürə bilmir
([Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)).
Yeni vərəqi sonradan "tutmaq" üçün bütün vərəqləri görmək icazəsi lazım olardı; bu, həddən artıq icazədir.
Ona görə iki variant yığılır:

| Variant | Əmr | Nə edir |
|---|---|---|
| **Əsas (tövsiyə)** | `node scripts/build-extension.mjs` | Düymə → kiçik pəncərə, oradan "Geniş görünüş". Yeni vərəqə toxunmur |
| Yeni vərəq | `node scripts/build-extension.mjs --newtab` | Eyni əlavə, amma hər yeni vərəqdə geniş görünüş açılır |

**Mağazaya yalnız birini göndərin.** Chrome qaydası eyni funksiyalı bir neçə əlavəni qadağan edir
([Spam and Abuse](https://developer.chrome.com/docs/webstore/program-policies/spam-and-abuse)).
Yeni vərəq variantını seçsəniz, mağaza mətninin ilk cümləsi bunu deməlidir (mətn hazırdır).

## Sınamaq

1. `node scripts/build-extension.mjs`
2. `chrome://extensions` (və ya `edge://extensions`) → "Developer mode" → "Load unpacked" → `extension/dist/popup`

Testlər: `npx playwright test tests/e2e/extension.spec.js --project=desktop`, `npx vitest run tests/unit/extension.test.js`.

## Yayımlamaq (yalnız siz edə bilərsiniz)

1. **Chrome Web Store:** [qeydiyyat](https://developer.chrome.com/docs/webstore/register) — birdəfəlik ödəniş var (məbləğ qeydiyyat ekranında göstərilir). Hesabın e-poçtu sonradan dəyişmir.
2. **Edge Add-ons:** [qeydiyyat](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account) — ödəniş yoxdur. Eyni zip yaraya bilər.
3. `extension/dist/muslimscc-extension-1.0.0.zip` faylını yükləyin.
4. Mətnlər `extension/store/LISTING.md`, məxfilik bəyanatı `extension/store/PRIVACY.md` faylındadır. Məxfilik bəyanatının açıq ünvanı: https://muslims.cc/extension/privacy (mənbə `public/extension/privacy/index.html`; `PRIVACY.md` dəyişəndə onu da yeniləyin).
5. 1280×800 ekran şəkilləri: "Geniş görünüş"ün və ayarların şəklini çəkmək kifayətdir.

Yeni versiya: `extension/manifest.base.json` → `version` artırılır, zip yenidən yığılır və yüklənir.

## Bilmək lazımdır

- **Azərbaycan dili:** Chrome onu öz interfeys dili kimi tanımır, ona görə əlavənin mağazadakı adı və düymə yazısı ingiliscə görünə bilər. Əlavənin içi isə brauzerin dil siyahısına görə azərbaycanca açılır və ayarlardan dəyişdirilir.
- **Vaxtlar:** Azərbaycan şəhərləri saytla eynidir. Başqa ölkələrdə sayt aladhan.com-dan, əlavə isə eyni metodla cihazdakı hesabdan istifadə edir; fərq adətən 1 dəqiqədir, Moskva, Kazan, Sankt-Peterburq və Berlində qışda əsr 2–3 dəqiqə fərqlənə bilər.
- **Günün ayəsi** ana səhifə ilə eyni siyahı və sıradandır. Admin paneldə əl ilə yazılan ayə əlavəyə düşmür, çünki əlavə internetə qoşulmur.
- **Tərcümələrin hüququ** tərcüməçilərə və naşirlərə məxsusdur. Əlavə saytdakı eyni 46 qısa ayəni mənbəyi ilə göstərir, amma mağaza paketi mətnin ayrıca yayılmasıdır; mübahisə olarsa, tərcümələr çıxarıla bilər.
