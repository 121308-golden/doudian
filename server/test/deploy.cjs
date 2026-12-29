const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const YAML=require('yaml');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const compose=YAML.parse(read('deploy/compose.yml'));const {app,db,nginx}=compose.services;
assert.ok(!app.ports&&!db.ports,'应用与数据库不能映射宿主端口');assert.match(nginx.ports[0],/^127\.0\.0\.1:/);
assert.ok(db.volumes.some(v=>v.includes('../data/postgres:')));assert.ok(app.volumes.some(v=>v.includes('../data/uploads:')));
assert.equal(app.depends_on.db.condition,'service_healthy');assert.equal(nginx.depends_on.app.condition,'service_healthy');assert.equal(app.environment.DB_POOL_SIZE,5);
assert.equal(app.environment.HOST,'0.0.0.0');assert.ok(app.mem_limit&&db.mem_limit&&nginx.mem_limit);assert.equal(app.read_only,true);
const nginxConf=read('deploy/nginx.conf');assert.match(nginxConf,/set \$backend http:\/\/app:3000/);assert.match(nginxConf,/proxy_pass \$backend/);assert.match(nginxConf,/resolver 127\.0\.0\.11/);assert.match(nginxConf,/client_max_body_size 21m/);assert.match(nginxConf,/root \/usr\/share\/nginx\/html/);assert.match(nginxConf,/location \/api\//);
const docker=read('deploy/Dockerfile.backend');assert.match(docker,/USER node/);assert.match(docker,/COPY.*server\/dist/);assert.ok(!/COPY.*prototype|COPY.*frontend/.test(docker),'后端镜像不含前端');assert.equal(app.build.dockerfile,'deploy/Dockerfile.backend');assert.equal(app.environment.SERVE_FRONTEND,'false');assert.equal(nginx.build.dockerfile,'deploy/Dockerfile.frontend');assert.match(read('deploy/Dockerfile.frontend'),/COPY frontend\/dist/);assert.ok(!read('.dockerignore').split(/\r?\n/).includes('server/dist'),'构建结果必须进入Docker上下文');
assert.ok(fs.existsSync(path.join(root,'frontend/src/js/analytics.js')),'正式前端包含本地演示统计模块');
for(const f of ['backup','restore','update','rollback']){const s=read('deploy/'+f+'.sh');assert.ok(s.startsWith('#!/usr/bin/env bash'));assert.ok(!s.includes('\r'),'Linux脚本使用LF换行');}
assert.match(read('deploy/restore.sh'),/confirm-overwrite/);assert.match(read('deploy/restore.sh'),/sha256sum -c/);assert.match(read('deploy/backup.sh'),/pg_dump/);assert.match(read('deploy/rollback.sh'),/RESTORE_KEEP_STOPPED=1/);
const migrations=fs.readdirSync(path.join(root,'server/migrations')).filter(f=>f.endsWith('.sql'));assert.ok(migrations.length>=2);
assert.match(read('deploy/update.sh'),/frontend\|backend\|all/);assert.match(read('deploy/update.sh'),/up -d --no-deps app/);assert.match(read('deploy/update.sh'),/up -d --no-deps nginx/);
console.log('独立部署静态检查通过：前后端独立镜像、动态后端寻址、地址隔离、持久目录、资源上限、健康检查和恢复保护。Docker及Nginx运行时仍待服务器验收。');
