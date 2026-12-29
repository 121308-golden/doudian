#!/usr/bin/env bash
# 从上传并解压后的“暂存目录”执行；参数是已核实的原项目绝对路径。
set -Eeuo pipefail
SOURCE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
if [[ $# -ne 2 || "$2" != '--confirm-upgrade' ]]; then echo '用法：bash release/upgrade-split.sh /已核实的原项目目录 --confirm-upgrade' >&2; exit 2; fi
TARGET="$(realpath -e -- "$1")"
if [[ "$TARGET" == '/' || "$TARGET" == "$HOME" || "$TARGET" == "$SOURCE" ]]; then echo '原项目目录不合法，不能是根目录、用户目录或暂存目录。' >&2; exit 2; fi
for f in deploy/compose.yml deploy/.env deploy/backup.sh; do test -f "$TARGET/$f" || { echo "原项目缺少 $f" >&2; exit 2; }; done
for f in frontend/dist/index.html server/dist/main.js server/migrations/003_management.sql; do test -f "$SOURCE/$f" || { echo "上传包缺少 $f" >&2; exit 2; }; done
if test -f "$SOURCE/deploy/.env"; then echo '暂存目录混入环境配置，请重新解压到新的空目录。' >&2; exit 2; fi
test -d "$TARGET/data/postgres" || { echo '未找到原数据库目录，拒绝猜测。' >&2; exit 2; }
old="$TARGET/backups/legacy-config-$(date -u +%Y%m%dT%H%M%SZ)-$RANDOM"
mkdir -p "$old";chmod 700 "$old"
cp -a "$TARGET/deploy" "$old/deploy"
chmod 600 "$old/deploy/.env"
echo '先使用原配置备份现有数据库与附件…'
bash "$TARGET/deploy/backup.sh"
# 不上传、覆盖 .env，不触碰 data、backups 或原有本地数据库。
for part in frontend server deploy; do
  mkdir -p "$TARGET/$part"
  cp -a "$SOURCE/$part/." "$TARGET/$part/"
done
cp "$SOURCE/.dockerignore" "$TARGET/.dockerignore"
echo "旧部署配置已保存：$old/deploy"
bash "$TARGET/deploy/update.sh" all
bash "$TARGET/deploy/verify-management.sh"
echo '切换与隔离库验证完成。请继续检查页面、现有账号、上传文件和原有跟拼记录。'
