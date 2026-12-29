# 本地交互原型

双击 [index.html](index.html) 体验社区，或打开 [管理平台演示.html](管理平台演示.html) 体验管理操作。两者共用同一份浏览器演示数据，不连接云服务器。

入口路径保持不变；正式JS和CSS已统一到 `../frontend/src/`，示例照片位于 `../frontend/public/assets/photos/`。请保留整个项目目录，不要单独复制HTML。真实网站通过 `npm run build` 构建，使用服务端账号和数据库。

- [管理平台交互说明](../docs/02-交互与埋点/02-管理平台原型体验.md)
- [设计与交互说明](../docs/02-交互与埋点/01-页面与交互设计.md)
- [产品需求](../docs/01-产品与范围/01-产品需求_PRD.md)
- [历史原型说明](../docs/99-历史参考/02-早期原型说明_非当前流程.md)

原型脚本放在 `../tests/prototype/`，截图和导出文件写到 `../artifacts/test-results/prototype/`，不再与页面源码混放。
