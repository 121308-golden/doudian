// 从隔离测试库已有补充样本继续管理与回复检查，避免重复已通过的前七步。
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{Pool}=require('pg');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const password='补充验证使用的长密码-20261207',base='http://localhost:3103',checks=[],errors=[];let child,browser;
const check=(n,v)=>{assert.ok(v,n);checks.push(n);console.log('通过：'+n);};
async function api(c,p,method='GET',data){const r=await c.request.fetch(base+'/api'+p,{method,headers:{'X-Doudian-Client':'web'},...(data?{data}:{})});assert.ok(r.ok(),p+' '+r.status()+' '+await r.text());return r.json();}
async function main(){try{
 const env=await require('../scripts/test-env.cjs').prepareTestDatabase();const db=new Pool({connectionString:env.DATABASE_URL});
 const pattern=(await db.query("SELECT c.*,u.username FROM contents c JOIN users u ON u.id=c.owner WHERE c.title='限制访问验证图纸' ORDER BY c.updated DESC LIMIT 1")).rows[0];assert.ok(pattern,'请先运行补充网页检查建立样本');
 const reader=(await db.query('SELECT u.username FROM library l JOIN users u ON u.id=l.owner WHERE l.pattern_id=$1 LIMIT 1',[pattern.id])).rows[0];
 const admin=(await db.query("SELECT username FROM users WHERE role='admin' AND username LIKE 'adextra%' ORDER BY created DESC LIMIT 1")).rows[0];
 const image=(await db.query("SELECT data FROM contents WHERE owner=$1 AND title='图片型免费图纸测试' ORDER BY created DESC LIMIT 1",[pattern.owner])).rows[0];await db.end();
 child=spawn(process.execPath,['dist/main.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,...env,PORT:'3103',PUBLIC_ORIGIN:base},windowsHide:true,stdio:'ignore'});
 for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});const a=await browser.newContext(),b=await browser.newContext(),ad=await browser.newContext();
 for(const[c,username]of[[a,pattern.username],[b,reader.username],[ad,admin.username]])await api(c,'/auth/login','POST',{username,password});
 const op=await ad.newPage();op.on('pageerror',e=>errors.push(e.message));await op.goto(base+'/#/ops');await op.waitForFunction(()=>DD.live?.ready);await op.locator('[data-action=ops-tab][data-id=content]').click();
 const moderate=async(status,reason)=>{await op.selectOption('#live-moderate-form [name=id]',pattern.id);await op.selectOption('#live-moderate-form [name=status]',status);await op.locator('#live-moderate-form [name=reason]').fill(reason);const sent=op.waitForResponse(r=>r.url().endsWith('/admin/content/'+pattern.id+'/status'));await op.locator('#live-moderate-form button[type=submit]').click();const response=await sent;assert.ok(response.ok(),await response.text());await op.waitForFunction(({id,status})=>DD.pattern(id).status===status,{id:pattern.id,status});};
 await moderate('restricted','限制访问的补充验证');let s=await api(b,'/state');check('管理员网页限制后不向领取者重发格子数据',s.patterns.find(c=>c.id===pattern.id).grid===null&&s.projects.find(j=>j.pid===pattern.id).grid===null);
 await moderate('published','核查后恢复已审核内容');s=await api(b,'/state');check('恢复审核内容后已有项目重新可读',s.projects.find(j=>j.pid===pattern.id).grid.cells.length>0);
 const post=await api(a,'/content/post','POST',{title:'回复验证分享',body:'测试评论的父子回复关系',category:'可爱动物',photos:[image.data.files[0]]});await api(ad,'/admin/content/'+post.id+'/review','POST',{decision:'approve',reason:'回复测试审核',updated:post.updated});await api(b,'/content/'+post.id+'/comments','POST',{text:'测试第一条评论'});
 const p=await a.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/#/post/'+post.id);await p.waitForFunction(()=>DD.live?.ready);await p.locator('[data-action=live-reply-comment]').first().click();await p.locator('#reason-form [name=reason]').fill('通过网页回复这条评论');await p.locator('#reason-form button[type=submit]').click();await p.waitForFunction(()=>DD.state.comments.some(c=>c.text==='通过网页回复这条评论'));
 check('网页评论回复保存了父评论关系',(await api(a,'/state')).comments.some(c=>c.text==='通过网页回复这条评论'&&c.parent));check('补充管理与回复没有未捕获网页异常',errors.length===0);
 fs.writeFileSync(path.resolve(__dirname,'../test-results/extra-management-report.json'),JSON.stringify({date:new Date().toISOString(),checks,errors},null,2));
 }finally{if(browser)await browser.close();child?.kill();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
