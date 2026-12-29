// 用随机隔离 PostgreSQL 数据库验证正式页面，不连接云端。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{randomBytes}=require('node:crypto'),{Pool}=require('pg');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {start}=require('../dist/main'),{Db}=require('../dist/db'),{Identity}=require('../dist/auth');
const out=path.resolve(__dirname,'../test-results/analytics');fs.mkdirSync(out,{recursive:true});
const base='http://localhost:3119',suffix=randomBytes(5).toString('hex'),name='doudian_test_ui_'+suffix,password='统计页面隔离测试安全长密码-'+suffix;
let app,browser,maintenance,created=false,page;const errors=[],checks=[];
const check=(label,ok)=>{assert.ok(ok,label);checks.push(label);console.log('PASS '+label)};
async function api(context,url,method='GET',data){const r=await context.request.fetch(base+'/api'+url,{method,headers:{'X-Doudian-Client':'web'},...(data===undefined?{}:{data})});assert.ok(r.ok(),url+' '+r.status()+' '+await r.text());return r.json();}
async function nav(p,route){await p.evaluate(route=>DD.nav(route),route);}
async function ready(p){await p.waitForFunction(()=>DD.live?.ready);}
(async()=>{try{
 const env=await require('../scripts/test-env.cjs').prepareTestDatabase(),url=new URL(env.DATABASE_URL),adminURL=new URL(url);adminURL.pathname='/postgres';maintenance=new Pool({connectionString:adminURL.toString(),max:1});await maintenance.query('CREATE DATABASE '+name);created=true;url.pathname='/'+name;
 Object.assign(process.env,env,{DATABASE_URL:url.toString(),PORT:'3119',HOST:'127.0.0.1',PUBLIC_ORIGIN:base,SERVE_FRONTEND:'true'});app=await start();const db=app.get(Db);
 await app.get(Identity).createAdmin('uiroot'+suffix,password);
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const root=await browser.newContext({viewport:{width:1440,height:980}}),a=await browser.newContext({viewport:{width:1440,height:980}}),b=await browser.newContext({viewport:{width:1440,height:980}}),guest=await browser.newContext();
 await api(root,'/auth/login','POST',{username:'uiroot'+suffix,password});
 const userA=await api(a,'/auth/register','POST',{username:'uia'+suffix,name:'消息测试甲',password});const userB=await api(b,'/auth/register','POST',{username:'uib'+suffix,name:'消息测试乙',password});
 const staff=await api(root,'/auth/register','POST',{username:'uistaff'+suffix,name:'统计只读测试',password});await api(root,'/auth/login','POST',{username:'uiroot'+suffix,password});
 page=await root.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/#/admin/analytics');await ready(page);await page.locator('#analytics-preset').waitFor();
 check('正式看板只显示服务器数据',await page.locator('#analytics-source').count()===0&&(await page.locator('body').innerText()).includes('服务器真实数据'));
 check('首日自动选择今天且不足周期禁用',await page.locator('#analytics-preset').inputValue()==='1'&&await page.locator('#analytics-preset option[value="7"]').evaluate(n=>n.disabled));
 await db.q('UPDATE analytics_config SET started_at=$1',[Date.now()-40*86400000]);await page.locator('[data-action=analytics-reload]').click();await page.locator('#analytics-preset').waitFor();
 await page.selectOption('#analytics-preset','7');await page.waitForFunction(()=>document.querySelectorAll('.analytics-active-chart').length===3&&document.querySelectorAll('.analytics-active-chart')[0].children.length===7);
 const day7=await page.locator('#analytics-start').inputValue();await page.selectOption('#analytics-preset','14');await page.waitForFunction(()=>document.querySelectorAll('.analytics-active-chart')[0]?.children.length===14);
 check('切换快捷周期自动同步并锁定日期',day7!==await page.locator('#analytics-start').inputValue()&&await page.locator('#analytics-start').isDisabled()&&await page.locator('#analytics-end').isDisabled());
 await page.selectOption('#analytics-range-mode','custom');await page.locator('#analytics-start:not([disabled])').waitFor();check('自定义只开放日期',await page.locator('#analytics-preset').isDisabled()&&!await page.locator('#analytics-end').isDisabled());
 await page.selectOption('#analytics-range-mode','from-start');await page.locator('#analytics-start:not([disabled])').waitFor();check('起始至今锁定快捷周期和结束日期',await page.locator('#analytics-preset').isDisabled()&&await page.locator('#analytics-end').isDisabled());
 const download=page.waitForEvent('download');await page.locator('[data-action=analytics-export]').click();check('管理权限可导出CSV',(await download).suggestedFilename().endsWith('.csv'));check('统计操作不触发未知操作误提示',!(await page.locator('#toast').innerText()).includes('此操作未找到'));
 for(const width of [375,844,1440]){await page.setViewportSize({width,height:width===844?480:980});await page.emulateMedia({reducedMotion:'reduce'});if(width===375)check('手机管理台身份名称保持正常行高',await page.locator('.admin-header-identity strong').evaluate(n=>n.getBoundingClientRect().height<50));check('看板无整页横向溢出 '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(out,'看板-'+width+'.png'),fullPage:true});}
 await page.setViewportSize({width:1440,height:980});
 const author=await a.newPage();author.on('pageerror',e=>errors.push(e.message));await author.goto(base);await ready(author);await nav(author,'/studio');await author.locator('[data-guide=skip]').waitFor();await author.locator('[data-guide=skip]').click();await author.reload();await ready(author);await author.waitForTimeout(350);check('跳过后刷新不重复引导',await author.locator('#studio-guide-layer').count()===0);
 check('引导已立即保存至账号',(await api(a,'/state')).studioGuideSeen[userA.id]===true);
 await author.locator('[data-action=studio-guide-open]').click();await author.locator('[data-guide=start]').click();await nav(author,'/patterns');await author.waitForTimeout(100);check('练习离开创作台立即关闭且不保存',await author.locator('#studio-guide-layer').count()===0&&(await api(a,'/state')).drafts.length===0);
 const gp=await guest.newPage();await gp.goto(base+'/#/studio');await ready(gp);await gp.locator('[data-guide=skip]').click();await gp.reload();await ready(gp);await gp.waitForTimeout(350);check('游客跳过后刷新不重复引导',await gp.locator('#studio-guide-layer').count()===0);
 const conversation=await api(a,'/conversations','POST',{peer:userB.id});await api(a,'/conversations/'+conversation.id+'/messages','POST',{text:'第一条真实测试消息'});await api(b,'/conversations/'+conversation.id,'PATCH',{accept:true});
 const peer=await b.newPage();peer.on('pageerror',e=>errors.push(e.message));await peer.goto(base+'/#/messages');await ready(peer);await peer.locator('#chat-text').waitFor();
 check('聊天页删除手动刷新按钮',await peer.locator('[data-action=live-refresh-messages]').count()===0&&!(await peer.locator('body').innerText()).includes('刷新消息'));
 await peer.locator('#chat-text').fill('输入中的内容需要保留');await peer.locator('#chat-text').focus();await api(a,'/conversations/'+conversation.id+'/messages','POST',{text:'自动出现的新消息'});await peer.locator('.bubble').filter({hasText:'自动出现的新消息'}).waitFor({timeout:9000});
 check('新私信自动显示并保留输入和焦点',await peer.locator('#chat-text').inputValue()==='输入中的内容需要保留'&&await peer.locator('#chat-text').evaluate(n=>document.activeElement===n));
 for(const width of [375,1440]){await peer.setViewportSize({width,height:980});check('消息页无整页横向溢出 '+width,await peer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await peer.screenshot({path:path.join(out,'消息-'+width+'.png'),fullPage:true});}
 await nav(author,'/studio');await author.locator('[data-action=studio-guide-open]').waitFor();await author.locator('#convert-file').setInputFiles(path.resolve(__dirname,'../../frontend/public/assets/photos/craft-3.jpg'));await author.locator('[data-action=ws-convert]').click();await author.waitForFunction(()=>DD.workspace.grid?.cells?.some(x=>x>=0));await author.evaluate(()=>DD.analytics.flush());
 check('正式转图上报成功事件',Number((await db.one("SELECT count(*) n FROM analytics_events WHERE actor=$1 AND event='studio_convert_success'",[userA.id])).n)>=1);

 // 授权后用真实账号重新登录验证只读页面，无需模拟前端权限。
 await api(root,'/admin/users/'+staff.id+'/permissions','PUT',{revision:1,reason:'浏览器验证统计只读权限',access:{enter:true,deleteUsers:false,modules:{analytics:'read'}}});
 const readonly=await browser.newContext();await api(readonly,'/auth/login','POST',{username:'uistaff'+suffix,password});const rp=await readonly.newPage();await rp.goto(base+'/#/admin/analytics');await ready(rp);await rp.locator('#analytics-preset').waitFor();check('只读统计账号可查看但无导出或清除',await rp.locator('[data-action=analytics-export]').count()===0&&await rp.locator('[data-action=analytics-clear]').count()===0);
 check('正式页面无未捕获异常',errors.length===0);
 fs.writeFileSync(path.join(out,'验证结果.json'),JSON.stringify({checks,errors},null,2));
 }finally{if(browser)await browser.close();if(app)await app.close();if(maintenance){if(created)await maintenance.query('DROP DATABASE '+name+' WITH (FORCE)');await maintenance.end();}}
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,'验证结果.json'),JSON.stringify({checks,errors,error:String(e)},null,2));process.exitCode=1;});
