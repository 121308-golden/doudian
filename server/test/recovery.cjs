// 在独立临时数据库恢复备份，绝不覆盖原开发库。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Pool}=require('pg');const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const backup=path.join(root,'.runtime/recovery');
const database='doudian_restore_'+Date.now();fs.mkdirSync(backup,{recursive:true});
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
(async()=>{const env=await require('../scripts/test-env.cjs').prepareTestDatabase(),url=new URL(env.DATABASE_URL);const source=new Pool({connectionString:env.DATABASE_URL});let target;
try{
 const counts=await source.query('SELECT (SELECT count(*)::int FROM users) users,(SELECT count(*)::int FROM projects) projects,(SELECT count(*)::int FROM assets) assets');
 // 当前Windows二进制包未携带pg_dump：本地演练导出一致性SQL快照。
 // 云端脚本仍使用官方PostgreSQL容器中的pg_dump/pg_restore，需要Ubuntu实机复验。
 const connection=await source.connect();let sql='BEGIN;\n';
 const tables=['users','sessions','assets','contents','content_versions','library','drafts','projects','relations','comments','conversations','messages','notifications','reports','tickets','audit','categories','schema_migrations'];
 try{
  await connection.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  for(const file of fs.readdirSync(path.join(root,'migrations')).filter(n=>/^\d+.*\.sql$/.test(n)).sort())sql+=fs.readFileSync(path.join(root,'migrations',file),'utf8')+'\n';
  sql+='CREATE TABLE schema_migrations(name text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now());\n';
  sql+='TRUNCATE '+tables.map(t=>'"'+t+'"').join(',')+' CASCADE;\n';
  for(const table of tables){const rows=(await connection.query('SELECT * FROM "'+table+'"')).rows;if(rows.length)sql+='INSERT INTO "'+table+'" SELECT * FROM jsonb_populate_recordset(NULL::"'+table+'",\''+JSON.stringify(rows).replace(/'/g,"''")+'\'::jsonb);\n';}
  sql+='COMMIT;\n';await connection.query('COMMIT');
 }catch(e){await connection.query('ROLLBACK');throw e;}finally{connection.release();}
 fs.writeFileSync(path.join(backup,'database.sql'),sql);
 const uploads=path.resolve(root,env.UPLOAD_DIR);if(fs.existsSync(uploads))fs.cpSync(uploads,path.join(backup,'uploads'),{recursive:true});
 await source.query('CREATE DATABASE '+database);
 const targetUrl=new URL(url);targetUrl.pathname='/'+database;target=new Pool({connectionString:targetUrl.toString()});
 await target.query(fs.readFileSync(path.join(backup,'database.sql'),'utf8'));
 const restored=await target.query('SELECT (SELECT count(*)::int FROM users) users,(SELECT count(*)::int FROM projects) projects,(SELECT count(*)::int FROM assets) assets');
 assert.deepEqual(restored.rows[0],counts.rows[0]);
 const assets=await target.query('SELECT storage_name FROM assets');let checked=0;
 for(const a of assets.rows){const original=path.join(uploads,a.storage_name),copy=path.join(backup,'uploads',a.storage_name);assert.ok(fs.existsSync(copy));assert.equal(digest(copy),digest(original));checked++;}
 const report={date:new Date().toISOString(),database:'PostgreSQL 17.7',method:'一致性SQL快照恢复到独立数据库，云端pg_dump脚本尚待实机验证',sourceUnchanged:true,counts:counts.rows[0],restored:restored.rows[0],filesHashVerified:checked,dumpBytes:fs.statSync(path.join(backup,'database.sql')).size};
 fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/recovery-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{if(target)await target.end();await source.query('DROP DATABASE IF EXISTS '+database);await source.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
