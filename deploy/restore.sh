#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
if [[ $# -ne 2 || "$2" != '--confirm-overwrite' ]]; then echo '用法：sudo bash deploy/restore.sh backups/备份编号 --confirm-overwrite（覆盖当前数据库和附件）' >&2; exit 2; fi
target="$(realpath -e -- "$1")"
if [[ "$target" != "$ROOT/backups/"* || ! -f "$target/SHA256SUMS" ]]; then echo '仅接受本项目backups内的完整备份目录。' >&2; exit 2; fi
(cd "$target" && sha256sum -c SHA256SUMS)
if tar -tzf "$target/uploads.tar.gz" | grep -Ev '^uploads(/[^[:cntrl:]]*)?$' >/dev/null; then echo '附件归档目录不合法。' >&2; exit 2; fi
if tar -tzf "$target/uploads.tar.gz" | grep -E '(^|/)\.\.(/|$)' >/dev/null; then echo '归档包含越界路径。' >&2; exit 2; fi
# 先备份当前状态，再开始覆盖；失败时保持应用停止以免写入不一致数据。
bash "$ROOT/deploy/backup.sh"
stage="$(mktemp -d "$ROOT/data/restore.XXXXXX")"
tar -xzf "$target/uploads.tar.gz" --no-same-owner -C "$stage"
dc stop nginx app
trap 'echo "恢复未完成，应用保持停止。请查看错误并使用覆盖前备份恢复。" >&2' ERR
dc exec -T db sh -c 'pg_restore --clean --if-exists --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$target/database.dump"
mv -- "$ROOT/data/uploads" "$stage/uploads-before-restore"
mv -- "$stage/uploads" "$ROOT/data/uploads"
chown -R 1000:1000 "$ROOT/data/uploads"
if [[ "${RESTORE_KEEP_STOPPED:-0}" != '1' ]]; then
  dc start app nginx
  require_healthy
fi
trap - ERR
echo "恢复成功。覆盖前附件暂留在 $stage/uploads-before-restore；确认后可人工清理。"
