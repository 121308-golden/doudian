# 开发与协作

## 环境与安装

使用Node.js 22或更新版本，部署使用Docker Compose。根目录只提供命令编排，不重复安装一份后端依赖：

```bash
npm ci --prefix server
npm run build
npm test
```

Windows PowerShell如遇执行策略限制，将 `npm` 写成 `npm.cmd`。安装依赖不会自动启动数据库。真实业务验证需要自行配置PostgreSQL；可使用服务器隔离测试流程，不要求在Windows安装本地数据库。

## 文件放置规则

- 网页行为放在 `frontend/src/js/`，样式放在 `frontend/src/styles/`，静态图片放在 `frontend/public/`。
- 接口和权限放在 `server/src/`，新的数据库变更新增到 `server/migrations/`，不要修改已经执行的迁移。
- 独立后端测试与源码放在同一服务目录；本地原型测试放在 `tests/prototype/`。
- 当前文档按 `docs/00` 至 `docs/06` 阶段阅读；`docs/99-历史参考/` 只保留早期产品与原型背景。
- 截图、导出、报告和旧发布包放在 `artifacts/`；新发布包由 `npm run package` 生成到 `release/output/`，两者均不提交。

## 提交前检查

```bash
npm run build
npm test
```

涉及页面事件时额外运行 `npm run test:ui`；它使用模拟API，不能代替真实数据库验收。原型交互变化运行 `npm run test:prototype`。这两类浏览器测试需要Chrome与Playwright，路径通过 `CHROME_PATH` 和 `PLAYWRIGHT_MODULE` 指定，详见 [测试说明](docs/04-开发与测试/README.md)。

只提交相关源码、锁文件、迁移与文档。不要提交真实 `.env`、数据库、上传文件、私钥或本机AI工具。提交前使用 `git status --short` 和 `git diff --cached` 检查暂存内容。

## 设计记录

现有产品和设计见 `docs/01-产品与范围/`、`docs/02-交互与埋点/`。使用项目内OpenSpec时遵守 `AGENTS.md`；本机工具入口依赖被忽略的 `.tools/`，不属于应用运行依赖。克隆后的正常构建和测试不要求安装OpenSpec。
