# 前端

原生HTML、CSS和JavaScript实现，沿用现有页面交互，不引入额外构建依赖。

```text
frontend/
├── index.html       # 正式页面模板
├── src/js/          # 页面、画布、材料与真实服务适配
├── src/styles/      # 通用样式、管理平台与引导
├── public/assets/   # 发布用静态图片
├── build.cjs        # 生成独立静态发布产物
├── preview.cjs      # 本机预览与API代理
└── dist/            # 自动生成，不提交
```

从根目录运行 `npm run build:frontend`，再运行 `npm run preview`，访问 `http://localhost:8080`。预览默认代理到 `http://127.0.0.1:3000`，可用 `API_UPSTREAM` 和 `WEB_PORT` 环境变量调整。

正式页面必须经构建后由HTTP服务提供，不直接双击 `frontend/index.html`。无需后端的演示入口仍是 [原型首页](../prototype/index.html)，两者复用同一份源码，避免两套页面逐渐不一致。素材来源与许可见 [参考资料](../resources/README.md)。
