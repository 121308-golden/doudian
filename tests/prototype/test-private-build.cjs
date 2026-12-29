const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const base=require('./paths.cjs').prototype,out=path.join(require('./paths.cjs').output,'revision-private-build');
fs.mkdirSync(out,{recursive:true});
let browser,p;const errors=[],checks=[];
const check=(name,ok,detail='')=>{assert.ok(ok,name+' '+detail);checks.push({name,result:'通过',detail});console.log('通过：'+name);};
const act=async(a,id)=>{const scope=await p.locator('#dialog[open]').count()?'#dialog ':'';await p.locator(scope+'[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();};
const nav=async r=>{await p.evaluate(r=>DD.nav(r),r);await p.waitForFunction(r=>DD.route()===r,r);await p.waitForTimeout(60);};
const canvasClick=async i=>{const pt=await p.evaluate(i=>{const w=DD.workspace,r=w.canvas.getBoundingClientRect();return{x:r.left+(w.canvasPadding+(i%w.grid.w+.5)*18)*w.zoom,y:r.top+(w.canvasPadding+(Math.floor(i/w.grid.w)+.5)*18)*w.zoom};},i);await p.mouse.click(pt.x,pt.y);};
async function run(){
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 p=await browser.newPage({viewport:{width:1500,height:1050},acceptDownloads:true});p.setDefaultTimeout(7000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto(pathToFileURL(path.join(base,'index.html')).href);await nav('/studio');
 check('创作台显式提供开始跟拼',await p.locator('[data-action=ws-start-private]').isVisible());
 await p.locator('#convert-file').setInputFiles(path.join(require('./paths.cjs').assets,'photos/craft-3.jpg'));
 await p.locator('#grid-w').fill('200');await p.locator('#grid-h').fill('200');await act('ws-convert');
 check('真实照片生成200乘200图纸',await p.evaluate(()=>DD.workspace.grid.w===200&&DD.workspace.grid.h===200&&DD.workspace.grid.cells.length===40000));
 check('转图后默认进入按色查看',await p.evaluate(()=>DD.workspace.inspect)&&await p.locator('[data-action=ws-inspect]').getAttribute('aria-pressed')==='true');
 const grid=await p.evaluate(()=>structuredClone(DD.workspace.grid));
 const colors=await p.evaluate(()=>Object.keys(DD.stats(DD.workspace.grid).counts).map(Number));
 await act('ws-color',String(colors[0]));
 check('点击色号选中高亮颜色',await p.evaluate(n=>DD.workspace.highlight===n,colors[0]));
 const delta=await p.evaluate(()=>{const w=DD.workspace,g=w.grid,q=w.canvas.getContext('2d'),scale=w.canvas.width/(g.w*18+w.canvasPadding*2);const darkest=[...new Set(g.cells)].filter(v=>v>=0&&v!==w.highlight).sort((a,b)=>[1,3,5].reduce((sum,n)=>sum+parseInt(g.palette[a].slice(n,n+2),16)-parseInt(g.palette[b].slice(n,n+2),16),0))[0];const idx=g.cells.indexOf(darkest);const pos=i=>({x:Math.floor((w.canvasPadding+(i%g.w+.5)*18)*scale),y:Math.floor((w.canvasPadding+(Math.floor(i/g.w)+.5)*18)*scale)});let a=pos(idx),rgb1=[...q.getImageData(a.x,a.y,1,1).data];w.highlight=-1;w.draw();let rgb2=[...q.getImageData(a.x,a.y,1,1).data];return rgb1.slice(0,3).reduce((s,c,i)=>s+Math.abs(c-rgb2[i]),0);});
 check('其他颜色实际变淡而非仅改变按钮',delta>10,'像素差='+delta);
 await act('ws-color',String(colors[0]));await act('ws-color',String(colors[0]));
 check('重复点击同色取消高亮',await p.evaluate(()=>DD.workspace.highlight===-1));
 await act('ws-color',String(colors[1]));await act('ws-all');check('显示全部恢复所有颜色',await p.evaluate(()=>DD.workspace.highlight===-1));
 await p.locator('#ws-opacity').fill('40');check('其他色不透明度滑块有效',await p.evaluate(()=>DD.workspace.opacity===40));
 await p.evaluate(()=>{DD.workspace.zoom=.2;DD.workspace.draw();document.activeElement?.blur();window.scrollTo(0,0);});
 const history=await p.evaluate(()=>DD.workspace.undo.length);await canvasClick(0);
 check('查看时点击画布不改图也不增加撤销记录',await p.evaluate(({g,h})=>JSON.stringify(DD.workspace.grid.cells)===JSON.stringify(g.cells)&&DD.workspace.undo.length===h,{g:grid,h:history}));
 await p.locator('#bead-canvas').focus();await p.locator('#bead-canvas').press('Space');
 check('查看时空格也不会画坏图纸',await p.evaluate(g=>JSON.stringify(DD.workspace.grid.cells)===JSON.stringify(g.cells),grid));
 await act('ws-edit');check('切换绘图编辑退出查看',await p.evaluate(()=>!DD.workspace.inspect));
 await act('ws-color',String((grid.cells[0]+1)%grid.palette.length));await p.evaluate(()=>DD.workspace.cursor=0);
 await p.locator('#bead-canvas').focus();await p.locator('#bead-canvas').press('Space');check('编辑模式仍能修改格子',await p.evaluate(g=>DD.workspace.grid.cells[0]!==g.cells[0],grid));
 await act('ws-undo');check('编辑可撤销',await p.evaluate(g=>JSON.stringify(DD.workspace.grid.cells)===JSON.stringify(g.cells),grid));
 await act('ws-inspect');await act('ws-tool','paint');check('选择绘图工具自动回到编辑',await p.evaluate(()=>!DD.workspace.inspect));
 const publicBefore=await p.evaluate(()=>({patterns:DD.state.patterns.length,posts:DD.state.posts.length,orders:DD.state.orders.length,grants:DD.state.grants.length}));
 await act('ws-start-private');await p.waitForFunction(()=>DD.workspace.mode==='build');
 const job=await p.evaluate(()=>structuredClone(DD.project(DD.workspace.job)));
 check('无需发布或购买即可创建私人跟拼项目',job.source==='private'&&job.pid===''&&job.sourceDraftId&&job.grid.cells.length===40000);
 check('创建跟拼不会产生公开内容订单或权益',await p.evaluate(b=>DD.state.patterns.length===b.patterns&&DD.state.posts.length===b.posts&&DD.state.orders.length===b.orders&&DD.state.grants.length===b.grants,publicBefore));
 await act('ws-color',String(colors[0]));check('私人项目点色只高亮不完成',await p.evaluate(n=>DD.workspace.highlight===n&&DD.workspace.done.size===0,colors[0]));
 await act('ws-color-done');check('私人项目可按色记录进度',await p.evaluate(()=>DD.workspace.done.size>0));
 await act('ws-undo');check('私人跟拼进度可撤销',await p.evaluate(()=>DD.workspace.done.size===0));
 await p.evaluate(()=>{DD.workspace.push();DD.workspace.apply(0);});
 check('按格进度与私人原稿互相独立',await p.evaluate(()=>{const w=DD.workspace,j=DD.project(w.job),d=DD.state.drafts.find(d=>d.id===j.sourceDraftId);return w.done.has(0)&&JSON.stringify(d.grid.cells)===JSON.stringify(j.grid.cells)&&!d.done;}));
 await p.reload();await p.waitForSelector('#bead-canvas');check('刷新后恢复私人跟拼进度',await p.evaluate(()=>DD.workspace.done.has(0)&&DD.project(DD.workspace.job).source==='private'));
 await act('ws-source');await p.waitForFunction(()=>DD.workspace.mode==='edit');check('私人跟拼提供返回原稿编辑入口',await p.evaluate(id=>DD.workspace.draftId===id,job.sourceDraftId));
 await act('ws-start-private');await p.waitForFunction(()=>DD.workspace.mode==='build');check('相同版本继续原项目不丢进度',await p.evaluate(id=>DD.workspace.job===id&&DD.workspace.done.has(0),job.id));
 await act('ws-source');await p.waitForFunction(()=>DD.workspace.mode==='edit');
 await p.evaluate(()=>{DD.workspace.inspect=false;DD.workspace.color=(DD.workspace.grid.cells[0]+1)%DD.workspace.grid.palette.length;DD.workspace.push();DD.workspace.apply(0);});
 await act('ws-start-private');await p.waitForFunction(()=>DD.workspace.mode==='build');
 check('修改原稿后新建跟拼快照不覆盖旧项目',await p.evaluate(old=>DD.workspace.job!==old.id&&DD.project(old.id).done.includes(0)&&DD.project(old.id).grid.cells[0]===old.grid.cells[0]&&DD.workspace.done.size===0,job));
 await nav('/me/creations');check('私人草稿列表也可开始跟拼',await p.locator('[data-action=start-draft-build]').count()>0);await act('start-draft-build',job.sourceDraftId);await p.waitForFunction(()=>DD.workspace.mode==='build');
 await nav('/me/projects');check('制作项目显示私人图纸及真实缩略图',(await p.locator('.project-list').innerText()).includes('私人图纸')&&await p.locator('.project-art img').count()>=2);
 await p.reload();await p.waitForSelector('.project-card');check('制作项目列表刷新无脚本错误',errors.length===0,errors.join('\n'));
 // Source metadata survives the new private workflow without going through market publication.
 const privateJobId=await p.evaluate(()=>DD.state.projects.find(j=>j.source==='private').id);await nav('/build/'+privateJobId);
 await p.evaluate(()=>{DD.workspace.zoom=.2;DD.workspace.draw();document.activeElement?.blur();window.scrollTo(0,0);});await p.screenshot({path:path.join(out,'02-私人跟拼台.png'),fullPage:true});
 await nav('/studio');
 const options=await p.locator('#material-catalog').innerText();check('品牌选择明确区分291、278与290收录数',options.includes('291色号')&&options.includes('278色号')&&options.includes('290色号'));
 await p.selectOption('#material-catalog','coco-basic-ref');check('COCO子集不再伪称官方基础色全集',(await p.locator('#material-catalog-note').innerText()).includes('官方完整基础色数尚未确认'));
 await p.selectOption('#material-catalog','mixiaowo-basic-ref');check('咪小窝未识别色号明确披露',(await p.locator('#material-catalog-note').innerText()).includes('4个色号未识别'));
 await p.selectOption('#material-catalog','artkal-c-197');
 check('优肯C使用174种常规色和23种特殊色',await p.evaluate(()=>DD.materials.catalog().basic.length===174&&DD.materials.catalog().special.length===23&&DD.materials.available().length===174));
 check('官方系列绑定已核对规格',await p.locator('#material-spec').evaluate(el=>[...el.options].find(o=>o.value==='5毫米')?.disabled));
 await p.screenshot({path:path.join(out,'03-品牌系列与收录范围.png'),fullPage:true});
 await p.selectOption('#material-catalog','artkal-m-221');check('优肯M使用220种常规色和1种透明色',await p.evaluate(()=>DD.materials.catalog().basic.length===220&&DD.materials.catalog().special[0].material==='transparent'));
 await p.locator('#convert-file').setInputFiles(path.join(require('./paths.cjs').assets,'photos/craft-3.jpg'));await p.locator('#grid-w').fill('40');await p.locator('#grid-h').fill('40');await act('ws-convert');
 check('非221基础色系列实际参与转图',await p.evaluate(()=>DD.workspace.grid.palette.length===220&&DD.workspace.grid.materialInfo.id==='artkal-m-221'));
 // Check all five-cell lines over both dark and light fills at reduced scale.
 for(const zoom of [.2,.37,1]){
 const lines=await p.evaluate(zoom=>{const w=DD.workspace,m=DD.materials;w.grid=m.gridWith(Array.from({length:40000},(_,i)=>i%200<100?0:1),200,200,[{code:'D',hex:'#171717',material:'standard'},{code:'L',hex:'#F7F7F7',material:'standard'}]);w.grid.materialInfo={id:'qa-grid',brand:'深浅底网格检查',name:'测试图纸',spec:'显示测试'};w.inspect=false;w.highlight=-1;w.zoom=zoom;w.gridLines=true;w.draw();w.updateSide();const c=w.canvas,q=c.getContext('2d'),k=c.width/(200*18+w.canvasPadding*2),y=Math.floor((w.canvasPadding+22.5*18)*k),luminance=x=>{const d=q.getImageData(x,y,1,1).data;return(d[0]+d[1]+d[2])/3;};let good=0;const samples=[];for(let n=5;n<200;n+=5){const x=Math.round((w.canvasPadding+n*18)*k);const v=[-2,-1,0,1,2].map(dx=>luminance(x+dx));const contrast=n<100?Math.max(...v)-23:247-Math.min(...v);if(contrast>18)good++;samples.push({n,contrast});}return{good,total:samples.length,canvasPixels:c.width*c.height,samples};},zoom);
 check('200格在'+Math.round(zoom*100)+'%时全幅五格线保持可辨',lines.good===lines.total,JSON.stringify(lines));check('画布缓存限制在1600万像素附近-'+zoom,lines.canvasPixels<16010000);
 if(zoom===.2){await p.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});await p.screenshot({path:path.join(out,'04-200格深浅底网格-20%.png'),fullPage:true});}
 }
 await p.evaluate(()=>{DD.workspace.zoom=.2;DD.workspace.draw();});await p.locator('#ws-grid').uncheck();check('五格线可以明确关闭',(await p.locator('#grid-display-note').innerText()).includes('已关闭'));await p.locator('#ws-grid').check();
 await p.evaluate(()=>{DD.workspace.zoom=.2;DD.workspace.draw();});const z0=await p.locator('#zoom-label').innerText();await act('ws-in');check('缩放按钮仍然改变实际比例',z0!==await p.locator('#zoom-label').innerText());
 // A true 2x display reproduces the small-grid issue separately from CSS width.
 const retina=await browser.newPage({viewport:{width:1500,height:1050},deviceScaleFactor:2});await retina.goto(pathToFileURL(path.join(base,'index.html')).href);await retina.evaluate(()=>DD.nav('/studio'));await retina.waitForSelector('#bead-canvas');const r=await retina.evaluate(()=>{const w=DD.workspace;w.grid={w:200,h:200,palette:['#151515'],cells:Array(40000).fill(0)};w.zoom=.2;w.gridLines=true;w.draw();return{w:w.canvas.width,css:parseFloat(w.canvas.style.width),note:document.querySelector('#grid-display-note').innerText};});check('高分屏按显示分辨率绘制而非压缩旧线宽',Math.abs(r.w/r.css-2)<.01&&r.note.includes('五格线'));await retina.close();
 await nav('/studio');await p.locator('#convert-file').setInputFiles(path.join(require('./paths.cjs').assets,'photos/craft-3.jpg'));await p.locator('#grid-w').fill('200');await p.locator('#grid-h').fill('200');await act('ws-convert');await p.evaluate(()=>{DD.workspace.zoom=.2;DD.workspace.draw();});
 for(const width of [375,390,768,1440]){await p.setViewportSize({width,height:950});check(width+'宽度无页面横向溢出',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));check(width+'开始跟拼按钮可见',await p.locator('[data-action=ws-start-private]').isVisible());if(width===390)await p.screenshot({path:path.join(out,'05-手机私人创作.png'),fullPage:true});}
 check('全程没有浏览器脚本与资源错误',errors.length===0,errors.join('\n'));
 fs.writeFileSync(path.join(out,'本轮验证结果.json'),JSON.stringify({passed:checks.length,checks,errors},null,2));await browser.close();
}
run().catch(async e=>{console.error(e);if(p){console.error(await p.url());await p.screenshot({path:path.join(out,'验证失败.png'),fullPage:true}).catch(()=>{});}fs.writeFileSync(path.join(out,'本轮验证结果.json'),JSON.stringify({passed:checks.length,error:String(e),checks,errors},null,2));if(browser)await browser.close();process.exitCode=1;});
