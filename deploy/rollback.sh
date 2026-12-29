#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
if [[ $# -ne 2 || "$2" != '--confirm-overwrite' ]]; then echo '用法：sudo bash deploy/rollback.sh backups/更新前备份 --confirm-overwrite' >&2; exit 2; fi
target="$(realpath -e -- "$1")"
if [[ "$target" != "$ROOT/backups/"* || ! -f "$target/app-image.txt" ]]; then echo '备份目录无效。' >&2; exit 2; fi
image="$(cat "$target/app-image.txt")"
if [[ ! "$image" =~ ^doudian-(app|backend):[a-zA-Z0-9._-]+$ ]]; then echo '镜像名称无效。' >&2; exit 2; fi
docker image inspect "$image" >/dev/null
web_image="$(cat "$target/web-image.txt" 2>/dev/null || true)"
if [[ "$web_image" =~ ^doudian-frontend:[a-zA-Z0-9._-]+$ ]]; then
  docker image inspect "$web_image" >/dev/null
  RESTORE_KEEP_STOPPED=1 bash "$ROOT/deploy/restore.sh" "$target" --confirm-overwrite
  APP_IMAGE="$image" WEB_IMAGE="$web_image" dc up -d --no-deps app nginx
  save_image WEB_IMAGE "$web_image"
else
  echo '旧版备份：请使用升级归档中的原 deploy 配置恢复一体部署。本命令尚未覆盖当前数据。' >&2
  exit 1
fi
require_healthy
require_frontend_healthy
save_image APP_IMAGE "$image"
echo "已回退应用、数据库与附件到备份版本：$image"
