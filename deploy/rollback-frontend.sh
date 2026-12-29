#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
image="$(cat "$ROOT/.runtime/previous-web-image")"
if [[ ! "$image" =~ ^doudian-frontend:[a-zA-Z0-9._-]+$ ]]; then echo '没有可直接回退的独立前端镜像。' >&2; exit 2; fi
docker image inspect "$image" >/dev/null
WEB_IMAGE="$image" dc up -d --no-deps nginx
require_frontend_healthy
save_image WEB_IMAGE "$image"
echo '前端已回退；未覆盖数据库、附件或后端。'
