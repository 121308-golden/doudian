// 构建完成后生成前端包、后端包与完整更新包；只打包按项目阶段整理的说明资料；不包含本机local、凭据或数据库。
// 部署原理入口：docs/05-部署与运维/01-前后端分离架构.md；操作入口：docs/05-部署与运维/03-日常更新操作手册.md。
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'output');fs.mkdirSync(out,{recursive:true});
for(const p of ['frontend/dist/index.html','server/dist/main.js','server/migrations/004_analytics.sql'])if(!fs.existsSync(path.join(root,p)))throw Error('请先构建：缺少 '+p);
function tar(name,files){const dest=path.join(out,name),r=spawnSync('tar',['-czf',dest,...files],{cwd:root,windowsHide:true,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||'打包失败');return dest;}
const front=['frontend/dist','deploy/Dockerfile.frontend','deploy/nginx.conf'];
const back=['server/dist','server/migrations','server/package.json','server/package-lock.json','deploy/Dockerfile.backend'];
const docs=['docs/README.md',...['00-全流程入门','01-产品与范围','02-交互与埋点','03-接口与数据','04-开发与测试','05-部署与运维','06-项目维护'].map(name=>'docs/'+name),'docs/99-历史参考'];
for(const f of docs)if(!fs.existsSync(path.join(root,f)))throw Error('缺少当前文档 '+f);
const files=[tar('doudian-frontend.tar.gz',front),tar('doudian-backend.tar.gz',back),tar('doudian-split-release.tar.gz',[...front,...back,'deploy/compose.yml','deploy/.env.example','deploy/common.sh','deploy/update.sh','deploy/backup.sh','deploy/restore.sh','deploy/rollback.sh','deploy/rollback-frontend.sh','deploy/verify-management.sh','server/test/management-runtime.cjs','release/upgrade-split.sh','.dockerignore',...docs])];
fs.writeFileSync(path.join(out,'SHA256SUMS'),files.map(f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')+'  '+path.basename(f)).join('\n')+'\n');
for(const f of files)console.log(path.relative(root,f)+' · '+fs.statSync(f).size+' 字节');
