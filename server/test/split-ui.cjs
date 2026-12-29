// 无数据库界面契约测试：用明确的模拟接口检查真实模式的事件和渲染。
// 不将这些结果当作 PostgreSQL 集成或 Docker 运行验收。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http'),{spawn}=require('node:child_process'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const root=path.resolve(__dirname,'../..'),checks=[],requests=[],errors=[];let state,preview,browser,api;
const ck=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name)};
const box={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'frontend/src/js/assets.js'),'utf8'),box);state=JSON.parse(JSON.stringify(box.window.BeanAssets.seed()));
const me=state.users.me;delete state.users.me;state.users.root={...me,id:'root',status:'active',superAdmin:true,username:'root_test',created:1,updated:1};
state.users.reader={id:'reader',name:'只读客服',username:'reader_test',initial:'读',status:'active',created:2,updated:1};state.current='root';
state.adminPreview={grants:{reader:{enter:true,modules:{support:'read'},revision:1}},logs:[],categoryStates:{},sessionEvents:{}};state.studioGuideSeen={};
state.tickets=[{id:'ticket_test',uid:'root',kind:'平台使用',title:'测试真实界面工单',status:'open',updated:1,messages:[{role:'user',text:'工单测试内容',time:1,files:[]}]}];
state.config={...state.config,live:true,paid:false};state.likeCounts={};
const nav=async(p,r)=>{await p.evaluate(r=>DD.nav(r),r);await p.waitForTimeout(260)};
const action=async(p,a,id)=>p.locator('[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();
(async()=>{try{
 api=http.createServer(async(req,res)=>{let raw='';for await(const b of req)raw+=b;const body=raw?JSON.parse(raw):{};requests.push({url:req.url,method:req.method,body});
  if(req.url==='/api/state'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(state));return;}
  if(req.url==='/api/admin/users/reader/permissions'){state.adminPreview.grants.reader={...body.access,revision:2};}
  if(req.url==='/api/me/preferences'&&body.studioGuideSeen)state.studioGuideSeen.root=true;
  if(req.url==='/api/tickets/ticket_test/replies'){state.tickets[0].messages.push({role:'admin',text:body.text,files:[],time:2});state.tickets[0].status=body.status;}
  res.setHeader('Content-Type','application/json');res.end('{"ok":true}');
 });await new Promise(r=>api.listen(3115,'127.0.0.1',r));
 preview=spawn(process.execPath,['frontend/preview.cjs'],{cwd:root,env:{...process.env,WEB_PORT:'3114',API_UPSTREAM:'http://127.0.0.1:3115'},windowsHide:true,stdio:'ignore'});
 for(let i=0;i<30;i++){try{if((await fetch('http://localhost:3114')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});const p=await browser.newPage({viewport:{width:1440,height:1000}});p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://localhost:3114');await p.waitForFunction(()=>DD.live?.ready);
 ck('独立前端加载真实模式并经过API代理',await p.evaluate(()=>window.DOUDIAN_LIVE&&DD.uid()==='root'));
 await nav(p,'/admin/users');ck('真实超级管理员有逐账号权限设置',await p.locator('[data-action="admin-permissions"][data-id=reader]').count()===1);
 ck('真实模式不展示演示重置和快捷切换身份',await p.locator('[data-action="admin-reset"],[data-action="admin-switch"]').count()===0);
 await action(p,'admin-permissions','reader');await p.locator('[name=reason]').fill('调整真实客服权限测试');await p.locator('[data-module=content]').check();await p.locator('[data-level=content]').selectOption('manage');await p.locator('#admin-permissions-form button[type=submit]').click();await p.waitForFunction(()=>DD.state.adminPreview.grants.reader.revision===2);
 ck('保存权限发送真实接口且包含并发版本',requests.some(r=>r.url==='/api/admin/users/reader/permissions'&&r.body.revision===1&&r.body.access.modules.content==='manage'));
 ck('真实授权不写入原型演示缓存',await p.evaluate(()=>!localStorage.getItem('doudian-prototype-v1')));
 await nav(p,'/admin/support');await action(p,'admin-ticket-detail','ticket_test');await p.locator('#admin-ticket-form [name=text]').fill('真实客服回复接口测试');await p.locator('#admin-ticket-form [name=status]').selectOption('resolved');await p.locator('#admin-ticket-form button[type=submit]').click();await p.waitForFunction(()=>DD.state.tickets[0].status==='resolved');ck('客服回复通过后端接口保存并刷新',requests.some(r=>r.url==='/api/tickets/ticket_test/replies'&&r.body.updated===1));
 await nav(p,'/studio');await p.waitForSelector('#studio-guide-layer .studio-guide-card');ck('真实网站首次进入也有引导',await p.locator('#studio-guide-layer .studio-guide-card').isVisible());
 await p.locator('[data-guide=start]').click();const before=requests.length;
 await action(p,'ws-publish');await p.waitForTimeout(80);ck('教程中的发布被阻止且不发送草稿请求',!requests.slice(before).some(r=>r.url.startsWith('/api/drafts')));
 await p.locator('[data-guide=skip]').first().click();await p.waitForTimeout(850);ck('退出真实教程恢复空白画布',await p.evaluate(()=>DD.workspace.grid.cells.every(c=>c===-1)));
 ck('已看教程随个人偏好同步',requests.some(r=>r.url==='/api/me/preferences'&&r.body.studioGuideSeen===true));
 state.current='reader';state.users.reader.adminAccess=state.adminPreview.grants.reader;state.adminPreview.grants.reader.modules={support:'read'};await p.evaluate(()=>DD.live.refresh());await nav(p,'/admin/support');await action(p,'admin-ticket-detail','ticket_test');ck('仅查看客服不显示回复表单',await p.locator('#admin-ticket-form').count()===0);await p.locator('#dialog [data-action=close]').first().click();await nav(p,'/admin/users');ck('无账号模块授权时显示拒绝页',await p.locator('h1').textContent()==='暂无此模块权限');
 ck('真实界面无浏览器异常',errors.length===0);
 fs.mkdirSync(path.join(root,'server/test-results'),{recursive:true});fs.writeFileSync(path.join(root,'server/test-results/split-ui.json'),JSON.stringify({passed:checks.length,checks,errors,note:'模拟接口的真实模式界面契约测试，不代表真实数据库验收'},null,2));
 }finally{await browser?.close();preview?.kill();if(api)await new Promise(r=>api.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});
