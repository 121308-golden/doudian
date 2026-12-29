// 免费版本回归。旧商业化模拟测试不作为当前版本通过标准。
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');const{pathToFileURL}=require('node:url');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const base=require('./paths.cjs').prototype,out=path.join(require('./paths.cjs').output,'revision-free-platform');fs.mkdirSync(out,{recursive:true});let browser,p;const results=[],errors=[];
const check=(name,value)=>{assert.ok(value,name);results.push(name);console.log('通过：'+name);};
const nav=async route=>{await p.evaluate(r=>DD.nav(r),route);await p.waitForTimeout(40);};
async function main(){try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});p=await browser.newPage({viewport:{width:1440,height:1000}});p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.join(base,'index.html')).href);
 check('独立文件仍保留社区实物照片',await p.locator('.share-card').count()===6);
 await nav('/patterns');await p.selectOption('#filter-price','paid');check('付费筛选提示开发中',(await p.locator('#toast').innerText()).includes('该功能正在开发'));
 await nav('/pattern/p3');const before=await p.evaluate(()=>JSON.stringify({orders:DD.state.orders,grants:DD.state.grants,settlements:DD.state.settlements}));
 await p.locator('[data-action=start]').first().click();check('购买入口不再弹出模拟支付',!await p.locator('#checkout-form').count());
 check('付费点击没有新增交易或解锁',await p.evaluate(x=>JSON.stringify({orders:DD.state.orders,grants:DD.state.grants,settlements:DD.state.settlements})===x,before));
 for(const route of ['/me/orders','/me/sales','/checkout','/payment']){await nav(route);check(route+'直达显示开发中',(await p.locator('h1').innerText())==='该功能正在开发');}
 for(const action of ['publish-paid','creator-apply','resume-pay','refund','settlement','ops-deliver','ops-refund','settle-approve']){await p.evaluate(a=>{const n=document.createElement('button');n.dataset.action=a;document.body.append(n);n.click();n.remove();},action);check(action+'旧动作被阻断',(await p.locator('#toast').innerText()).includes('该功能正在开发'));}
 await p.evaluate(()=>{DD.doPayment(DD.pattern('p3'),'success');DD.grantOrder({id:'unsafe',uid:DD.uid(),pid:'p3'});});check('直接调用旧方法不写入交易',await p.evaluate(()=>DD.state.orders.length===0&&DD.state.settlements.length===0));
 await nav('/security');await p.locator('[data-action=sec-contact]').first().click();check('验证码入口不生成本地假码',!await p.locator('.demo-code').count()&&(await p.locator('#toast').innerText()).includes('该功能正在开发'));
 await nav('/discover');await p.locator('[data-action=v2-like]').first().click();check('点赞按下状态仍正常',await p.locator('[data-action=v2-like]').first().getAttribute('aria-pressed')==='true');
 await nav('/pattern/p2');await p.locator('[data-action=start]').first().click();await p.waitForSelector('#bead-canvas');check('免费图纸仍能进入跟拼',await p.locator('#bead-canvas').count()===1);
 await p.locator('[data-action=ws-color]').first().click();await p.locator('[data-action=ws-color-done]').click();check('免费跟拼仍能记录完成进度',await p.evaluate(()=>DD.workspace.done.size>0));
 check('免费版本没有未捕获异常',errors.length===0);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({date:new Date().toISOString(),passed:results.length,results,errors},null,2));
 }finally{if(browser)await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
