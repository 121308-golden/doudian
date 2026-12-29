# 发布工具：构建后把运行文件装进压缩包

在Windows项目根目录先构建并检查，再打包：

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run package
```

构建生成前后端 `dist`，打包将这些运行文件、迁移和部署工具装进 `output/` 压缩包。完整包 `doudian-split-release.tar.gz` 可用于当前整站更新，不只限于最早的架构迁移；另两个包供已确认兼容的前端或后端单独更新。`SHA256SUMS` 与程序包成套生成。

这些命令不上传文件、不运行云端容器。`upgrade-split.sh` 从服务器暂存目录更新已有项目，要求原配置和数据目录存在，不能安装空站。

第一次不懂这些词先看 [全流程学习手册](../docs/00-全流程入门/01-全流程学习手册.md)，实际命令统一看 [日常更新操作手册](../docs/05-部署与运维/03-日常更新操作手册.md)。旧发布包在本机 `artifacts/archive/releases/`，不作为当前更新输入。
