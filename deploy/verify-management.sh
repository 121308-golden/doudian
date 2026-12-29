#!/usr/bin/env bash
source "$(dirname -- "${BASH_SOURCE[0]}")/common.sh"
test -f "$ROOT/server/test/management-runtime.cjs"
# 不映射端口、不触碰正式业务库；测试会自动移除自己的随机隔离库。
dc run --rm --no-deps \
  -v "$ROOT/server/test/management-runtime.cjs:/app/server/test/management-runtime.cjs:ro" \
  --entrypoint node app test/management-runtime.cjs
