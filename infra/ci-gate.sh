#!/bin/sh
# ═══════════════════════════════════════════════════════
# CI deploy açarının "qapısı" (serverdə: /opt/muslimscc/ci-gate.sh)
#
# GitHub Actions-ın SSH açarı authorized_keys-də belə yazılıb:
#   restrict,command="/opt/muslimscc/ci-gate.sh" ssh-ed25519 AAAA... muslimscc-ci
#
# "command=" sayəsində bu açarla giriş hansı əmri istəsə də, YALNIZ bu
# skript işləyir; "restrict" terminal, port yönləndirmə və s. bağlayır.
# Yəni GitHub sirri oğurlansa belə, hücumçu serverdə qabıq (shell) ala
# bilməz — yalnız image yükləyib deploy.sh-ı çağıra bilər.
#
# İcazəli əmrlər ($SSH_ORIGINAL_COMMAND):
#   upload <TAG> <web|api>   stdin → releases/<TAG>/<ad>.tar.gz
#   reuse <TAG> <web|api> <SRC>
#                            serverdəki image-lərdən "cc.muslims.src" etiketi SRC olanı (mənbəsi
#                            eyni — məs. server/ dəyişməyib) <TAG> kimi işarələ; yükləmə lazım olmur.
#                            Tapılmasa çıxış kodu 3 ("miss") — CI onda adi upload edir.
#   deploy <TAG>             /opt/muslimscc/deploy.sh <TAG>
#   status                   cari versiya + konteynerlərin vəziyyəti
#   ig-reel <TARİX> <REF> <alafasy|none> [en|az|ru|tr]
#                            stdin (MP4, ≤ 15 MB) → api həcmi /data/ig-cards/<TARİX>-reel.mp4 + .json (Instagram reel)
#                            REF: tək ayə (33:3) və ya passaj (67:1-5); dil istəyə bağlıdır (köhnə 3 arqumentli forma da)
#   ig-reel <TARİX> ayah <REF> <alafasy|none> [dil]        — eyni (növ açıq yazılıb)
#   ig-reel <TARİX> <hadith|dua|name> <ID> <ambient|none> [dil]
#                            stdin (MP4) → /data/ig-cards/<TARİX>-reel-<növ>.mp4 + .json ({"kind","item","audio"[,"lang"]})
#                            ID: saytın hədis / dua id-si və ya adın nömrəsi (1-9999)
#   film-meta <TARİX> <id>   stdin (JSON, ≤ 8 KB) → /data/ig-cards/<TARİX>-film-<id>.json (HİBRİD günlük film yan-faylı;
#                            server FILMS.parseFilmMeta ilə yoxlayır — ci-gate yalnız ölçü/ilk simvol yoxlayır)
#   film <TARİX> <id>        stdin (MP4, ≤ 15 MB) → /data/ig-cards/<TARİX>-film-<id>.mp4
#                            id: server/film-queue.js növbə id-si (^[a-z][a-z0-9-]{1,23}$). Əvvəlcə film-meta, sonra film.
#   longfilm-meta <TARİX> <id>  stdin (JSON, ≤ 32 KB) → /data/ig-cards/<TARİX>-long-<id>.json (günlük uzun film yan-faylı;
#                            server FILMS.parseLongMeta ilə yoxlayır)
#   longfilm <TARİX> <id>    stdin (MP4, ≤ 150 MB) → /data/ig-cards/<TARİX>-long-<id>.mp4 (server/longfilm-queue.js id-si)
#   longfilm-thumb <TARİX> <id>  stdin (JPEG, 1 KB – 2 MB, FF D8 FF) → /data/ig-cards/<TARİX>-long-<id>.jpg (YouTube kadr şəkli)
# TAG: 7-40 simvollu git hash (yalnız [0-9a-f]) — yol hücumu mümkün deyil. SRC: 40 simvollu git hash.
# ═══════════════════════════════════════════════════════
set -eu
cd /opt/muslimscc

# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-}
CMD="${1:-}"; TAG="${2:-}"; NAME="${3:-}"; SRC="${4:-}"; EXTRA="${5:-}"; SIXTH="${6:-}"
# 5-ci arqument yalnız ig-reel-də (reel-in dili); 6-cı — yalnız növlü ig-reel formasında; qalan əmrlərdə ən çox 4
MAXARGS=4; [ "$CMD" = ig-reel ] && MAXARGS=5
if [ "$CMD" = ig-reel ]; then case "$NAME" in ayah|hadith|dua|name) MAXARGS=6 ;; esac; fi
[ $# -le "$MAXARGS" ] || { echo "ci-gate: artıq arqument" >&2; exit 1; }

valid_tag() { echo "$1" | grep -Eq '^[0-9a-f]{7,40}$'; }
deny() { echo "ci-gate: icazə yoxdur: ${SSH_ORIGINAL_COMMAND:-<boş>}" >&2; logger -t ci-gate "rədd: ${SSH_ORIGINAL_COMMAND:-}"; exit 1; }

case "$CMD" in
  upload)
    valid_tag "$TAG" || deny
    case "$NAME" in web|api) ;; *) deny ;; esac
    mkdir -p "releases/$TAG"
    # 400 MB-dan böyük fayl qəbul edilmir (disk dolmasın)
    head -c 419430400 > "releases/$TAG/$NAME.tar.gz.part"
    gunzip -t "releases/$TAG/$NAME.tar.gz.part" || { rm -f "releases/$TAG/$NAME.tar.gz.part"; echo "pozuq arxiv" >&2; exit 1; }
    mv "releases/$TAG/$NAME.tar.gz.part" "releases/$TAG/$NAME.tar.gz"
    logger -t ci-gate "upload $TAG $NAME"
    echo "yükləndi: $TAG/$NAME"
    ;;
  reuse)
    valid_tag "$TAG" || deny
    case "$NAME" in web|api) ;; *) deny ;; esac
    echo "$SRC" | grep -Eq '^[0-9a-f]{40}$' || deny
    for id in $(docker image ls "muslimscc-$NAME" --format '{{.ID}}' | sort -u); do
      if [ "$(docker image inspect -f '{{index .Config.Labels "cc.muslims.src"}}' "$id" 2>/dev/null)" = "$SRC" ]; then
        docker tag "$id" "muslimscc-$NAME:$TAG"
        mkdir -p "releases/$TAG" && : > "releases/$TAG/$NAME.reused"
        logger -t ci-gate "reuse $TAG $NAME"
        echo "təkrar istifadə: $NAME ($SRC) → $TAG"
        exit 0
      fi
    done
    echo "miss"
    exit 3
    ;;
  deploy)
    valid_tag "$TAG" || deny
    logger -t ci-gate "deploy $TAG"
    exec /opt/muslimscc/deploy.sh "$TAG"
    ;;
  ig-reel)
    # Instagram reel (.github/workflows/ig-reel.yml → server/instagram.js, docs/INSTAGRAM.md → "Reels"):
    #   ig-reel <YYYY-MM-DD> <surə:ayə[-son]> <alafasy|none> [en|az|ru|tr]   stdin → MP4 (≤ 15 MB)
    #   (surə:ayə — köhnə tək ayə reel-i, surə:ayə-son — passaj; dil verilməyibsə JSON-da "lang" yazılmır)
    # İşləyən api konteynerinin /data/ig-cards/ qovluğuna <tarix>-reel.mp4 + <tarix>-reel.json yazılır (atomik mv).
    # Deploy-a toxunmur, image / konfiqurasiya dəyişmir; konteyner tapılmasa — çıxış 1 (CI yenidən cəhd edir).
    #   Növlü forma (2026-11-27): ig-reel <tarix> <ayah|hadith|dua|name> <ref|id> <səs> [dil]
    DATE="$TAG"
    case "$NAME" in
      ayah|hadith|dua|name) KIND="$NAME"; ITEM="$SRC"; AUDIO="$EXTRA"; RLANG="$SIXTH" ;;
      *) KIND=ayah; ITEM="$NAME"; AUDIO="$SRC"; RLANG="$EXTRA" ;;
    esac
    echo "$DATE" | grep -Eq '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' || deny
    case "$RLANG" in ''|en|az|ru|tr) ;; *) deny ;; esac
    if [ "$KIND" = ayah ]; then
      REF="$ITEM"
      echo "$REF" | grep -Eq '^[1-9][0-9]{0,2}:[1-9][0-9]{0,2}(-[1-9][0-9]{0,2})?$' || deny
      case "$AUDIO" in alafasy|none) ;; *) deny ;; esac
      BASE="$DATE-reel"
      if [ -n "$RLANG" ]; then META="{\"ref\":\"$REF\",\"audio\":\"$AUDIO\",\"lang\":\"$RLANG\"}"
      else META="{\"ref\":\"$REF\",\"audio\":\"$AUDIO\"}"; fi
    else
      echo "$ITEM" | grep -Eq '^[1-9][0-9]{0,3}$' || deny
      case "$AUDIO" in ambient|none) ;; *) deny ;; esac
      BASE="$DATE-reel-$KIND"
      if [ -n "$RLANG" ]; then META="{\"kind\":\"$KIND\",\"item\":$ITEM,\"audio\":\"$AUDIO\",\"lang\":\"$RLANG\"}"
      else META="{\"kind\":\"$KIND\",\"item\":$ITEM,\"audio\":\"$AUDIO\"}"; fi
    fi
    TMP=$(mktemp /tmp/ig-reel.XXXXXX)
    trap 'rm -f "$TMP"' EXIT
    head -c 15728641 > "$TMP"
    SIZE=$(wc -c < "$TMP")
    [ "$SIZE" -ge 10240 ] && [ "$SIZE" -le 15728640 ] || { echo "ölçü yararsızdır: $SIZE" >&2; exit 1; }
    [ "$(dd if="$TMP" bs=1 skip=4 count=4 2>/dev/null)" = ftyp ] || { echo "MP4 deyil" >&2; exit 1; }
    CUR=$(cat .current_tag 2>/dev/null || true)
    [ -n "$CUR" ] || { echo "cari versiya yoxdur" >&2; exit 1; }
    C=$(TAG="$CUR" docker compose ps -q --status running api 2>/dev/null | head -n 1)
    [ -n "$C" ] || { echo "api konteyneri işləmir" >&2; exit 1; }
    D=/data/ig-cards
    printf '%s\n' "$META" | docker exec -i "$C" sh -c "mkdir -p $D && cat > $D/.$BASE.json.tmp && mv $D/.$BASE.json.tmp $D/$BASE.json"
    docker exec -i "$C" sh -c "cat > $D/.$BASE.mp4.tmp && mv $D/.$BASE.mp4.tmp $D/$BASE.mp4" < "$TMP"
    logger -t ci-gate "ig-reel $DATE $KIND $ITEM $AUDIO ${RLANG:--} $SIZE"
    echo "reel yazıldı: $BASE ($KIND $ITEM, $AUDIO, ${RLANG:--}, $SIZE bayt)"
    ;;
  film|film-meta)
    # HİBRİD günlük film (.github/workflows/film.yml → server/instagram.js + youtube.js). İşləyən api konteynerinin
    # /data/ig-cards/ qovluğuna <tarix>-film-<id>.{mp4,json} (atomik mv). Deploy-a toxunmur. Server caption-u YALNIZ
    # yan-fayldakı yoxlanmış mətndən qurur (FILMS.parseFilmMeta) — ci-gate "sadədir" (ölçü / MP4 sehr / JSON ilk simvol).
    DATE="$TAG"; ID="$NAME"
    echo "$DATE" | grep -Eq '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' || deny
    echo "$ID" | grep -Eq '^[a-z][a-z0-9-]{1,23}$' || deny
    TMP=$(mktemp /tmp/film.XXXXXX)
    trap 'rm -f "$TMP"' EXIT
    BASE="$DATE-film-$ID"; D=/data/ig-cards
    if [ "$CMD" = film-meta ]; then
      head -c 8192 > "$TMP"; SIZE=$(wc -c < "$TMP")
      [ "$SIZE" -ge 2 ] && [ "$SIZE" -le 8192 ] || { echo "yan-fayl ölçüsü yararsızdır: $SIZE" >&2; exit 1; }
      [ "$(dd if="$TMP" bs=1 count=1 2>/dev/null)" = '{' ] || { echo "JSON deyil" >&2; exit 1; }
      EXT=json
    else
      head -c 15728641 > "$TMP"; SIZE=$(wc -c < "$TMP")
      [ "$SIZE" -ge 10240 ] && [ "$SIZE" -le 15728640 ] || { echo "ölçü yararsızdır: $SIZE" >&2; exit 1; }
      [ "$(dd if="$TMP" bs=1 skip=4 count=4 2>/dev/null)" = ftyp ] || { echo "MP4 deyil" >&2; exit 1; }
      EXT=mp4
    fi
    CUR=$(cat .current_tag 2>/dev/null || true)
    [ -n "$CUR" ] || { echo "cari versiya yoxdur" >&2; exit 1; }
    C=$(TAG="$CUR" docker compose ps -q --status running api 2>/dev/null | head -n 1)
    [ -n "$C" ] || { echo "api konteyneri işləmir" >&2; exit 1; }
    docker exec -i "$C" sh -c "mkdir -p $D && cat > $D/.$BASE.$EXT.tmp && mv $D/.$BASE.$EXT.tmp $D/$BASE.$EXT" < "$TMP"
    logger -t ci-gate "$CMD $DATE $ID $SIZE"
    echo "$CMD yazıldı: $BASE.$EXT ($SIZE bayt)"
    ;;
  longfilm|longfilm-meta|longfilm-thumb)
    # GÜNLÜK UZUN FİLM (.github/workflows/longfilm.yml → server/youtube.js, 16:9 adi video). film blokunun eynisi:
    # /data/ig-cards/<tarix>-long-<id>.{mp4,json,jpg} (atomik mv). Server təsviri YALNIZ yan-fayldan qurur (FILMS.parseLongMeta).
    # jpg — YouTube kadr şəkli (thumbnails.set), istəyə bağlı.
    DATE="$TAG"; ID="$NAME"
    echo "$DATE" | grep -Eq '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' || deny
    echo "$ID" | grep -Eq '^[a-z][a-z0-9-]{1,23}$' || deny
    TMP=$(mktemp /tmp/longfilm.XXXXXX)
    trap 'rm -f "$TMP"' EXIT
    BASE="$DATE-long-$ID"; D=/data/ig-cards
    if [ "$CMD" = longfilm-meta ]; then
      head -c 32768 > "$TMP"; SIZE=$(wc -c < "$TMP")
      [ "$SIZE" -ge 2 ] && [ "$SIZE" -le 32768 ] || { echo "yan-fayl ölçüsü yararsızdır: $SIZE" >&2; exit 1; }
      [ "$(dd if="$TMP" bs=1 count=1 2>/dev/null)" = '{' ] || { echo "JSON deyil" >&2; exit 1; }
      EXT=json
    elif [ "$CMD" = longfilm-thumb ]; then
      head -c 2097153 > "$TMP"; SIZE=$(wc -c < "$TMP")
      [ "$SIZE" -ge 1024 ] && [ "$SIZE" -le 2097152 ] || { echo "şəkil ölçüsü yararsızdır: $SIZE" >&2; exit 1; }
      [ "$(od -An -tx1 -N3 "$TMP" | tr -d ' \n')" = ffd8ff ] || { echo "JPEG deyil" >&2; exit 1; }
      EXT=jpg
    else
      head -c 104857601 > "$TMP"; SIZE=$(wc -c < "$TMP")
      [ "$SIZE" -ge 10240 ] && [ "$SIZE" -le 157286400 ] || { echo "ölçü yararsızdır: $SIZE" >&2; exit 1; }
      [ "$(dd if="$TMP" bs=1 skip=4 count=4 2>/dev/null)" = ftyp ] || { echo "MP4 deyil" >&2; exit 1; }
      EXT=mp4
    fi
    CUR=$(cat .current_tag 2>/dev/null || true)
    [ -n "$CUR" ] || { echo "cari versiya yoxdur" >&2; exit 1; }
    C=$(TAG="$CUR" docker compose ps -q --status running api 2>/dev/null | head -n 1)
    [ -n "$C" ] || { echo "api konteyneri işləmir" >&2; exit 1; }
    docker exec -i "$C" sh -c "mkdir -p $D && cat > $D/.$BASE.$EXT.tmp && mv $D/.$BASE.$EXT.tmp $D/$BASE.$EXT" < "$TMP"
    logger -t ci-gate "$CMD $DATE $ID $SIZE"
    echo "$CMD yazıldı: $BASE.$EXT ($SIZE bayt)"
    ;;
  status)
    CUR=$(cat .current_tag 2>/dev/null || true)
    echo "cari: ${CUR:-yoxdur}"
    [ -n "$CUR" ] && TAG="$CUR" docker compose ps --format '{{.Service}}: {{.State}} ({{.Health}})'
    exit 0
    ;;
  *)
    deny
    ;;
esac
