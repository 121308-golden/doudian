// 自动读取忽略目录中的开发配置；不把数据库密码写入命令行或日志。
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const config=path.resolve(__dirname,'../.runtime/database.env');
if(!fs.existsSync(config)){console.error('请先执行 npm.cmd run dev:db');process.exit(1);}
const env={...process.env,...require('dotenv').parse(fs.readFileSync(config))};
const child=spawn(process.execPath,['dist/main.js'],{cwd:path.resolve(__dirname,'..'),env,stdio:'inherit',windowsHide:true});
child.on('exit',code=>{process.exitCode=code||0;});
process.on('SIGINT',()=>child.kill('SIGINT'));process.on('SIGTERM',()=>child.kill('SIGTERM'));
