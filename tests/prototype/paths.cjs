// 原型入口与测试产物分离；所有测试输出写入被 Git 忽略的 artifacts/。
const fs=require('node:fs'),path=require('node:path');
const project=path.resolve(__dirname,'../..');
const output=path.join(project,'artifacts/test-results/prototype');
fs.mkdirSync(output,{recursive:true});
module.exports={project,prototype:path.join(project,'prototype'),assets:path.join(project,'frontend/public/assets'),output};
