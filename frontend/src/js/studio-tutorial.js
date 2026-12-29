/* 创作台分步新手引导：爱心仅作为临时练习画布，不写入作品、草稿或跟拼数据。 */
(()=>{'use strict';
const LIVE=!!window.DOUDIAN_LIVE;
const D=DD,W=D.workspace,M=D.materials,clone=x=>structuredClone(x);
const steps=[
 {title:'导入图片',text:'导入图片后，豆点会先在你的浏览器里读取；练习时可以跳过，本次爱心不代表你上传了图片。',target:'#convert-file',tip:'练习图只用于本次教程。'},
 {title:'选择实际材料',text:'先选择你手边豆子的品牌、系列和规格，再按该色卡生成。品牌不同，色号和颜色也可能不同。',target:'.material-picker',tip:'本步骤展示当前材料设置。'},
 {title:'设置图纸尺寸',text:'格数越多，细节越丰富，也需要更多豆子和更大的制作面积。每边最多200格。',target:'#grid-w',tip:'可以试着改格数；退出教程时会恢复原设置。'},
 {title:'生成拼豆图纸',text:'正式转图需要先导入自己的图片，再点击“生成拼豆图纸”。这颗爱心是专门的练习样例，不代表你上传或发布了作品。',target:'.canvas-stage',tip:'可以点击下面“生成一次”体验本机转换。'},
 {title:'按颜色查看',text:'点击本图用色时，所选颜色保持清晰，其他颜色变淡；这只是查看辅助，不会修改图纸。',target:'#workspace-palette',tip:'也可以调整其他颜色的不透明度。'},
 {title:'绘图和修改',text:'切换到“绘图编辑”，选择画笔、橡皮、填充、取色或换色。编辑后可用撤销恢复刚才的操作。',target:'.tool-grid',tip:'画布操作只作用于这份临时练习。'},
 {title:'网格与画布',text:'这里可以开关每五格辅助线、缩放画布和拖动平移。',target:'.canvas-toolbar',tip:'练习中可以实际试用网格和缩放。'},
 {title:'保存、发布和跟拼',text:'私人草稿只供自己继续修改；免费图纸公开前需要审核；自己的图也可以直接开始跟拼。',target:'.workspace-head',tip:'教程不会创建草稿、发布图纸或跟拼项目。'}
];
let active=null,seenPending=false;
function seenMap(){D.state.studioGuideSeen=D.state.studioGuideSeen||{};if(LIVE){try{Object.assign(D.state.studioGuideSeen,JSON.parse(localStorage.getItem('doudian-guide-seen-v1')||'{}'));}catch{}}return D.state.studioGuideSeen;}
function who(){return D.uid()||'guest';}
function clearMarks(){document.querySelectorAll('.studio-guide-focus').forEach(x=>x.classList.remove('studio-guide-focus'));}
function targetFor(i){return document.querySelector(steps[i]?.target||'.canvas-stage');}
function markFocus(i){clearMarks();const n=targetFor(i);if(n){n.classList.add('studio-guide-focus');n.scrollIntoView({block:innerWidth<=900?'start':'nearest',behavior:'instant'});const layer=document.querySelector('#studio-guide-layer');if(layer)layer.dataset.side=n.getBoundingClientRect().left>innerWidth*.5?'left':'right';}}
function dispose(){clearMarks();document.querySelector('#studio-guide-layer')?.remove();document.body.classList.remove('studio-guide-running');}
function capture(){
 const keys=['session','mode','job','draftId','grid','done','title','type','gridLines','opacity','zoom','cursor','sourceImage','dirty','pan','inspect','highlight','color','tool','undo','redo'],w={};
 for(const k of keys)w[k]=k==='done'?Array.from(W.done||[]):k==='undo'||k==='redo'?clone(W[k]||[]):k==='sourceImage'?W[k]:k==='grid'&&W.grid?clone(W.grid):W[k];
 const controls={};for(const id of ['grid-w','grid-h','convert-fit','keep-ratio','remove-white']){const n=document.getElementById(id);if(n)controls[id]={value:n.value,checked:n.checked};}return{persist:D.persist,workspace:w,controls,materials:{catalogId:M.catalogId,spec:M.spec,onlyOwned:M.onlyOwned,showAll:M.showAll,search:M.search,locked:Array.from(M.locked),proposals:clone(M.proposals||[])},user:who()};
}
function heartGrid(){
 const raw=BeanAssets.makeGrid('heart'),colors=M.catalog().basic;
 if(!colors?.length)return raw;
 const labs=colors.map(c=>M.lab(c.hex)),map=raw.palette.map(hex=>{const lab=M.lab(hex);let best=0,dist=Infinity;for(let i=0;i<labs.length;i++){const d=M.dist(lab,labs[i]);if(d<dist){dist=d;best=i;}}return best;});
 return M.gridWith(raw.cells.map(v=>v<0?-1:map[v]),raw.w,raw.h,colors);
}
function panel(){
 const root=document.querySelector('#studio-guide-layer');if(!root)return;
 const welcome=active.mode==='welcome',i=active.step,s=steps[i];
 let body;
 if(welcome)body='<div class="studio-guide-kicker">豆点创作台 · 操作引导</div><h2 id="studio-guide-title">先用一颗爱心熟悉创作台</h2><p>这是一份临时练习图。我们会带你认识图片转图、品牌色卡、按色查看、绘图工具和网格操作。</p><div class="studio-guide-sample">'+D.art('heart','#f2eee4')+'<span>爱心是练习样例，不是你上传的作品</span></div><details class="studio-guide-directory"><summary>只复习某个功能</summary><div class="studio-guide-directory-list">'+steps.map((x,n)=>'<button type="button" data-guide="choose" data-step="'+n+'">'+(n+1)+'. '+x.title+'</button>').join('')+'</div></details><div class="studio-guide-actions"><button class="btn ghost" data-guide="skip">暂时跳过</button><span class="spacer"></span><button class="btn primary" data-guide="start">开始爱心练习</button></div>';
 else body='<div class="studio-guide-head"><div><div class="studio-guide-kicker">第 '+(i+1)+' 步，共 '+steps.length+' 步</div><h2 id="studio-guide-title">'+s.title+'</h2></div><button class="icon-btn" data-guide="skip" aria-label="结束引导">'+D.icon('close')+'</button></div><p>'+s.text+'</p><p class="studio-guide-tip">'+s.tip+'</p>'+(i===3?'<button class="btn secondary studio-guide-demo" data-guide="demo-convert">生成一次练习图</button>':'')+'<details class="studio-guide-directory"><summary>选择需要复习的步骤</summary><div class="studio-guide-directory-list">'+steps.map((x,n)=>'<button type="button" data-guide="jump" data-step="'+n+'" aria-current="'+(n===i?'step':'false')+'">'+(n+1)+'. '+x.title+'</button>').join('')+'</div></details><div class="studio-guide-steps" aria-label="教程步骤">'+steps.map((x,n)=>'<button type="button" data-guide="jump" data-step="'+n+'" class="'+(n===i?'active':'')+'" aria-label="跳到第'+(n+1)+'步：'+x.title+'" aria-current="'+(n===i?'step':'false')+'">'+(n+1)+'</button>').join('')+'</div><div class="studio-guide-actions"><button class="btn ghost" data-guide="skip">结束引导</button><button class="btn ghost" data-guide="next">跳过此步</button><div class="spacer"></div><button class="btn secondary" data-guide="prev" '+(i===0?'disabled':'')+'>上一步</button><button class="btn primary" data-guide="next">'+(i===steps.length-1?'完成并返回画布':'下一步')+'</button></div>';
 root.innerHTML='<section class="studio-guide-card" role="dialog" aria-labelledby="studio-guide-title" aria-live="polite">'+body+'</section>';
 if(!welcome)markFocus(i);else clearMarks();
}
function renderCard(mode){dispose();const layer=document.createElement('div');layer.id='studio-guide-layer';layer.dataset.mode=mode;document.body.append(layer);document.body.classList.toggle('studio-guide-running',mode==='tour');active.mode=mode;if(mode==='welcome')active.step=-1;panel();}
function start(){active=capture();active.mode='tour';active.step=0;D.persist=()=>true;W.session='edit:';W.mode='edit';W.job=null;W.draftId=null;W.grid=heartGrid();W.done=new Set();W.title='新手练习：爱心挂件';W.type='interactive';W.sourceImage=null;W.dirty=false;W.pan=false;W.inspect=true;W.highlight=-1;W.color=Math.max(0,W.grid.cells.find(v=>v>=0));W.tool='paint';W.zoom=1;W.cursor=0;W.undo=[];W.redo=[];W.gridLines=true;M.onlyOwned=false;M.search='';M.showAll=false;M.locked.clear();M.proposals=[];const img=new Image();try{img.src=M.thumb(W.grid);img.decode().then(()=>{if(active?.mode==='tour')W.sourceImage=img;}).catch(()=>{});}catch{}D.render();renderCard('tour');}
function markSeen(uid){seenMap()[uid]=true;if(LIVE){try{localStorage.setItem('doudian-guide-seen-v1',JSON.stringify(seenMap()));}catch{}if(D.logged()&&D.uid()===uid&&D.live?.ready){D.settings().studioGuideSeen=true;D.persist();D.live.syncConfig?.();}}else D.persist();}
function finish(mark=true,event='tutorial_skip'){if(!active)return;const s=active;dispose();active=null;if(mark){markSeen(s.user);D.analytics?.record(event);}if(s.mode==='welcome'){D.render();return;}D.persist=s.persist;for(const [k,v]of Object.entries(s.workspace))W[k]=k==='done'?new Set(v||[]):k==='grid'&&v?clone(v):v;M.catalogId=s.materials.catalogId;M.spec=s.materials.spec;M.onlyOwned=s.materials.onlyOwned;M.showAll=s.materials.showAll;M.search=s.materials.search;M.locked=new Set(s.materials.locked||[]);M.proposals=clone(s.materials.proposals||[]);W.canvas=null;D.render();for(const [id,v] of Object.entries(s.controls||{})){const n=document.getElementById(id);if(n){n.value=v.value;if(typeof v.checked==='boolean')n.checked=v.checked;}}if(mark)D.toast('教程结束，练习没有保存到图纸或制作项目。');}
function welcome(){if(active)return;active={mode:'welcome',user:who()};markSeen(who());renderCard('welcome');}
function next(){if(!active)return;if(active.mode==='welcome'){start();return;}if(active.step>=steps.length-1){finish(true,'tutorial_complete');return;}active.step++;if(active.step===4){W.inspect=true;W.highlight=-1;W.refreshInspect();}if(active.step===5){W.inspect=false;W.refreshInspect();}W.draw();W.updateSide();panel();}
function previous(){if(!active||active.mode!=='tour'||active.step<=0)return;active.step--;W.inspect=active.step===4;W.refreshInspect();W.draw();W.updateSide();panel();}
function updateEmpty(){const n=document.querySelector('#studio-empty-note');if(n)n.hidden=!!W.grid?.cells?.some(v=>v>=0);}
function autoFirst(){if(LIVE&&!D.live?.ready)return;if(D.route().split('/')[1]!=='studio'||D.route().split('/')[2]||active||seenMap()[who()]||seenPending)return;seenPending=true;setTimeout(()=>{seenPending=false;if(D.route()==='/studio'&&!seenMap()[who()]&&!active)welcome();},180);}
function leave(path){if(active&&D.route().split('/')[1]==='studio'&&!path.startsWith('/studio'))finish(true);}
const nav=D.nav;D.nav=path=>{leave(path);nav(path);};
// 原生侧栏、移动导航和浏览器前进后退不会经过 D.nav，也必须在离开创作台时关闭引导。
window.addEventListener('hashchange',()=>{if(active&&D.route().split('/')[1]!=='studio')finish(true);});
const load=W.load;W.load=(mode,id)=>{if(active?.mode==='tour'&&mode==='edit')return;load(mode,id);};
const page=W.page;W.page=(mode,id)=>{let html=page(mode,id);if(mode!=='edit')return html;const b=D.button('新手引导','studio-guide-open','secondary small');html=html.replace('<div class="workspace-head">','<div class="workspace-head studio-workspace-head">').replace('<div class="flex">','<div class="flex">'+b);if(!W.grid?.cells?.some(v=>v>=0))html=html.replace('<section class="canvas-panel">','<section class="canvas-panel"><div id="studio-empty-note" class="studio-empty-note"><strong>这里还是一张空白画布</strong><span>导入自己的图片开始转图；爱心练习图可从新手引导开启，不会自动出现。</span></div>');return html;};
const changed=W.changed;W.changed=()=>{if(active?.mode==='tour'){W.dirty=false;W.draw();W.updateSide();updateEmpty();return;}changed();updateEmpty();};
const render=D.render;D.render=()=>{if(active&&D.route().split('/')[1]!=='studio')finish(true);render();if(D.route().split('/')[1]==='studio'){updateEmpty();autoFirst();if(active?.mode==='tour')panel();}};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-guide],[data-action="studio-guide-open"],[data-action="studio-guide-skip"]');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();const a=b.dataset.guide||(b.dataset.action==='studio-guide-open'?'open':'skip');if(a==='open'){if(!active){D.analytics?.record('tutorial_reopen');welcome();}}else if(a==='choose'){const n=Number(b.dataset.step);if(active?.mode==='welcome'&&Number.isInteger(n)&&n>=0&&n<steps.length){start();active.step=n;W.inspect=n===4;W.refreshInspect();W.draw();W.updateSide();panel();}}else if(a==='start'||a==='next')next();else if(a==='prev')previous();else if(a==='skip')finish(true);else if(a==='jump'&&active?.mode==='tour'){const n=Number(b.dataset.step);if(Number.isInteger(n)&&n>=0&&n<steps.length){active.step=n;W.inspect=n===4;W.refreshInspect();W.draw();W.updateSide();panel();}}else if(a==='demo-convert'&&active?.mode==='tour'){if(!W.sourceImage)return D.toast('练习图正在准备，请稍后再试。','error');W.convert();active.step=4;W.inspect=true;W.highlight=-1;W.refreshInspect();W.draw();W.updateSide();panel();D.toast('练习图已按当前材料重新生成；退出引导会恢复原画布。');}},true);
document.addEventListener('click',ev=>{if(!active||active.mode!=='tour')return;const b=ev.target.closest('[data-action]');if(!b)return;const blocked=new Set(['ws-save','ws-publish','ws-start-private','mat-inventory','mat-import','mat-remap','mat-add-special','mat-simplify','mat-save-file','mat-files','publish-menu','reset','restore-backup','account','switch-account','admin-switcher','admin-switch','logout']);if(blocked.has(b.dataset.action)){ev.preventDefault();ev.stopImmediatePropagation();D.toast('引导练习不会保存、发布或创建制作项目。退出引导后可正常使用。','error');}},true);
document.addEventListener('submit',ev=>{if(!active||active.mode!=='tour')return;ev.preventDefault();ev.stopImmediatePropagation();D.toast('请退出练习引导后，再保存或发布真实图纸。','error');},true);
document.addEventListener('click',ev=>{if(!active||active.mode!=='tour')return;const b=ev.target.closest('[data-action="ws-inspect"],[data-action="ws-edit"]');if(!b)return;setTimeout(()=>{if(!active)return;active.step=b.dataset.action==='ws-inspect'?4:5;W.inspect=active.step===4;W.refreshInspect();W.draw();W.updateSide();panel();},0);});
D.studioGuide={open:welcome,isActive:()=>!!active,isSeen:()=>!!seenMap()[who()],isPracticing:()=>active?.mode==='tour',blocks:a=>new Set(['ws-save','ws-publish','ws-start-private','mat-inventory','mat-import','mat-remap','mat-add-special','mat-simplify','mat-save-file','mat-files','publish-menu','reset','restore-backup','account','switch-account','admin-switcher','admin-switch','logout']).has(a),finish:()=>finish(true)};
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&active&&!document.querySelector('#dialog').open){ev.preventDefault();finish(true);}},true);
D.render();
})();
