// 本地开发专用；生产环境使用 Compose 中的 PostgreSQL。
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const runtime = path.join(root, '.runtime');
// 上游Windows PostgreSQL不兼容中文路径。为本项目创建当前用户的虚拟盘别名，不复制数据。
const alias = 'Q:';
if (!fs.existsSync(alias + '/')) {
  const r = spawnSync('subst.exe', [alias, path.resolve(root, '..')], { encoding: 'utf8', windowsHide: true });
  if (r.status) throw Error('无法建立开发目录别名Q:：' + r.stderr);
}
if (!fs.existsSync(alias + '/server/package.json') || fs.readFileSync(alias + '/server/package.json', 'utf8') !== fs.readFileSync(path.join(root, 'package.json'), 'utf8')) throw Error('Q:已被其他目录占用，请修改dev-db.cjs中的alias');
const native = alias + '/server/.runtime';
const data = native + '/pgdata';
const bin = alias + '/server/node_modules/@embedded-postgres/windows-x64/native/bin';
function run(name, args) { const r = spawnSync(path.join(bin, name + '.exe'), args, { encoding: 'utf8', windowsHide: true }); if (r.error) throw r.error; if (r.status) throw Error(r.stdout + r.stderr); return r.stdout; }
(async () => {
  fs.mkdirSync(runtime, { recursive: true });
  if (!fs.existsSync(path.join(data, 'PG_VERSION'))) {
    const password = randomBytes(24).toString('hex');
    const pw = path.join(runtime, 'init-password'); fs.writeFileSync(pw, password, { mode: 0o600 });
    try { run('initdb', ['-D', data, '-U', 'doudian', '--pwfile', pw, '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C']); } finally { fs.unlinkSync(pw); }
    fs.writeFileSync(path.join(runtime, 'database.env'), `DATABASE_URL=postgres://doudian:${password}@127.0.0.1:55432/postgres\nUPLOAD_DIR=./.runtime/uploads\nPUBLIC_ORIGIN=http://localhost:3000\n`, { mode: 0o600 });
  }
  const command = process.argv[2] || 'start';
  if (command === 'stop') { console.log(run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'])); return; }
  if (command === 'status') { console.log(run('pg_ctl', ['-D', data, 'status'])); return; }
  const status = spawnSync(path.join(bin, 'pg_ctl.exe'), ['-D', data, 'status'], { encoding: 'utf8', windowsHide: true });
  if (status.status !== 0) {
    // 仅在用户主动运行命令的现有终端内前台启动。
    // Windows下分离启动的PostgreSQL及其子进程可能唤起终端，不能使用detached/unref充当后台服务。
    const child = spawn(path.join(bin, 'postgres.exe'), ['-D', data, '-h', '127.0.0.1', '-p', '55432', '-c', 'max_connections=25', '-c', 'shared_buffers=64MB'], { detached: false, stdio: 'inherit', windowsHide: true });
    child.on('error', e => { console.error('开发数据库进程启动失败：' + e.message); process.exitCode = 1; });
    child.on('exit', code => { if (code) process.exitCode = code; });
    const stop = () => {
      const r = spawnSync(path.join(bin, 'pg_ctl.exe'), ['-D', data, '-m', 'fast', '-w', '-t', '10', 'stop'], { encoding: 'utf8', windowsHide: true });
      if (r.status && child.exitCode === null) console.error('请在另一个终端执行 node scripts/dev-db.cjs stop 确认数据库已停止。');
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    const { Client } = require('pg');
    const url = fs.readFileSync(path.join(runtime, 'database.env'), 'utf8').match(/^DATABASE_URL=(.+)$/m)[1];
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt++) {
      const c = new Client({ connectionString: url, connectionTimeoutMillis: 500 });
      try { await c.connect(); await c.query('SELECT 1'); ready = true; break; } catch { await new Promise(r => setTimeout(r, 250)); } finally { await c.end().catch(() => {}); }
    }
    if (!ready) { stop(); throw Error('开发数据库启动失败，请查看当前终端中的数据库错误。'); }
    console.log('开发数据库以前台方式运行，请保持当前终端；不会自动创建分离的后台终端。');
  }
  console.log(run('postgres', ['--version']).trim());
  // 网站与自动化测试使用不同数据库；postgres库只用于本地维护连接。
  const file = path.join(runtime, 'database.env');
  const settings = require('dotenv').parse(fs.readFileSync(file));
  const url = new URL(settings.DATABASE_URL);
  if (url.pathname === '/postgres') {
    const { Client } = require('pg'); const client = new Client({ connectionString: url.toString() });
    try { await client.connect(); if (!(await client.query("SELECT 1 FROM pg_database WHERE datname='doudian'")).rows.length) await client.query('CREATE DATABASE doudian'); } finally { await client.end(); }
    url.pathname = '/doudian'; settings.DATABASE_URL = url.toString();
    fs.writeFileSync(file, Object.entries(settings).map(([k,v])=>k+'='+v).join('\n')+'\n', { mode: 0o600 });
  }
  console.log('开发数据库已就绪，连接配置保存在忽略目录 server/.runtime/database.env（不输出密码）。');
})().catch(e => { console.error(e.message); process.exitCode = 1; });
