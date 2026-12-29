const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {Pool}=require('pg');const {hashPassword}=require('../dist/auth.js');
let env;
const base='http://localhost:3102',out=path.resolve(__dirname,'../test-results');fs.mkdirSync(out,{recursive:true});
let child,log='',browser;
const checks=[],errors=[];const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);console.log('通过：'+name);};
const password='浏览器端到端测试安全密码-2026';const suffix=Date.now().toString(36);
async function request(context,url,method='GET',data){const r=await context.request.fetch(base+'/api'+url,{method,headers:{'X-Doudian-Client':'web'},...(data?{data}:{})});assert.ok(r.ok(),url+' '+r.status()+' '+await r.text());return r.json();}
async function ready(page){await page.waitForFunction(()=>window.DD?.live?.ready);}
async function nav(p,route){await p.evaluate(r=>DD.nav(r),route);await p.waitForTimeout(100);}
async function act(p,a,id){const scope=await p.locator('#dialog[open]').count()?'#dialog ':'';await p.locator(scope+'[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();}
async function main(){try{
 env=await require('../scripts/test-env.cjs').prepareTestDatabase();
 child=spawn(process.execPath,['dist/main.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,...env,PORT:'3102',PUBLIC_ORIGIN:base},windowsHide:true,stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);
 for(let i=0;i<80;i++){try{const r=await fetch(base+'/api/health');if(r.ok)break;}catch{}await new Promise(r=>setTimeout(r,150));if(i===79)throw Error(log);}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const a=await browser.newContext({viewport:{width:1440,height:1000}}),b=await browser.newContext({viewport:{width:1440,height:1000}}),admin=await browser.newContext();
 const p=await a.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);
 check('真实网站初始为游客且没有原型演示账号',await p.evaluate(()=>DD.uid()==='guest'&&!DD.state.users.me&&!DD.state.users.aya));
 await act(p,'account');await act(p,'live-show-register');await p.locator('[name=username]').fill('browser'+suffix);await p.locator('[name=name]').fill('浏览器测试作者');await p.locator('[name=password]').fill(password);await p.locator('[name=confirmPassword]').fill(password);await p.locator('#live-register-form button[type=submit]').click();await p.waitForFunction(()=>DD.logged());
 await request(a,'/me/preferences','PATCH',{studioGuideSeen:true});await p.evaluate(()=>DD.live.refresh());const uid=await p.evaluate(()=>DD.uid());check('从网页完成真实注册登录',uid.startsWith('u_'));
 await nav(p,'/studio');await p.locator('#convert-file').setInputFiles(path.resolve(__dirname,'../../frontend/public/assets/photos/craft-3.jpg'));await p.locator('#grid-w').fill('200');await p.locator('#grid-h').fill('200');await act(p,'ws-convert');
 await p.waitForFunction(()=>DD.workspace.grid.w===200&&DD.workspace.grid.h===200);check('网页保留实物照片转200乘200逐格图纸',await p.evaluate(()=>DD.workspace.grid.cells.length===40000));
 const color=await p.evaluate(()=>Object.keys(DD.stats(DD.workspace.grid).counts)[0]);await act(p,'ws-color',color);check('转图后按色高亮仍可使用',await p.evaluate(c=>DD.workspace.highlight===+c,color));
 await act(p,'ws-save');await p.locator('#draft-form input[name=title]').fill('浏览器私人图纸');await p.locator('#draft-form button[type=submit]').click();await p.waitForFunction(()=>DD.state.drafts.some(d=>d.title==='浏览器私人图纸'));
 const did=await p.evaluate(()=>DD.workspace.draftId);check('私人草稿已真实保存至账号',did.startsWith('d_'));
 await act(p,'ws-start-private');await p.waitForFunction(()=>DD.route().startsWith('/build/'));const jid=await p.evaluate(()=>DD.workspace.job);
 await p.evaluate(()=>{const w=DD.workspace;const i=w.grid.cells.findIndex(v=>v>=0);w.done.add(i);w.saveProject();});await p.waitForTimeout(900);await p.evaluate(()=>DD.live.flush());
 const saved=await request(a,'/state');check('私人跟拼自动保存至PostgreSQL',saved.projects.find(j=>j.id===jid).done.length===1);
 const other=await browser.newContext();await request(other,'/auth/login','POST',{username:'browser'+suffix,password});const q=await other.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(base+'/#/build/'+jid);await ready(q);check('另一浏览器登录恢复私人图纸和进度',await q.evaluate(()=>DD.workspace.grid.w===200&&DD.workspace.done.size===1));
 // 把副本缩小用于后续发布，避免测试反复传送大图。
 await nav(p,'/studio/'+did);await p.evaluate(()=>{DD.workspace.grid=BeanAssets.makeGrid('heart');DD.workspace.title='浏览器发布图纸';});await act(p,'ws-publish');await p.waitForFunction(()=>DD.route()==='/publish');
 await p.locator('#publish-form button[type=submit]').click();await p.locator('#publish-form [name=title]').fill('浏览器免费图纸');await p.locator('#publish-form [name=description]').fill('本人绘制的免费测试图纸');await p.locator('#publish-form [name=sourceDetail]').fill('本人独立完成的测试图案');await p.locator('#publish-form button[type=submit]').click();await p.locator('#publish-form [name=agreement]').check();await p.locator('#publish-form button[type=submit]').click();await p.waitForFunction(()=>DD.route()==='/me/creations');
 const pattern=(await request(a,'/state')).patterns.find(p=>p.title==='浏览器免费图纸');check('网页免费图纸提交后处于待审状态',pattern?.status==='pending');
 const db=new Pool({connectionString:env.DATABASE_URL});const adminId='browser_admin_'+suffix;await db.query("INSERT INTO users(id,username,password_hash,name,initial,role,created,updated) VALUES($1,$2,$3,'浏览器管理员','管','admin',$4,$4)",[adminId,'admin'+suffix,await hashPassword(password),Date.now()]);await db.query("UPDATE users SET admin_access=$2 WHERE id=$1",['browser_admin_'+suffix,{"enter":true,"modules":{"users":"manage","content":"manage","reports":"manage","support":"manage","categories":"manage","audit":"read"}}]);await db.end();
 await request(admin,'/auth/login','POST',{username:'admin'+suffix,password});const op=await admin.newPage();await op.goto(base+'/#/ops');await ready(op);await act(op,'review',pattern.id);await op.locator('#reason-form [name=reason]').fill('浏览器审核测试通过');await op.locator('#reason-form button[type=submit]').click();await op.waitForFunction(id=>DD.pattern(id)?.status==='published',pattern.id);check('独立管理员通过网页审核图纸',true);
 await request(b,'/auth/register','POST',{username:'reader'+suffix,name:'浏览器测试读者',password});const r=await b.newPage();r.on('pageerror',e=>errors.push(e.message));await r.goto(base+'/#/pattern/'+pattern.id);await ready(r);await act(r,'start',pattern.id);await r.waitForFunction(()=>DD.route().startsWith('/build/'));check('另一用户从免费图纸进入真实跟拼',await r.evaluate(()=>DD.state.grants.length===1&&DD.state.projects.length===1));
 await nav(p,'/share');await p.evaluate(()=>{if(!DD.shareForm)DD.share();});await p.locator('#share-photos').setInputFiles(path.resolve(__dirname,'../../frontend/public/assets/photos/craft-3.jpg'));await p.waitForFunction(()=>DD.shareForm?.photos.length===1);await p.locator('#share-form [name=title]').fill('浏览器实拍分享');await p.locator('#share-form [name=body]').fill('记录真实上传照片的分享流程');await p.locator('#share-form [name=rights]').check();await p.locator('#share-form button[type=submit]').click();await p.waitForFunction(()=>DD.route()==='/me/creations');const post=(await request(a,'/state')).posts.find(x=>x.title==='浏览器实拍分享');check('成品照片上传并提交待审',post?.photos.length===1&&post.status==='pending');
 await request(admin,'/admin/content/'+post.id+'/review','POST',{decision:'approve',reason:'照片内容审核通过',updated:post.updated});await r.reload();await ready(r);await nav(r,'/discover');await act(r,'v2-like',post.id);await r.waitForFunction(id=>DD.has('likes',id),post.id);check('点赞红心和服务端状态一致',await r.locator('[data-action="v2-like"][data-id="'+post.id+'"]').getAttribute('aria-pressed')==='true');await nav(r,'/creator/'+uid);await act(r,'follow',uid);await r.waitForFunction(id=>DD.has('follows',id),uid);check('关注关系真实保存',await r.evaluate(id=>DD.has('follows',id),uid));
 await nav(r,'/me/orders');check('付费直达路由显示开发中',await r.locator('h1').textContent()==='该功能正在开发');
 await r.evaluate(()=>{const b=document.createElement('button');b.dataset.action='resume-pay';b.dataset.id='old-order';document.body.append(b);b.click();b.remove();});check('旧付费操作不再模拟写入订单',await r.evaluate(()=>DD.state.orders.length===0));
 await nav(r,'/security');await act(r,'sec-contact');check('邮箱绑定不生成假验证码',await r.locator('#toast').textContent().then(s=>s.includes('该功能正在开发'))&&!await r.locator('.demo-code').count());
 await nav(r,'/support');await act(r,'svc-new-ticket');await r.locator('#svc-new-form [name=title]').fill('网页客服问题');await r.locator('#svc-new-form [name=text]').fill('测试实际提交工单是否持久保存');await r.locator('#svc-new-form button[type=submit]').click();await r.waitForFunction(()=>DD.state.tickets.length===1);check('网页客服工单已持久保存',true);
 // 制造真实并发冲突，界面必须保留本机副本。
 await nav(q,'/build/'+jid);const remote=(await request(a,'/state')).projects.find(j=>j.id===jid);await request(a,'/projects/'+jid,'PUT',{done:[],notes:'其他窗口更新',revision:remote.revision});await q.evaluate(()=>{DD.workspace.done.clear();DD.workspace.saveProject();});await q.waitForTimeout(900);await q.evaluate(()=>DD.live.flush());await nav(q,'/me/projects');check('冲突时显示可导出和恢复的本机副本',await q.locator('[data-action=live-export-recovery]').count()>0);
 await p.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
 await r.setViewportSize({width:375,height:812});await nav(r,'/discover');await r.screenshot({path:path.join(out,'mobile.png'),fullPage:true});check('375像素手机页面无整页横向溢出',await r.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await r.emulateMedia({reducedMotion:'reduce'});await r.setViewportSize({width:812,height:375});await nav(r,'/support');check('横屏与减少动态效果下仍可访问客服',await r.locator('[data-action=svc-new-ticket]').isVisible());
 check('端到端流程没有未捕获的网页异常',errors.length===0);
 fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify({date:new Date().toISOString(),checks,errors},null,2));
 console.log('网页端到端通过：'+checks.length+'项。');
 }finally{if(browser)await browser.close();child?.kill();if(log.includes('启动失败'))console.error(log);}}
main().catch(err=>{console.error(err);console.error(log);process.exitCode=1;});
