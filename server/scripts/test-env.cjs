const fs=require('node:fs'),path=require('node:path');const {Pool}=require('pg');
const root=path.resolve(__dirname,'..');
async function prepareTestDatabase(){
 if(process.env.TEST_DATABASE_URL){
  const url=new URL(process.env.TEST_DATABASE_URL);
  if(!/^\/doudian_test(?:_[a-z0-9_]+)?$/.test(url.pathname))throw Error('只允许名称为 doudian_test 或 doudian_test_ 前缀的隔离测试库');
  return {DATABASE_URL:url.toString(),UPLOAD_DIR:process.env.TEST_UPLOAD_DIR||'./.runtime/test-uploads'};
 }
 const settings=require('dotenv').parse(fs.readFileSync(path.join(root,'.runtime/database.env')));
 const url=new URL(settings.DATABASE_URL);
 if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('集成测试只允许本机开发数据库');
 const admin=new URL(url);admin.pathname='/postgres';const db=new Pool({connectionString:admin.toString()});
 const name='doudian_test';try{if(!(await db.query('SELECT 1 FROM pg_database WHERE datname=$1',[name])).rows.length)await db.query('CREATE DATABASE '+name);}finally{await db.end();}
 url.pathname='/'+name;return{...settings,DATABASE_URL:url.toString(),UPLOAD_DIR:'./.runtime/test-uploads'};
}
module.exports={prepareTestDatabase};
