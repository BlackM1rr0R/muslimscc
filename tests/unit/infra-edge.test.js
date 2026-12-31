// İnfra: kəsintisiz deploy (edge + rollout) konfiqlərinin bir-biri ilə uyğunluğu.
//   • edge-in "yalnız Cloudflare" siyahısı web-dəki cloudflare.conf ilə EYNİdir (biri yenilənib, digəri unudulmasın)
//   • web edge-in Docker ünvanından gələn CF-Connecting-IP-yə güvənir (yoxsa hamı bir IP sayılır)
//   • web image-i "edge-ready" etiketlidir (deploy.sh legacy/edge seçimi), web host portu tutmur
//   • api proksi — resolve + max_fails (deploy zamanı köhnə ünvan "ölü" sayılsın), keepalive yoxdur
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

describe('edge ↔ cloudflare.conf', () => {
  const cf = read('infra/nginx/cloudflare.conf')
  const allow = read('infra/edge/cloudflare-allow.conf')
  const cfRanges = [...cf.matchAll(/^set_real_ip_from (\S+);/gm)].map((m) => m[1]).filter((r) => r !== '172.16.0.0/12')
  const geoRanges = [...cf.matchAll(/^ {4}(\S+) 1;/gm)].map((m) => m[1]).filter((r) => !['127.0.0.1', '::1', '172.16.0.0/12'].includes(r))
  const allowRanges = [...allow.matchAll(/^allow (\S+);/gm)].map((m) => m[1])

  it('edge yalnız Cloudflare + yerli yoxlamaları buraxır, sonda deny all', () => {
    expect(cfRanges.length).toBeGreaterThan(10)
    expect(allowRanges).toEqual(['127.0.0.1', '172.16.0.0/12', ...cfRanges])
    expect(geoRanges).toEqual(cfRanges)
    const lines = allow.split('\n').filter((l) => l.trim() && !l.startsWith('#'))
    expect(lines[lines.length - 1]).toBe('deny all;')
  })

  it('web edge-dən gələn CF-Connecting-IP-yə güvənir', () => {
    expect(cf).toMatch(/^set_real_ip_from 172\.16\.0\.0\/12;$/m)
    expect(cf).toMatch(/^real_ip_header CF-Connecting-IP;$/m)
    // generator da eyni sətri yazır (növbəti gen-cloudflare.sh işi itirməsin)
    expect(read('infra/nginx/gen-cloudflare.sh')).toContain('set_real_ip_from 172.16.0.0/12;')
  })

  it('edge konfiqi cloudflare-allow.conf və upstream.conf-u qoşur', () => {
    const conf = read('infra/edge/nginx.conf')
    expect(conf).toContain('include /etc/nginx/edge/cloudflare-allow.conf;')
    expect(conf).toContain('include /etc/nginx/edge/upstream.conf;')
    const up = read('infra/edge/upstream.conf')
    expect(up).toMatch(/upstream web_https \{[^}]*server web:8443 resolve;/)
    expect(up).toMatch(/upstream web_http \{[^}]*server web:8080 resolve;/)
  })
})

describe('docker-compose / Dockerfile', () => {
  const compose = read('infra/docker-compose.yml')
  const block = (name) => {
    const m = compose.match(new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  \\w[\\w-]*:\\n|^\\S)`, 'm'))
    return m ? m[1] : ''
  }

  it('80/443-ü yalnız edge tutur; edge image-i digest ilə sabitdir', () => {
    expect(block('web')).not.toMatch(/ports:/)
    expect(block('edge')).toMatch(/HTTPS_PORT:-443\}:8443/)
    expect(block('edge')).toMatch(/@sha256:[0-9a-f]{64}/)
    expect(block('edge')).toContain('./edge:/etc/nginx/edge:ro')
  })

  it('api stop_grace_period server.js-in boşaltma vaxtından böyükdür', () => {
    const grace = Number((block('api').match(/stop_grace_period: (\d+)s/) || [])[1])
    const drain = Number((read('server/server.js').match(/DRAIN_MS\) \|\| (\d+)\)/) || [])[1])
    expect(grace * 1000).toBeGreaterThan(drain)
  })

  it('web image-i edge-ready etiketlidir; legacy override portları qaytarır', () => {
    expect(read('infra/web.Dockerfile')).toMatch(/^LABEL cc\.muslims\.edge="1"$/m)
    expect(read('infra/docker-compose.legacy.yml')).toMatch(/HTTPS_PORT:-443\}:8443/)
  })
})

describe('nginx → api', () => {
  const conf = read('infra/nginx/muslims.cc.conf')
  it('bütün /api yerləri api_backend upstream-inə gedir (resolve + max_fails, keepalive yoxdur)', () => {
    expect(conf).not.toContain('$api_upstream')
    expect(conf).toMatch(/upstream api_backend \{\s*zone api_backend \d+k;\s*server api:3001 resolve max_fails=1 fail_timeout=\d+s;\s*\}/)
    expect(conf).not.toMatch(/^\s*keepalive \d+;/m)
    const passes = [...conf.matchAll(/proxy_pass\s+(\S+);/g)].map((m) => m[1])
    expect(passes.length).toBeGreaterThanOrEqual(5)
    for (const p of passes) expect(p).toBe('http://api_backend')
  })
})

describe('deploy.sh — kəsintisiz deploy sərtləşdirmələri (2026-12-27 hadisələri)', () => {
  const sh = read('infra/deploy.sh')

  it('image yükləməzdən əvvəl pre-flight disk yoxlaması var', () => {
    // "no space left on device" hadisəsi: docker load-dan ƏVVƏL boş yer yoxlanmalıdır
    expect(sh).toMatch(/MIN_FREE_KB/)
    const load = sh.slice(sh.indexOf('load_images()'), sh.indexOf('topo_change()'))
    expect(load.indexOf('df -Pk')).toBeGreaterThan(-1)
    // df yoxlaması faktiki yükləmə əmrindən (gunzip | docker load) əvvəl gəlir
    expect(load.indexOf('df -Pk')).toBeLessThan(load.indexOf('docker load -q'))
  })

  it('disk azdırsa əvvəlcə köhnə buraxılışlar silinir, sonra yer yenidən yoxlanır (2026-12-31)', () => {
    const load = sh.slice(sh.indexOf('load_images()'), sh.indexOf('topo_change()'))
    const clean = load.indexOf('clean_old 1')
    expect(clean).toBeGreaterThan(load.indexOf('df -Pk'))
    expect(load.indexOf('df -Pk', clean)).toBeGreaterThan(clean)
    expect(load.indexOf('df -Pk', clean)).toBeLessThan(load.indexOf('docker load -q'))
  })

  it('hər deploy təmizliyi dangling image + build keşini boşaldır', () => {
    expect(sh).toMatch(/docker image prune -f/)
    expect(sh).toMatch(/docker builder prune -f/)
  })

  it('təmizlik cari/əvvəlki tag-ı və işləyən konteynerin image-ini qoruyur', () => {
    expect(sh).toMatch(/KEEP_TAGS=\$\( \{ protected_tags;/)
    // .current_tag və .previous_tag qorunanlara daxildir
    expect(sh).toMatch(/cat "\$CUR_FILE" "\$PREV_FILE"/)
    // işləyən konteynerlərin image tag-ları qorunanlara daxildir
    expect(sh).toMatch(/\{\{\.Config\.Image\}\}/)
  })

  it('keçiddən sonrakı tüstü testi təkrarlanır (tavanlı, saxta geri qaytarma olmasın)', () => {
    expect(sh).toMatch(/smoke_wait\(\)/)
    expect(sh).toMatch(/SMOKE_WAIT/)
    // əsas yol və switch_all artıq bir-atımlıq smoke yox, smoke_wait işlədir
    expect(sh).toMatch(/deploy_web "\$NEW" && stop_deferred && smoke_wait/)
    expect(sh).toMatch(/rollout api "\$1" \$D && deploy_web "\$1" && stop_deferred && smoke_wait/)
  })

  it('edge upstream.conf oxuna bilən icazə ilə yazılır (uid 101 nginx -t sınmasın)', () => {
    // 2026-12-27: umask 027 → upstream.conf 0640 root:root → edge (uid 101) oxuya bilmir → deploy sınır
    expect(sh).toMatch(/chmod 644 edge\/upstream\.conf\.new/)
    // chmod mv-dən əvvəl gəlir ki, yerində fayl həmişə 644 olsun
    expect(sh.indexOf('chmod 644 edge/upstream.conf.new')).toBeLessThan(sh.indexOf('mv edge/upstream.conf.new edge/upstream.conf'))
  })

  it('uğurlu deploy sonunda fərqli tag-lı qalıq konteynerləri biçir (edge toxunulmaz)', () => {
    expect(sh).toMatch(/reap_stale\(\)/)
    expect(sh).toMatch(/reap_stale \|\| true/)
    // reap yalnız web və api üzərində işləyir
    const reap = sh.slice(sh.indexOf('reap_stale()'), sh.indexOf('# Hər iki xidməti'))
    expect(reap).toMatch(/for S in web api/)
    expect(reap).not.toMatch(/\bedge\b/)
    // TAG sətri YOX, image ID müqayisə olunur (dəyişməyən api/web konteyneri silinməsin)
    expect(reap).toMatch(/docker image inspect -f '\{\{\.Id\}\}'/)
    expect(reap).toMatch(/\{\{\.Image\}\}/)
    // keeper qarantisi: hədəf-image konteyner yoxdursa heç nə silinmir (sıfıra enmə qarşısı)
    expect(reap).toMatch(/\[ -n "\$keep" \] \|\| continue/)
  })
})

describe('server.js', () => {
  it('pushClaims preload siyahısındadır (modul çatışmırsa bazadan əvvəl çöksün)', () => {
    const src = read('server/server.js')
    const preload = src.slice(0, src.indexOf("require('./db')"))
    expect(preload).toContain("'./pushClaims'")
  })
})
