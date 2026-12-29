const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.join(__dirname,'src'),out=path.join(__dirname,'dist');
fs.mkdirSync(out,{recursive:true});
const js=['assets','palettes','core','workspace','views','app','community','materials','services','gates','live','analytics','analytics-live','messages-live','admin-live','admin-preview','analytics-dashboard','studio-tutorial'];
const css=['styles','admin-preview','studio-tutorial'];
let html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
html=html.replace('<head>','<head>\n  <script src="runtime.js"></script>').replace(/(?:src\/js\/|src\/styles\/)/g,'');
html=html.replace('豆点拼豆社区交互原型。发现图纸、在线跟拼、创作分享和上传售图。','豆点拼豆社区。发现免费图纸、在线跟拼、创作与分享。');
const files=['runtime.js'];fs.writeFileSync(path.join(out,'runtime.js'),'window.DOUDIAN_LIVE=true;\n');
for(const [names,ext]of [[js,'js'],[css,'css']])for(const name of names){const file=name+'.'+ext,bytes=fs.readFileSync(path.join(source,ext==='js'?'js':'styles',file));if(ext==='js')new Function(bytes.toString());fs.writeFileSync(path.join(out,file),bytes);files.push(file);}
fs.mkdirSync(path.join(out,'assets'),{recursive:true});
fs.cpSync(path.join(__dirname,'public/assets/photos'),path.join(out,'assets/photos'),{recursive:true});
fs.writeFileSync(path.join(out,'index.html'),html);files.push('index.html');
const manifest={version:process.env.RELEASE_VERSION||new Date().toISOString(),files:Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(out,f))).digest('hex')]))};
fs.writeFileSync(path.join(out,'release.json'),JSON.stringify(manifest,null,2));
console.log('前端已独立构建到 frontend/dist（不包含演示入口、测试、凭据或后端代码）');
