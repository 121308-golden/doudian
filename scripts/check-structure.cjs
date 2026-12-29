// 目录整理后的基础校验：不安装软件，不连接数据库或服务器。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),exists=f=>fs.existsSync(path.join(root,f));
for(const f of ['frontend/index.html','frontend/src/js/core.js','frontend/public/assets/photos/craft-3.jpg','server/src/main.ts','server/migrations/003_management.sql','prototype/index.html','prototype/管理平台演示.html','tests/prototype/paths.cjs','docs/README.md','docs/00-全流程入门/README.md','docs/01-产品与范围/README.md','docs/02-交互与埋点/README.md','docs/03-接口与数据/README.md','docs/04-开发与测试/README.md','docs/05-部署与运维/README.md','docs/06-项目维护/README.md','docs/99-历史参考/README.md','resources/README.md','release/package.cjs'])assert.ok(exists(f),'缺少 '+f);
for(const file of ['frontend/index.html','prototype/index.html','prototype/管理平台演示.html'])for(const m of read(file).matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g))assert.ok(fs.existsSync(path.resolve(root,path.dirname(file),m[1])),'入口引用失效 '+file+' -> '+m[1]);
for(const directory of ['frontend/src/js','tests/prototype','tests/prototype/legacy'])for(const file of fs.readdirSync(path.join(root,directory)).filter(f=>/\.(?:js|cjs)$/.test(f)))new Function(read(directory+'/'+file));
assert.ok(!exists('prototype/core.js'),'原型目录不再保留正式源码副本');
assert.ok(!exists('doudian-release.tar.gz')&&!exists('server/doudian-release.tar.gz'),'旧发布包应归档');
for(const f of ['.agents/','.tools/','artifacts/','release/output/','**/.runtime/'])assert.ok(read('.gitignore').includes(f),'缺少Git忽略规则 '+f);
for(const file of fs.readdirSync(path.join(root,'deploy')).filter(f=>f.endsWith('.sh')).map(f=>'deploy/'+f).concat('release/upgrade-split.sh'))assert.ok(!read(file).includes('\r'),'Linux脚本必须使用LF '+file);
const build=read('frontend/build.cjs');assert.ok(build.includes("path.join(__dirname,'src')"));assert.ok(!build.includes("path.join(root,'prototype')"));
const packageScript=read('release/package.cjs');assert.ok(packageScript.includes('05-部署与运维'));assert.ok(exists('docs/05-部署与运维/01-前后端分离架构.md'));assert.ok(exists('docs/05-部署与运维/03-日常更新操作手册.md'));assert.ok(!/archive\/deployment/.test(packageScript),'完整发布包不得收录旧一体部署');
const workflow=read('.github/workflows/ci.yml');assert.ok(workflow.includes('npm run build')&&workflow.includes('npm test'));
const markdown=['README.md','CONTRIBUTING.md','SECURITY.md'];
function docs(directory){for(const entry of fs.readdirSync(path.join(root,directory),{withFileTypes:true})){if(['archive','local'].includes(entry.name))continue;const file=directory+'/'+entry.name;if(entry.isDirectory())docs(file);else if(file.endsWith('.md'))markdown.push(file);}}
docs('docs');
for(const file of markdown)for(const m of read(file).matchAll(/\[[^\]]+\]\(([^)]+)\)/g)){const target=m[1];if(/^(https?:|mailto:|#|\/)/.test(target)||target.includes(' '))continue;assert.ok(fs.existsSync(path.resolve(root,path.dirname(file),target.split('#')[0])),'文档引用失效 '+file+' -> '+target);}
console.log('目录与引用检查通过：页面入口、源码语法、素材、发布路径、忽略规则和脚本换行。');
