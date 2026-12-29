# 跨模块与原型测试

`prototype/` 保存当前原型测试，`prototype/legacy/` 保留历史阶段用例。后端模块自己的测试留在 `../server/test/`，便于随服务开发维护。

从根目录运行 `npm run test:prototype`。原型输入由 `prototype/paths.cjs` 定位，输出统一写到被Git忽略的 `artifacts/test-results/prototype/`。历史脚本不作为当前免费版本通过标准。

环境与验证边界见[测试说明](../docs/04-开发与测试/README.md)。
