# 后端

NestJS、Express与PostgreSQL。`src/` 保存业务接口和权限，`migrations/` 保存按序执行的数据库迁移，`test/` 保存服务测试，`scripts/` 保存本机开发辅助工具。

```bash
npm ci
npm run build
```

复制 `.env.example` 为 `.env`，配置自己的数据库连接后运行 `npm start`。只安装依赖或编译不会自动安装、启动数据库。生产环境通过前后端分离的Docker Compose运行，参见 [运行架构说明](../docs/05-部署与运维/01-前后端分离架构.md)。

默认保留同机开发兼容模式，从 `../frontend/dist/` 提供已构建页面；独立部署设置 `SERVE_FRONTEND=false`，后端只提供API。不要将浏览器演示缓存导入真实身份或权限系统。

`server/.runtime/` 是现有本机数据、上传和测试恢复资料的保留位置，不移动、不提交Git。Windows本地数据库辅助脚本仅在主动执行 `npm run dev:db` 时使用，非必须步骤。

测试分类和所需环境见 [测试说明](../docs/04-开发与测试/README.md)。
