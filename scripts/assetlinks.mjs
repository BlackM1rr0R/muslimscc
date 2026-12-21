// /.well-known/assetlinks.json — Google Play tətbiqinin (TWA) saytla əlaqəsinin sübutu (docs/PLAY-STORE.md).
// Fayl YALNIZ .env.public-də TWA_SHA256_FINGERPRINTS doldurulanda yaranır (vite.config.js → assetLinksPlugin);
// boşdursa fayl yoxdur (404). Barmaq izi sirr deyil. Səhv format build-i dayandırır: yarımçıq fayl getməsin.
// tests/unit/assetlinks.test.js

export const FINGERPRINT_RE = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/
export const PACKAGE_RE = /^[a-z]\w*(?:\.[a-z]\w*)+$/i

/** "AA:BB:…, CC:DD:…" → təkrarsız, böyük hərflə siyahı; səhv dəyərdə xəta */
export function parseFingerprints(raw) {
  const list = String(raw || '').split(/[\s,]+/).filter(Boolean).map((x) => x.toUpperCase())
  for (const f of list) if (!FINGERPRINT_RE.test(f)) throw new Error('TWA_SHA256_FINGERPRINTS: SHA-256 barmaq izi 32 ədəd iki işarəli onaltılıq qrup olmalıdır (AA:BB:…)')
  return [...new Set(list)]
}

/** assetlinks.json-un mətni; barmaq izi yoxdursa null (fayl yazılmır) */
export function buildAssetLinks({ packageId, fingerprints }) {
  const list = parseFingerprints(fingerprints)
  if (!list.length) return null
  if (!PACKAGE_RE.test(packageId || '')) throw new Error(`assetlinks: paket adı səhvdir: ${packageId}`)
  return JSON.stringify([{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: packageId, sha256_cert_fingerprints: list },
  }], null, 2) + '\n'
}
