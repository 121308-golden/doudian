#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
stamp="$(date -u +%Y%m%dT%H%M%SZ)-$RANDOM"
target="$ROOT/backups/$stamp"
mkdir -p "$target"
chmod 700 "$target"
# 停止写入后同时备份数据库和附件，保证两者时间点一致。
dc stop app
trap 'dc start app >/dev/null 2>&1 || true' EXIT
dc exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$target/database.dump"
tar -C "$ROOT/data" -czf "$target/uploads.tar.gz" uploads
container="$(dc ps -a -q app)"
docker inspect --format '{{.Config.Image}}' "$container" > "$target/app-image.txt"
container="$(dc ps -a -q nginx)"
docker inspect --format '{{.Config.Image}}' "$container" > "$target/web-image.txt"
printf '%s\n' "$stamp" > "$target/created-utc.txt"
(cd "$target" && sha256sum database.dump uploads.tar.gz app-image.txt web-image.txt created-utc.txt > SHA256SUMS)
chmod 600 "$target"/*
dc start app
trap - EXIT
require_healthy
echo "备份完成：$target"
