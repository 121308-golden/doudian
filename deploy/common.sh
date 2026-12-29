#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$ROOT"
if [[ ! -f deploy/.env ]]; then echo '缺少 deploy/.env，请先按部署手册配置。' >&2; exit 1; fi
dc() { docker compose --env-file "$ROOT/deploy/.env" -f "$ROOT/deploy/compose.yml" "$@"; }
require_healthy() {
  for ((attempt=0; attempt<30; attempt++)); do
    if dc exec -T app node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))" >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  echo '应用健康检查未通过，请查看 docker compose 日志。' >&2; return 1
}
require_frontend_healthy() {
  for ((attempt=0; attempt<30; attempt++)); do
    if dc exec -T nginx wget -q -O /dev/null http://127.0.0.1/frontend-health >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  echo '前端健康检查失败，请查看 nginx 日志。' >&2; return 1
}
save_image() {
  local key="$1" value="$2"
  if grep -q "^$key=" deploy/.env; then sed -i "s|^$key=.*|$key=$value|" deploy/.env; else printf '\n%s=%s\n' "$key" "$value" >> deploy/.env; fi
}
