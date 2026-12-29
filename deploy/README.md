# 部署配置

当前使用 `Dockerfile.frontend`、`Dockerfile.backend` 和 `compose.yml` 分别运行前端、后端和数据库。后端服务名 `app`、前端服务名 `nginx` 沿用旧部署，保留现有持久目录。

- `nginx.conf`：静态页面和 `/api/` 反向代理。
- `update.sh frontend|backend|all`：独立或同时发布。
- `backup.sh`、`restore.sh`：数据库和附件的完整备份恢复。
- `rollback.sh`、`rollback-frontend.sh`：整体或仅前端回退。
- `verify-management.sh`：在服务器临时隔离库中验证真实管理闭环。
- `.env.example`：配置模板，不填真实密码后提交。

操作步骤统一见 [日常更新手册](../docs/05-部署与运维/03-日常更新操作手册.md)，原理见 [部署说明](../docs/05-部署与运维/01-前后端分离架构.md)，首次空站与数据恢复分别看该说明的对应入口。旧一体式Dockerfile和旧操作手册已从当前文档移除；现在仅维护本目录中的前后端分离Compose配置。
