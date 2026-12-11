# Muslims.cc API (server.js) — Express + SQLite (node:sqlite) + Web Push
# Root olmadan ("node" istifadəçisi), yalnız istehsal asılılıqları ilə.
# Node 22 LTS: Node 20 2026-04-də dəstəkdən çıxıb.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
# node:sqlite: Node 22.13+-da bayraqsız işləyir; köhnə 22.x üçün bayraq da verilir
# (yeni versiyalarda zərərsizdir). NODE_OPTIONS — "docker compose exec api node
# scripts/..." əmrləri də eyni bayraqlarla işləsin. Eksperimental xəbərdarlıq loga düşmür.
ENV NODE_OPTIONS="--experimental-sqlite --disable-warning=ExperimentalWarning"
# Baza: docker-compose-dakı named volume (api-data → /data). Konteynerin kök
# fayl sistemi read-only-dir — yazıla bilən YEGANƏ yer /data (və tmpfs /tmp).
ENV DB_PATH=/data/muslims.db

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Bütün modullar (*.js) — siyahı ilə kopyalananda yeni fayl unudulurdu
# (2026-11-04: sync.js image-ə düşmədi → API başlamadı). Sirr faylları .dockerignore-dadır.
COPY *.js ./
# Admin/xidmət skriptləri (admin-user.js, backup-db.js, gen-vapid.js)
COPY scripts ./scripts
# Instagram kartlarının şriftləri + fontconfig (server/instagramCard.js; server.js başlanğıcda yoxlayır)
COPY fonts ./fonts

# /data sahibi "node" olsun: yeni named volume ilk dəfə bu image ilə qoşulanda
# Docker qovluğun sahibini/icazəsini volume-a köçürür
RUN mkdir -p /data && chown node:node /data && chmod 700 /data

USER node
EXPOSE 3001

# Build məlumatı (admin paneli → "Sayt sağlamlığı", server/siteHealth.js): CI build-args verir
# (commit SHA, build vaxtı, owner/repo). Yalnız metadata (ENV) — əvvəlki qatların keşi pozulmur. Sirr deyil.
ARG BUILD_SHA=""
ARG BUILD_TIME=""
ARG BUILD_REPO=""
ENV MCC_BUILD_SHA=$BUILD_SHA MCC_BUILD_TIME=$BUILD_TIME MCC_BUILD_REPO=$BUILD_REPO

# /api/health bazanı da yoxlayır (SELECT 1) — DB açılmırsa konteyner unhealthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/api/health >/dev/null || exit 1

CMD ["node", "server.js"]
