#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
part="${1:-all}"
if [[ ! "$part" =~ ^(frontend|backend|all)$ ]]; then echo '用法：bash deploy/update.sh frontend|backend|all' >&2; exit 2; fi
stamp="$(date -u +%Y%m%dT%H%M%SZ)-$RANDOM"
mkdir -p "$ROOT/.runtime"
if [[ "$part" != 'backend' ]]; then
  test -f frontend/dist/index.html || { echo '先在开发机构建并上传 frontend/dist。' >&2; exit 1; }
  web_image="doudian-frontend:release-$stamp"
  WEB_IMAGE="$web_image" dc build nginx
fi
if [[ "$part" != 'frontend' ]]; then
  test -f server/dist/main.js || { echo '先在开发机编译并上传 server/dist。' >&2; exit 1; }
  app_image="doudian-backend:release-$stamp"
  APP_IMAGE="$app_image" dc build app
  bash "$ROOT/deploy/backup.sh"
  docker inspect --format '{{.Config.Image}}' "$(dc ps -a -q app)" > "$ROOT/.runtime/previous-image"
  APP_IMAGE="$app_image" dc up -d --no-deps app
  require_healthy
  save_image APP_IMAGE "$app_image"
fi
if [[ "$part" != 'backend' ]]; then
  container="$(dc ps -a -q nginx)"
  if [[ -n "$container" ]]; then docker inspect --format '{{.Config.Image}}' "$container" > "$ROOT/.runtime/previous-web-image"; fi
  WEB_IMAGE="$web_image" dc up -d --no-deps nginx
  require_frontend_healthy
  save_image WEB_IMAGE "$web_image"
fi
echo "发布完成：$part。前端和后端版本分别记录在 deploy/.env。"
