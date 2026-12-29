import 'reflect-metadata';
import { config } from 'dotenv';
config({ path: process.env.ENV_FILE || '.env', quiet: true });
import { Db } from './db';
import { Identity } from './auth';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
async function main() {
  if (!process.env.DATABASE_URL) throw Error('请配置DATABASE_URL');
  const db = new Db();
  try {
    await db.migrate();
    if (process.argv[2] === 'migrate') { console.log('数据库迁移完成'); return; }
    if (process.argv[2] !== 'admin') throw Error('命令仅支持migrate或admin');
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      const username = await rl.question('管理员账号（以字母开头4至24位）：');
      // 禁止把密码作为命令参数，避免写入shell历史。生产推荐通过环境变量安全注入。
      const password = process.env.ADMIN_INITIAL_PASSWORD || await rl.question('初始密码（15至64位，此终端输入可见，勿共享屏幕）：');
      const user = await new Identity(db).createAdmin(username, password);
      console.log('已创建管理员：' + user.username + '；请及时登录修改初始密码。');
    } finally { rl.close(); }
  } finally { await db.onModuleDestroy(); }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
