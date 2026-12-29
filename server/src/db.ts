import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, types } from 'pg';
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
types.setTypeParser(20, value => Number(value));

@Injectable()
export class Db implements OnModuleDestroy {
  readonly pool = new Pool({ connectionString: process.env.DATABASE_URL, max: Math.min(10, Math.max(1, Number(process.env.DB_POOL_SIZE || 5))), connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000 });
  private scope = new AsyncLocalStorage<PoolClient>();
  async q(sql: string, values: any[] = []): Promise<any[]> { return (await (this.scope.getStore() || this.pool).query(sql, values)).rows; }
  async one(sql: string, values: any[] = []) { return (await this.q(sql, values))[0]; }
  async tx<T>(fn: () => Promise<T>): Promise<T> {
    if (this.scope.getStore()) return fn();
    const c = await this.pool.connect();
    try { await c.query('BEGIN'); const result = await this.scope.run(c, fn); await c.query('COMMIT'); return result; }
    catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }
  async migrate() {
    await this.tx(async () => {
      await this.q('SELECT pg_advisory_xact_lock(71290861)');
      await this.q('CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
      const directory = path.resolve(__dirname, '../migrations');
      for (const name of (await readdir(directory)).filter(n => /^\d+.*\.sql$/.test(n)).sort()) {
        const sql = await readFile(path.join(directory, name), 'utf8'), checksum = createHash('sha256').update(sql).digest('hex');
        const old = await this.one('SELECT checksum FROM schema_migrations WHERE name=$1', [name]);
        if (old) { if (old.checksum !== checksum) throw new Error('已执行的迁移被修改：' + name); continue; }
        await this.q(sql); await this.q('INSERT INTO schema_migrations(name,checksum) VALUES($1,$2)', [name, checksum]);
      }
    });
  }
  async onModuleDestroy() { await this.pool.end(); }
}
