# 豆点 · 拼豆分享与创作平台

面向拼豆爱好者的免费社区：发现图纸、分享成品、图片转图、私人草稿、逐色跟拼，以及服务端内容审核和账号权限管理。

前端采用原生HTML、CSS和JavaScript，后端采用NestJS与PostgreSQL。前端、后端独立打包，通过Nginx提供统一访问入口，可以部署在同一台服务器。

## 功能范围

- 成品分享、免费图纸发布与审核、搜索、收藏、点赞和关注。
- 按品牌色卡转图、颜色高亮、五格辅助线、绘图编辑与新手引导。
- 私人草稿、跟拼进度、评论、私信、内容屏蔽、举报与客服工单。
- 管理平台逐账号配置准入、模块可见性、只读与处理权限；操作留痕。
- 付费、短信和邮件服务尚未接入，相关入口提示“该功能正在开发”。

这是持续开发中的个人项目。模拟演示、本地验证和服务器验收有明确区分，详见[测试入口与阶段关系](docs/04-开发与测试/README.md)。

## 项目结构

```text
.
├── frontend/         # 正式前端源码、静态资源、构建与预览
├── server/           # 后端接口、权限、数据库迁移和服务测试
├── prototype/        # 无后端的交互演示入口
├── tests/            # 原型交互测试及历史用例
├── deploy/           # Docker、Nginx、备份恢复与独立更新
├── release/          # 发布打包与已有网站更新工具
├── scripts/          # 仓库级检查
├── docs/             # 按项目流程编号的说明书（00入门至06维护）
├── resources/        # 品牌色卡、素材来源与上游许可
├── openspec/         # 既有需求变更与规范记录
└── .github/          # 持续集成与协作模板
```

依赖、数据库、截图和发布压缩包不提交Git。详细迁移对照见[项目结构与整理记录](docs/06-项目维护/01-项目结构与维护说明.md)。

## 快速体验原型

直接用浏览器打开 [prototype/index.html](prototype/index.html)，无需安装数据库或启动后端。[管理平台演示](prototype/管理平台演示.html) 与其共用本地数据。演示入口需要整个仓库中的共享资源，不能只复制HTML文件。

原型数据保存在浏览器，仅用于体验，不代表真实账号或服务器权限。

## 构建真实网站

需要Node.js 22或更新版本，推荐Node.js 24。首先安装后端依赖，再分别构建：

```bash
npm ci --prefix server
npm run build
```

生成 `frontend/dist/` 和 `server/dist/`，两个目录均为构建结果。Windows遇到执行策略限制时使用 `npm.cmd`。

安装依赖与构建不会启动数据库、创建虚拟盘或弹出后台终端。真实网站需要已配置的PostgreSQL；可使用服务器上的数据库，不要求安装本机数据库。

## 本机开发运行

将 `server/.env.example` 复制为 `server/.env` 并配置自己的数据库。独立前端预览时，将后端配置设为：

```dotenv
PUBLIC_ORIGIN=http://localhost:8080
SERVE_FRONTEND=false
```

在你自己打开的两个终端分别执行：

```bash
# 后端：读取 server/.env
npm --prefix server start

# 前端：访问 http://localhost:8080，代理 /api/ 到 localhost:3000
npm run preview
```

已有本机旧开发数据库的维护方式见[后端说明](server/README.md)，不要移动或提交 `server/.runtime/`。

## 检查与发布

```bash
npm test                 # 目录、权限单元和部署静态检查，无需数据库
npm run test:ui          # 真实模式界面契约测试，需要Chrome与Playwright
npm run test:prototype   # 本地演示交互测试
npm run package          # 构建后生成三个独立发布包
```

浏览器、真实数据库和服务器验收所需环境见[测试说明](docs/04-开发与测试/README.md)。发布包在 `release/output/`。先看[文档阅读地图](docs/README.md)理解顺序，实际发布只按[日常更新操作手册](docs/05-部署与运维/03-日常更新操作手册.md)执行；架构解释见[前后端部署说明](docs/05-部署与运维/01-前后端分离架构.md)，空服务器另看首次部署准备。实际业务以对应版本的服务器与浏览器验收为准。

## 文档与协作

- [文档总入口](docs/README.md) · [产品需求](docs/01-产品与范围/01-产品需求_PRD.md)
- [接口与数据设计](docs/03-接口与数据/01-接口与数据设计.md) · [全流程学习手册](docs/00-全流程入门/01-全流程学习手册.md)
- [开发与协作](CONTRIBUTING.md) · [安全说明](SECURITY.md)
- [素材来源与许可](resources/README.md)

当前未为整个仓库指定开源许可证；公开仓库不额外授予代码或素材的使用许可。第三方素材与数据保留各自的来源及许可说明。
