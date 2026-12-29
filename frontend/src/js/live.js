/* 真实服务适配层：仅在服务端注入运行标识时启用，保留独立原型的画布实现。 */
(()=>{
'use strict'; if(!window.DOUDIAN_LIVE)return;
const D=DD,W=D.workspace,e=D.e,B=D.button,copy=x=>structuredClone(x);
const L=D.live={ready:false,offline:false,pending:new Map(),inflight:new Map(),conflicts:new Map(),baselines:{},syncTimer:null};
const stats=D.stats;D.stats=g=>g?stats(g):{counts:{},total:0,colors:0};
const recoveryKey=()=>`doudian-recovery:${location.host}:${D.uid()}`;
const hint=(message)=>{const n=document.querySelector('#save-status');if(n)n.textContent=message;};
const close=()=>{if(document.querySelector('#dialog').open)D.close();};
const field=(label,name,type='text',extra='')=>`<label class="field">${label}<input name="${name}" type="${type}" ${extra}></label>`;
const button=(label,action,id='',cls='secondary')=>B(label,action,cls,id?`data-id="${e(id)}"`:'');
const error=(form,message)=>{let n=form?.querySelector('.inline-error');if(!n&&form){n=document.createElement('p');n.className='inline-error';n.setAttribute('role','alert');n.tabIndex=-1;form.prepend(n);}if(n){n.textContent=message;n.focus();}D.toast(message,'error');};
async function api(url,method='GET',data){
 if(['/auth/login','/auth/register','/auth/logout'].includes(url))await D.analytics?.flush?.();
 const headers={'X-Doudian-Client':'web'};if(data!==undefined&&!(data instanceof FormData))headers['Content-Type']='application/json';
 let r;try{r=await fetch('/api'+url,{method,credentials:'same-origin',headers,...(data!==undefined?{body:data instanceof FormData?data:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(30000)});}catch{L.offline=true;throw Error('连接失败，修改已保留在本机。请恢复连接后重试。');}
 const body=await r.json();if(!r.ok){const err=Error(body.message||'操作失败');err.status=r.status;err.code=body.code;throw err;}L.offline=false;return body;
}
L.api=api;
function configValues(){const uid=D.uid();return{preferences:{...D.settings(),studioGuideSeen:!!D.state.studioGuideSeen?.[uid]},materialInventory:D.state.materialInventory?.[uid]||{},customPalettes:D.state.customPalettes||[],postDrafts:D.state.postDrafts||[],history:D.state.history.filter(h=>h.uid===uid)};}
function baseline(){const v=configValues();for(const k in v)L.baselines[k]=JSON.stringify(v[k]);}
function persistRecovery(){try{localStorage.setItem(recoveryKey(),JSON.stringify([...L.conflicts.values(),...L.pending.values()]));}catch{D.toast('本机恢复缓存空间不足，请导出图纸。','error');}}
function recoveries(){try{return JSON.parse(localStorage.getItem(recoveryKey())||'[]');}catch{return[];}}
async function syncConfig(){if(!D.logged()||!L.ready||D.studioGuide?.isPracticing())return;const uid=D.uid(),v=configValues();for(const k in v){const serialized=JSON.stringify(v[k]);if(serialized===L.baselines[k])continue;try{await api(k==='preferences'?'/me/preferences':'/me/private/'+k,k==='preferences'?'PATCH':'PUT',k==='preferences'?v[k]:{value:v[k]});if(D.uid()===uid)L.baselines[k]=serialized;}catch(err){D.toast(err.message,'error');return;}}}
L.syncConfig=syncConfig;
let inRender=false;
D.persist=()=>{if(!inRender&&D.logged()&&L.ready){clearTimeout(L.syncTimer);L.syncTimer=setTimeout(()=>syncConfig(),650);}return true;};
D.notify=D.audit=D.interaction=()=>{};
D.likeCount=id=>D.state.likeCounts?.[id]||0;
D.guard=fn=>{if(!D.logged()){D.afterLogin=fn;D.open('login');return false;}Promise.resolve().then(fn).catch(err=>D.toast(err.message,'error'));return true;};
L.refresh=async(render=true)=>{if(D.studioGuide?.isPracticing())return D.state;await flushAll();const state=await api('/state');D.state=state;L.ready=true;baseline();if(render)D.render();return state;};
const originalRender=D.render;
D.render=()=>{inRender=true;try{originalRender();}finally{inRender=false;}
 const tag=document.querySelector('.demo-tag');if(tag)tag.textContent=L.ready?(L.offline?'连接中断 · 修改待同步':'免费社区 · 真实账号'):'正在连接服务器…';
 const footer=document.querySelector('main footer');if(footer)footer.innerHTML='豆点 · 让每一份喜欢，都有处安放<br>免费分享与私人创作 · 付费功能正在开发';
 document.querySelectorAll('[aria-label="切换演示账号"]').forEach(n=>n.setAttribute('aria-label','账号菜单'));
 document.querySelectorAll('.footnote').forEach(n=>{if(n.textContent.includes('演示账号不会自动扮演'))n.textContent='私信仅对会话参与人可见。接受陌生消息请求后可继续交流。';});
 if(W.mode==='build'&&W.job)hint(L.conflicts.has(W.job)?'本机副本未同步，可在制作项目中恢复':L.pending.has(W.job)?'本机已保留，等待同步':'云端已载入 · 修改后自动同步');
 if(D.route()==='/me/projects'&&recoveries().length){const node=document.querySelector('#main .tabs');node?.insertAdjacentHTML('afterend',`<section class="notice warn space-top"><div><strong>发现本机未同步的制作副本</strong><p>可以导出备份或恢复为新项目；不会覆盖云端进度。</p>${recoveries().map((r,i)=>`<div class="flex wrap"><span>${e(r.title)}</span>${button('导出副本','live-export-recovery',String(i))}${button('恢复为新项目','live-restore-recovery',String(i))}</div>`).join('')}</div></section>`);}
 const route=D.route();if(L.ready&&D.logged()&&route.startsWith('/pattern/')&&L.lastHistory!==route){L.lastHistory=route;D.persist();}
 if(L.ready&&/^\/(pattern|post)\//.test(route)){const[,kind,id]=route.split('/'),list=kind==='pattern'?D.state.patterns:D.state.posts;L.detailRequests=L.detailRequests||new Set();if(!list.some(c=>c.id===id)&&!L.detailRequests.has(id)){L.detailRequests.add(id);api('/content/'+encodeURIComponent(id)).then(c=>{list.push(c);D.render();}).catch(()=>{});}}
 const comments=document.querySelectorAll('.comment');comments.forEach((n,i)=>{const cid=D.state.comments.filter(c=>c.target===D.route().split('/').pop())[i]?.id;if(cid&&D.logged())n.insertAdjacentHTML('beforeend',B('回复','live-reply-comment','ghost small',`data-id="${cid}"`));});
};
const layout=D.layout;D.layout=body=>layout(body).replace('本地交互原型','免费社区').replace('选择一个演示账号开始。','登录账号后即可开始。');
const workspacePage=W.page;W.page=(...args)=>workspacePage(...args).replace('仅保存在此浏览器，建议定期导出备份','登录后保存到当前账号；未同步编辑保留本机缓存').replace('仅保存在此浏览器','保存至当前账号');
const load=W.load;W.load=(mode,id)=>{const changed=W.session!==mode+':'+(id||'');load(mode,id);if(mode==='edit'&&changed){W.baseRevision=D.state.drafts.find(d=>d.id===id)?.revision;try{const c=JSON.parse(localStorage.getItem('doudian-working:'+D.uid())||'null');if(c?.draftId===(id||null)&&Number.isInteger(c.revision))W.baseRevision=c.revision;}catch{}}};
const changed=W.changed;W.changed=()=>{changed();if(W.mode==='edit')try{localStorage.setItem('doudian-working:'+D.uid(),JSON.stringify({title:W.title,grid:W.grid,draftId:W.draftId,revision:W.baseRevision,updated:Date.now()}));}catch{}};
const viewsMe=D.views.me;D.views.me=tab=>tab==='settings'&&D.logged()?D.title('偏好设置','设置保存在当前账号。')+`<section class="settings-card"><div class="service-links"><a href="#/security">账号与安全</a><a href="#/support">帮助与平台客服</a><a href="#/hidden">屏蔽与隐藏</a><a href="#/materials">我的材料与色卡</a></div><div class="divider"></div>${['history','notifications','grid'].map((k,i)=>`<label class="setting-row"><span>${['记录浏览历史','接收站内通知','默认显示五格网线'][i]}</span><input type="checkbox" data-setting="${k}" ${D.settings()[k]?'checked':''}></label>`).join('')}<label class="field space-top">谁能向我发送私信<select id="setting-dm">${[['all','所有人'],['following','我关注的人'],['none','暂不接收']].map(([v,n])=>`<option value="${v}" ${D.settings().dm===v?'selected':''}>${n}</option>`).join('')}</select></label>${button('重试同步个人设置','live-sync-config')}</section>`:viewsMe(tab);
const inventoryPage=D.materials.inventoryPage;D.materials.inventoryPage=()=>inventoryPage().replace('修改数量即时保存在此浏览器。','修改数量将同步至账号；连接失败时请保留页面并重试同步。');
const extra=D.extraRoute;D.extraRoute=parts=>{
 if(parts[0]==='security')return D.title('账号与安全','账号密码登录；手机号与邮箱服务尚未接入。')+(!D.logged()?button('登录','account','','primary'):`<div class="settings-grid"><section class="settings-card"><h2>登录方式</h2><p class="space-top">账号：${e(D.user().username)}</p><div class="setting-row"><span>登录密码</span>${button('修改密码','sec-password')}</div><div class="setting-row"><span>邮箱</span>${button('绑定邮箱','sec-contact')}</div><div class="setting-row"><span>手机号</span>${button('绑定手机号','sec-contact')}</div><p class="caption">未接入验证码和自助找回，请妥善保管账号与密码。</p></section><section class="settings-card"><h2>会话管理</h2><p class="space-top">修改密码后，其他登录会话会失效。</p><div class="flex wrap space-top">${button('退出其他会话','sec-end-others')}${button('退出当前账号','logout')}</div></section></div>`);
 if(parts[0]==='support')return D.title('帮助与平台客服','提交问题后，管理员可在客服台查看和回复。',button('提交问题','svc-new-ticket','','primary'))+`<section class="content-panel"><h2>常见问题</h2><div class="faq-list"><details><summary>图纸、草稿和跟拼在哪里？</summary><p>领取的免费图纸保存在“我的图纸库”；私人草稿在“我的作品与图纸”；制作进度在“制作中的图纸”。逐格图纸支持按色高亮和进度，图片型图纸提供原文件查看。</p></details><details><summary>平台如何统计使用情况？</summary><p>平台记录浏览、搜索、转图及操作成功次数，用于改进功能。登录后按账号去重活跃用户，未登录时用每日轮换的匿名编号统计；不记录搜索词、私信正文、密码、图片或联系方式。管理人员只能查看汇总，事件最多保留365天。统计疑问可提交平台工单。</p></details><details><summary>是否支持付款、短信和邮件？</summary><p>这些功能正在开发；当前采用账号密码登录，免费领取和发布。</p></details><details><summary>保存失败怎么办？</summary><p>请保留当前窗口，在制作项目中导出本机副本或恢复为新项目。遇到问题可提交工单，勿填写密码。</p></details></div></section>${D.logged()?D.services.ticketList():'<p class="space-top">登录后可提交和查看自己的工单。</p>'}`;
 if(parts[0]==='support-admin'){if(D.user().role!=='admin')return D.title('需要管理员权限','普通用户可以在帮助中心提交工单。');return parts[1]?ticketPage(parts[1],true):D.title('平台客服台','仅管理员可查看并回复全部工单。')+D.services.ticketList(true);}
 if(parts[0]==='ticket')return ticketPage(parts[1],false);
 return extra?.(parts);
};
function ticketPage(id,admin){const t=D.state.tickets.find(t=>t.id===id&&(admin||t.uid===D.uid()));if(!t)return D.empty('工单不存在','请使用提交工单的账号查看。','svc-help');return D.title(e(t.title),'工单 '+e(t.id))+`<div class="content-panel"><p>当前状态：${e(D.services.ticketStatus(t))}</p><div class="ticket-timeline space-top">${t.messages.map(m=>`<article class="ticket-message ${m.role==='admin'?'staff':''}"><strong>${m.role==='admin'?'平台管理员':'提交人'}</strong><p>${e(m.text)}</p><small>${D.time(m.time)}</small><div class="flex wrap">${(m.files||[]).map(f=>B(e(f.name),'svc-attachment','secondary small',`data-ticket="${t.id}" data-id="${f.id}"`)).join('')}</div></article>`).join('')}</div>${t.status!=='closed'?`<form id="svc-reply-form" data-id="${t.id}" class="stack space-top"><label class="field">${admin?'客服回复':'补充说明'}<textarea name="text" required minlength="2" maxlength="3000"></textarea></label><label class="field">附件（最多3份）<input name="files" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf"></label>${admin?'<label class="field">处理状态<select name="status"><option value="working">处理中</option><option value="awaiting">等待补充</option><option value="resolved">已解决</option></select></label>':''}<button class="btn primary" type="submit">提交回复</button></form>`:''}<div class="flex wrap space-top">${button(t.status==='closed'?'重新打开':'关闭工单',t.status==='closed'?'svc-reopen':'svc-close-ticket',t.id)}<a class="btn ghost" href="#/${admin?'support-admin':'support'}">返回</a></div></div>`;}
const draw=D.drawDialog;D.drawDialog=()=>{
 const s=D.dialogState;let title,body;
 if(['login','account','live-register'].includes(s?.type)){
  if(D.logged()&&s.type==='account'){title='你的豆点账号';body=`<p>${e(D.user().name)} · ${e(D.user().username)}</p><div class="service-links space-top"><a href="#/security" data-action="close-link">账号与安全</a><a href="#/support" data-action="close-link">帮助与客服</a>${(D.user().superAdmin||D.user().adminAccess?.enter)?'<a href="#/admin/overview" data-action="close-link">管理平台</a>':''}</div><div class="space-top">${button('退出登录','logout')}</div>`;}
  else {const reg=s.type==='live-register';title=reg?'注册豆点账号':'登录豆点';body=`<form id="${reg?'live-register-form':'live-login-form'}" class="stack">${field('账号','username','text','required minlength="4" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false"')}<p class="caption">4至24位，以字母开头，仅含字母、数字和下划线，不区分大小写。</p>${reg?field('昵称','name','text','required minlength="2" maxlength="30" autocomplete="nickname"'):''}${field('密码','password','password',`required ${reg?'minlength="15" ':''}maxlength="64" autocomplete="${reg?'new-password':'current-password'}"`)}${reg?field('确认密码','confirmPassword','password','required minlength="15" maxlength="64" autocomplete="new-password"'):''}<p class="caption">${reg?'密码15至64个字符，支持粘贴和密码管理器，请使用不常见的长密码。':'未接入自助找回，请妥善保管账号与密码。'}</p><button type="submit" class="btn primary">${reg?'注册并登录':'登录'}</button>${button(reg?'已有账号，去登录':'没有账号，去注册',reg?'live-show-login':'live-show-register','','ghost')}</form>`;}
 }else if(s?.type==='live-password'){title='修改密码';body=`<form id="live-password-form" class="stack">${field('原密码','oldPassword','password','required autocomplete="current-password"')}${field('新密码','password','password','required minlength="15" maxlength="64" autocomplete="new-password"')}${field('再次输入新密码','confirmPassword','password','required minlength="15" maxlength="64" autocomplete="new-password"')}<p class="caption">修改后会退出其他登录会话。</p><button type="submit" class="btn primary">保存新密码</button></form>`;}
 else if(s?.type==='support-new'){title='提交平台工单';body=`<form id="svc-new-form" class="stack"><label class="field">问题类型<select name="kind"><option>平台使用</option><option>图纸与制作</option><option>举报与投诉</option><option>其他</option></select></label>${field('标题','title','text','required minlength="2" maxlength="100"')}<label class="field">问题说明<textarea name="text" required minlength="5" maxlength="3000"></textarea></label><label class="field">附件（最多3份）<input name="files" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf"></label><p class="caption">勿填写密码、证件或其他敏感资料。工单由管理员实际处理，不自动伪造人工回复。</p><button type="submit" class="btn primary">提交工单</button></form>`;}
 else if(s?.type==='guide'){title='豆点使用指南';body='<div class="stack"><p>找图：图纸集市 → 免费领取 → 我的图纸库 → 开始跟拼。</p><p>创作：导入图片或绘图 → 保存私人草稿 → 开始跟拼，或上传免费图纸等待审核。</p><p>分享：上传成品实物照片、填写说明、提交审核，通过后对其他用户展示。</p><p>账号资料、图纸和进度由服务器保存；付款、短信和邮件正在开发。</p></div>';}
 else return draw();
 document.querySelector('#dialog').innerHTML=`<header class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close" aria-label="关闭">${D.icon('close')}</button></header><div class="dialog-body">${body}</div>`;
};
D.storeFile=async file=>{const form=new FormData();form.set('file',file);const record=await api('/assets','POST',form);D.files.set(record.id,file);return record;};
D.getFile=async id=>{if(D.files.has(id))return D.files.get(id);const r=await fetch('/api/assets/'+encodeURIComponent(id),{credentials:'same-origin'});if(!r.ok)return null;const blob=await r.blob();D.files.set(id,blob);return blob;};
D.hydrate=async root=>{for(const image of root.querySelectorAll('[data-asset]'))image.src='/api/assets/'+encodeURIComponent(image.dataset.asset);};
D.switchUser=uid=>uid==='guest'?logout():D.open('login');D.reset=()=>D.toast('真实网站不会重置全部用户数据。');
async function logout(){await flushAll();await syncConfig();await api('/auth/logout','POST',{});L.pending.clear();L.conflicts.clear();D.files.clear();D.assetURLs.forEach(url=>URL.revokeObjectURL(url));D.assetURLs.clear();W.session='';W.grid=null;W.job=null;W.draftId=null;D.pub=null;D.shareForm=null;close();await L.refresh();D.nav('/discover');}
const addFiles=D.addPublishFiles;D.addPublishFiles=async files=>{if(D.pub.files.length+files.length>10)throw Error('最多上传10份文件');for(const f of files)if(f.size>20*1024*1024)throw Error('单份文件不能超过20兆');await addFiles(files);};
D.grant=async pid=>{await api('/content/'+pid+'/claim','POST',{});await L.refresh(false);};
D.start=async p=>{if(!D.logged())return D.guard(()=>D.start(p));if(p?.price)return D.toast('该功能正在开发');try{let j=D.state.projects.find(j=>j.pid===p.id&&j.status==='working');if(!j){j=await api('/projects','POST',{pid:p.id});await L.refresh(false);}D.nav('/build/'+j.id);}catch(err){D.toast(err.message,'error');}};
D.downloadOriginal=async p=>{if(!D.logged())return D.guard(()=>D.downloadOriginal(p));if(p?.price)return D.toast('该功能正在开发');try{if(!D.access(p))await D.grant(p.id);await D.downloadSnapshot(D.state.grants.find(g=>g.pid===p.id)?.snapshot||p);}catch(err){D.toast(err.message,'error');}};
D.contact=uid=>D.guard(async()=>{await api('/conversations','POST',{peer:uid});await L.refresh(false);D.view.peer=uid;D.view.messageTab='private';D.nav('/messages');});
D.sendMessage=async(text,card)=>{const c=D.state.conversations.find(c=>c.members.includes(D.uid())&&c.members.includes(D.view.peer));if(!c)throw Error('请先发起会话');const pid=card?.route?.startsWith('/pattern/')?card.route.split('/')[2]:undefined;await api('/conversations/'+c.id+'/messages','POST',{text,pid});await L.refresh();};
W.saveDraft=async()=>{if(!D.logged())throw Error('请先登录再保存私人草稿');const old=D.state.drafts.find(d=>d.id===W.draftId);const payload={title:W.title,grid:copy(W.grid),...(old?{revision:W.baseRevision??old.revision}:{})};try{const d=await api('/drafts'+(old?'/'+old.id:''),old?'PUT':'POST',payload);W.draftId=d.id;W.baseRevision=d.revision;W.dirty=false;D.state.drafts=D.state.drafts.filter(x=>x.id!==d.id);D.state.drafts.push(d);hint('云端草稿已保存');try{localStorage.removeItem('doudian-working:'+D.uid());}catch{}return d;}catch(err){try{localStorage.setItem('doudian-working:'+D.uid(),JSON.stringify({title:W.title,grid:W.grid,draftId:W.draftId,revision:W.baseRevision,updated:Date.now()}));}catch{}hint('保存未完成，本机编辑缓存已保留；可导出图纸另存');throw err;}};
W.openPrivateDraft=async d=>{if(!d||d.uid!==D.uid())throw Error('私人草稿不存在');let j=D.state.projects.find(j=>j.source==='private'&&j.sourceDraftId===d.id&&j.status==='working'&&JSON.stringify(j.grid)===JSON.stringify(d.grid));if(!j){j=await api('/projects','POST',{sourceDraftId:d.id});D.state.projects.push(j);}D.nav('/build/'+j.id);};
W.startPrivate=async()=>{if(!D.stats(W.grid).total)throw Error('请先生成有效图纸');const d=await W.saveDraft();await W.openPrivateDraft(d);};
let projectTimer;
W.saveProject=()=>{if(!W.job||W.mode!=='build'||!D.logged())return;const j=D.project(W.job);if(!j)return;const notes=document.querySelector('#project-notes')?.value??j.notes??'';if(!W.dirty&&JSON.stringify(j.done)===JSON.stringify([...W.done])&&j.notes===notes)return;const pending={id:j.id,title:j.title,grid:copy(j.grid),done:[...W.done],notes,revision:j.revision,status:j.status,time:Date.now()};L.pending.set(j.id,pending);j.done=[...W.done];j.notes=pending.notes;persistRecovery();hint('本机已保留，正在等待云端同步…');clearTimeout(projectTimer);projectTimer=setTimeout(()=>flushAll(),500);};
async function flushJob(id){if(L.inflight.has(id))return L.inflight.get(id);const task=(async()=>{while(L.pending.has(id)){const item=L.pending.get(id);L.pending.delete(id);try{const saved=await api('/projects/'+id,'PUT',item);const j=D.project(id);if(j)Object.assign(j,saved);const newer=L.pending.get(id);if(newer)newer.revision=saved.revision;L.conflicts.delete(id);persistRecovery();if(W.job===id){W.dirty=false;hint('进度已同步至云端 '+new Date().toLocaleTimeString('zh-CN'));}}catch(err){L.pending.delete(id);L.conflicts.set(id,item);persistRecovery();hint(err.status===409?'保存冲突：本机副本已保留，可在制作项目中恢复':'云端未保存，本机副本已保留');D.toast(err.message,'error');break;}}})();L.inflight.set(id,task);try{await task;}finally{L.inflight.delete(id);}}
async function flushAll(){clearTimeout(projectTimer);await Promise.all([...new Set([...L.pending.keys(),...L.inflight.keys()])].map(flushJob));}L.flush=flushAll;
D.savePublish=async()=>{D.collectPublish();const f=D.pub;if(f.paid)return D.toast('该功能正在开发');const old=D.state.drafts.find(d=>d.id===f.savedDraft);const d=await api('/drafts'+(old?'/'+old.id:''),old?'PUT':'POST',{title:f.title||'未命名发布草稿',grid:f.grid,publish:f,...(old?{revision:old.revision}:{})});f.savedDraft=d.id;await L.refresh(false);D.toast('发布草稿已保存至云端，仅自己可见。');};
async function relation(kind,id,active){if(!D.logged()){D.open('login');return;}await api('/relations/'+kind+'/'+id,'PUT',{active});await L.refresh();close();}
const actionHandlers={
 'account':()=>D.open('account'),'live-show-register':()=>D.open('live-register'),'live-show-login':()=>D.open('login'),
 'live-reply-comment':el=>{const c=D.state.comments.find(c=>c.id===el.dataset.id);if(!c)return;D.reason('回复评论','请文明交流。',async text=>{await api('/content/'+c.target+'/comments','POST',{text,parent:c.id});close();await L.refresh();});},
 'logout':logout,'switch-account':()=>D.open('login'),'sec-password':()=>D.guard(()=>D.open('live-password')),
 'confirm-callback':async()=>{if(D.dialogState?.confirm)await D.dialogState.confirm();},
 'sec-end-others':async()=>{await api('/auth/revoke-others','POST',{});D.toast('其他登录会话已退出。');},
 'live-sync-config':async()=>{await syncConfig();D.toast('同步检查完成。');},
 'like':el=>relation('like',el.dataset.id,!D.has('likes',el.dataset.id)),
 'v2-like':el=>relation('like',el.dataset.id,!D.has('likes',el.dataset.id)),
 'favorite':el=>relation('favorite',el.dataset.id,!D.has('favorites',el.dataset.id)),
 'follow':el=>relation('follow',el.dataset.id,!D.has('follows',el.dataset.id)),
 'v2-hide':el=>relation('hide',el.dataset.id,true),'v2-unhide':el=>relation('hide',el.dataset.id,false),
 'v2-mute-author':async el=>{await relation('mute',el.dataset.id,true);if(D.has('follows',el.dataset.id))await relation('follow',el.dataset.id,false);},
 'v2-block-account':async el=>{await relation('block',el.dataset.id,true);if(D.has('follows',el.dataset.id))await relation('follow',el.dataset.id,false);},
 'v2-unmute':el=>relation('mute',el.dataset.id,false),'v2-unblock':el=>relation('block',el.dataset.id,false),
 'block-peer':el=>relation('block',el.dataset.id,!(D.state.blocked[D.uid()]||[]).includes(el.dataset.id)),
 'start':el=>D.start(D.pattern(el.dataset.id)),'download':el=>D.downloadOriginal(D.pattern(el.dataset.id)),
 'ws-start-private':()=>D.guard(()=>W.startPrivate()),'start-draft-build':el=>W.openPrivateDraft(D.state.drafts.find(d=>d.id===el.dataset.id)),
 'ws-publish':async()=>{if(!D.logged())return D.open('login');const d=await W.saveDraft();D.beginPublish(d);},
 'save-publish-draft':()=>D.savePublish(),
 'mat-remap-confirm':async()=>{if(!D.logged())return D.open('login');const m=D.materials;const d=await api('/drafts','POST',{title:(W.title+' · '+m.catalog().brand+'替色副本').slice(0,60),grid:m.proposals[1].grid});await L.refresh(false);W.session='';close();D.nav('/studio/'+d.id);D.toast('替色副本已保存至云端，原稿和旧项目保留。');},
 'delete-draft':el=>confirmDelete('私人草稿','/drafts/'+el.dataset.id),
 'delete-project':el=>confirmDelete('制作项目','/projects/'+el.dataset.id),
 'delete-post':el=>confirmDelete('成品分享','/content/'+el.dataset.id),
 'delete-comment':async el=>{await api('/comments/'+el.dataset.id,'DELETE');await L.refresh();},
 'new-project':async el=>{const j=await api('/projects','POST',{cloneId:el.dataset.id});await L.refresh(false);W.session='';D.nav('/build/'+j.id);},
 'ws-notes':async()=>{W.saveProject();await flushAll();},
 'ws-image-complete':async()=>{const j=D.project(W.job);const saved=await api('/projects/'+j.id,'PUT',{done:[],notes:j.notes||'',revision:j.revision,status:j.status==='completed'?'working':'completed'});Object.assign(j,saved);await L.refresh();},
 'accept-chat':()=>acceptChat(true),'reject-chat':()=>acceptChat(false),
 'mark-read':async()=>{await api('/notifications/read','POST',{});await L.refresh();},
 'read-all':async()=>{await api('/notifications/read','POST',{});await L.refresh();},
 'notification-open':async el=>{const n=D.state.notifications.find(n=>n.id===el.dataset.id);await api('/notifications/read','POST',{});await L.refresh(false);if(n)D.nav(n.route);},
 'save-share-draft':async()=>{D.collectShare();const f=D.shareForm;const list=D.state.postDrafts.filter(d=>d.id!==f.draftId);f.draftId=f.draftId||D.id('sd');list.push({id:f.draftId,uid:D.uid(),title:f.title||'未命名成品分享',form:copy(f),updated:Date.now()});await api('/me/private/postDrafts','PUT',{value:list});await L.refresh(false);D.toast('成品分享草稿已保存至云端。');},
 'delete-share-draft':async el=>{await api('/me/private/postDrafts','PUT',{value:D.state.postDrafts.filter(d=>d.id!==el.dataset.id)});await L.refresh();},
 'clear-history':async()=>{await api('/me/private/history','PUT',{value:[]});D.state.history=[];baseline();D.render();D.toast('浏览记录已清空。');},
 'offline-pattern':el=>{D.reason('下架图纸','下架后停止新领取，已领取用户保留原版本。',async()=>{await api('/content/'+el.dataset.id+'/offline','POST',{});close();await L.refresh();});},
 'review':el=>{const p=[...D.state.patterns,...D.state.posts].find(p=>p.id===el.dataset.id);D.reason('审核内容','审核公开内容及权利说明后填写原因。',async reason=>{await api('/admin/content/'+p.id+'/review','POST',{decision:el.dataset.result==='published'?'approve':'reject',reason,updated:p.updated});close();await L.refresh();});},
 'live-moderate':el=>{const p=[...D.state.patterns,...D.state.posts].find(p=>p.id===el.dataset.id);D.reason('管理内容展示','请写明核查和处理依据。',async reason=>{await api('/admin/content/'+p.id+'/status','POST',{status:el.dataset.status,reason,updated:p.updated});close();await L.refresh();});},
 'case-decision':el=>D.reason('处理举报','请填写核查依据与处理说明。',async reason=>{await api('/admin/reports/'+el.dataset.id,'POST',{decision:el.dataset.result,reason});close();await L.refresh();}),
 'case-reply':el=>D.reason('补充举报说明','仅提交本人举报的补充材料。',async text=>{await api('/reports/'+el.dataset.id+'/reply','POST',{text});close();await L.refresh();}),
 'svc-new-ticket':()=>D.guard(()=>D.open('support-new')),
 'svc-close-ticket':el=>ticketStatus(el.dataset.id,'closed'),'svc-reopen':el=>ticketStatus(el.dataset.id,'open'),
 'remove-category':async el=>{await api('/admin/categories/'+encodeURIComponent(el.dataset.id),'DELETE');await L.refresh();},
 'live-users':async()=>{L.adminUsers=await api('/admin/users');D.view.opsTab='users';D.render();},
 'live-user-status':el=>D.reason('更新账号状态','请填写管理理由。',async reason=>{await api('/admin/users/'+el.dataset.id,'PATCH',{status:el.dataset.status,reason});L.adminUsers=await api('/admin/users');close();await L.refresh();}),
 'live-export-recovery':el=>{const r=recoveries()[+el.dataset.id];D.download(new Blob([JSON.stringify({format:'doudian-recovery-v1',...r})],{type:'application/json'}),r.title+'-本机副本.json');},
 'live-restore-recovery':async el=>{const list=recoveries(),r=list[+el.dataset.id];const d=await api('/drafts','POST',{title:(r.title+' · 恢复副本').slice(0,60),grid:r.grid});const j=await api('/projects','POST',{sourceDraftId:d.id});await api('/projects/'+j.id,'PUT',{done:r.done,notes:r.notes,revision:j.revision});list.splice(+el.dataset.id,1);L.conflicts.delete(r.id);localStorage.setItem(recoveryKey(),JSON.stringify(list));await L.refresh(false);W.session='';D.nav('/build/'+j.id);},
 'grant-update':()=>D.toast('已领取的图纸和项目保留原版本；需要新版请单独查看当前图纸。'),
 'backup':()=>D.download(new Blob([JSON.stringify({format:'doudian-personal-export-v1',drafts:D.state.drafts,projects:D.state.projects,materialInventory:D.state.materialInventory[D.uid()]})],{type:'application/json'}),'豆点-个人创作备份.json'),
 'restore':()=>D.toast('图纸请在创作台导入；网站完整恢复由服务器管理员执行。'),
 'reset':()=>D.toast('真实网站不提供重置全部数据操作。')
};
async function acceptChat(accept){const c=D.state.conversations.find(c=>c.members.includes(D.uid())&&c.members.includes(D.view.peer));if(!c)throw Error('会话不存在');await api('/conversations/'+c.id,'PATCH',{accept});await L.refresh();}
async function ticketStatus(id,status){await api('/tickets/'+id+'/replies','POST',{status});await L.refresh();}
function confirmDelete(name,url){D.open('confirm',{title:'删除'+name+'？',text:'请确认，删除操作无法在页面撤销。',confirm:async()=>{await api(url,'DELETE');close();W.session='';await L.refresh();}});}
window.addEventListener('click',async ev=>{const el=ev.target.closest('[data-action]');if(!el)return;if(D.studioGuide?.isPracticing()&&D.studioGuide.blocks(el.dataset.action)){ev.preventDefault();ev.stopImmediatePropagation();D.toast('请先结束引导，再保存或发布真实作品');return;}const fn=actionHandlers[el.dataset.action];if(!fn)return;ev.preventDefault();ev.stopImmediatePropagation();if(el.disabled)return;el.disabled=true;el.setAttribute('aria-busy','true');try{await fn(el);}catch(err){D.toast(err.message,'error');}finally{if(el.isConnected){el.disabled=false;el.removeAttribute('aria-busy');}}},true);
window.addEventListener('submit',async ev=>{
 const form=ev.target;if(!(form instanceof HTMLFormElement))return;const formId=form.getAttribute('id');
 if(D.studioGuide?.isPracticing()){ev.preventDefault();ev.stopImmediatePropagation();D.toast('请先结束练习再提交');return;}
 const handled=new Set(['live-moderate-form','live-login-form','live-register-form','live-password-form','profile-form','draft-form','publish-form','share-form','comment-form','chat-form','message-card-form','report-form','reason-form','svc-new-form','svc-reply-form','category-form']);
 if(!handled.has(formId))return;ev.preventDefault();ev.stopImmediatePropagation();const fd=new FormData(form),b=Object.fromEntries(fd),submit=ev.submitter;if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true');}
 try{
  if(formId==='live-moderate-form'){const target=[...D.state.patterns,...D.state.posts].find(p=>p.id===b.id);if(!target)throw Error('请选择有效内容');await api('/admin/content/'+target.id+'/status','POST',{status:b.status,reason:b.reason,updated:target.updated});await L.refresh();}
  else if(formId==='live-login-form'||formId==='live-register-form'){await api('/auth/'+(formId==='live-login-form'?'login':'register'),'POST',b);form.reset();close();W.session='';await L.refresh();const next=D.afterLogin;D.afterLogin=null;if(next)await next();}
  else if(formId==='live-password-form'){await api('/auth/password','POST',b);form.reset();close();D.toast('密码已更新，其他会话已退出。');}
  else if(formId==='profile-form'){await api('/me/profile','PATCH',b);close();await L.refresh();D.toast('个人资料已保存。');}
  else if(formId==='draft-form'){W.title=String(b.title||'').trim();await W.saveDraft();close();D.render();D.toast('私人草稿已保存至云端。');}
  else if(formId==='publish-form'){D.collectPublish();const f=D.pub;if(f.paid)throw Error('该功能正在开发');if(f.step===1){if(!f.grid&&!f.files.length)throw Error('请提供图纸文件或逐格图纸');if(!f.grid&&!f.cover)throw Error('请上传公开图片封面');f.step=2;D.render();}else if(f.step===2){if(!f.title||!f.description||!f.license)throw Error('请填写标题、介绍与使用许可');if(f.source==='来源未确认，仅存私人草稿')throw Error('来源未确认，请保存私人草稿');if(f.sourceDetail.length<5)throw Error('请填写至少五个字的创作或授权说明');f.step=3;D.render();}else{if(!fd.get('agreement'))throw Error('请确认发布约定');D.analytics?.record('publish_attempt');const old=D.pattern(f.editId);await api('/content/pattern'+(old?'/'+old.id:''),old?'PUT':'POST',{...f,price:0,...(old?{version:old.version,updated:old.updated}:{})});D.pub=null;await L.refresh(false);D.nav('/me/creations');D.toast('已提交审核，通过后公开。');}}
  else if(formId==='share-form'){D.analytics?.record('post_attempt');D.collectShare();const f=D.shareForm,old=D.state.posts.find(p=>p.id===f.editId);await api('/content/post'+(old?'/'+old.id:''),old?'PUT':'POST',{...f,...(old?{version:old.version,updated:old.updated}:{})});D.shareForm=null;await L.refresh(false);D.nav('/me/creations');D.toast('成品分享已提交审核。');}
  else if(formId==='comment-form'){await api('/content/'+form.dataset.id+'/comments','POST',{text:b.text,parent:form.dataset.parent||undefined});await L.refresh();}
  else if(formId==='chat-form')await D.sendMessage(String(b.text));
  else if(formId==='message-card-form'){const p=D.pattern(String(b.id));if(!p)throw Error('请选择图纸');await D.sendMessage('这张图纸分享给你。',{route:'/pattern/'+p.id});close();}
  else if(formId==='report-form'){const proof=fd.get('proof');const file=proof?.size?await D.storeFile(proof):null;await api('/reports','POST',{...b,target:form.dataset.id,targetType:form.dataset.kind,proof:file});close();await L.refresh();D.toast('举报已提交，可在举报与申诉查看。');}
  else if(formId==='reason-form')await D.dialogState.onSubmit(String(b.reason));
  else if(formId==='svc-new-form'){const files=await D.services.files(fd);await api('/tickets','POST',{...b,files});close();await L.refresh();D.nav('/support');D.toast('工单已提交。');}
  else if(formId==='svc-reply-form'){const files=await D.services.files(fd);await api('/tickets/'+form.dataset.id+'/replies','POST',{text:b.text,status:b.status||undefined,files});await L.refresh();}
  else if(formId==='category-form'){await api('/admin/categories','POST',{name:b.name});await L.refresh();}
 }catch(err){error(form,err.message);}finally{if(submit?.isConnected){submit.disabled=false;submit.removeAttribute('aria-busy');}}
},true);
// 这些操作只改个人配置；等待原型处理器完成，再发送字段级更新。
window.addEventListener('change',ev=>{if(ev.target.dataset.setting||ev.target.id==='setting-dm'||ev.target.dataset.inventoryCode)setTimeout(()=>D.persist(),0);},true);
window.addEventListener('change',async ev=>{if(ev.target.id!=='restore-chart')return;ev.preventDefault();ev.stopImmediatePropagation();if(D.studioGuide?.isPracticing())return D.toast('请先结束练习，再导入自己的图纸');try{if(!D.logged())return D.open('login');const f=ev.target.files[0];if(!f||f.size>8*1024*1024)throw Error('请选择不超过8兆的图纸数据');const data=JSON.parse(await f.text());if(data.format!=='doudian-chart-v1'||!D.validGrid(data.grid))throw Error('图纸文件格式无效');const d=await api('/drafts','POST',{title:String(data.title||'导入的私人图纸').slice(0,60),grid:data.grid});await L.refresh(false);close();W.session='';D.nav('/studio/'+d.id);D.toast('已导入并保存为云端私人草稿。');}catch(err){D.toast(err.message,'error');}},true);
window.addEventListener('input',ev=>{if(ev.target.dataset.inventoryCode)setTimeout(()=>D.persist(),0);},true);
window.addEventListener('online',()=>{D.toast('网络已恢复，可在制作项目中恢复本机副本。');syncConfig();});
window.addEventListener('beforeunload',()=>{persistRecovery();});
// 真正的管理界面不依赖客户端切换身份；接口仍逐次检查管理员权限。
D.views.ops=()=>{
 if(D.user().role!=='admin')return D.title('需要管理员权限','请使用独立创建的管理员账号登录。');
 const tab=D.view.opsTab;let body='';
 if(tab==='review'||tab==='content')body=[...D.state.patterns,...D.state.posts].filter(p=>tab==='content'||p.status==='pending'||p.pendingRevision).map(p=>{const d=p.pendingRevision||p;return`<article class="record"><div class="between"><div><h3>${e(d.title)}</h3><p>${D.state.posts.some(s=>s.id===p.id)?'成品分享':'免费图纸'} · 作者 ${e(D.state.users[p.owner]?.name)} · ${e(D.status(p.status))}</p><p>${e(d.sourceDetail||d.body||d.description||'')}</p></div>${p.cover?`<img width="100" alt="内容预览" src="/api/assets/${e(p.cover)}">`:''}</div><div class="record-actions"><a class="btn secondary" href="#/${D.state.posts.some(s=>s.id===p.id)?'post':'pattern'}/${p.id}">查看内容</a>${d.proof?B('下载授权证明','proof-download','secondary',`data-id="${p.id}"`):''}${p.status==='pending'||p.pendingRevision?B('审核通过','review','primary',`data-id="${p.id}" data-result="published"`)+B('拒绝发布','review','danger',`data-id="${p.id}" data-result="rejected"`):''}</div></article>`;}).join('')||'<p>暂无待处理内容。</p>';
 if(tab==='cases')body=D.state.cases.map(c=>D.caseCard(c)+`<div class="flex wrap space-top">${[['keep','维持展示'],['offline','下架'],['restricted','限制访问'],['restore','恢复展示']].map(([v,n])=>B(n,'case-decision','secondary',`data-id="${c.id}" data-result="${v}"`)).join('')}</div>`).join('')||'<p>暂无举报。</p>';
 if(tab==='users')body=(L.adminUsers||[]).map(u=>`<article class="record"><h3>${e(u.name)}</h3><p>${e(u.username)} · ${e(u.status)}</p>${u.role!=='admin'?B(u.status==='active'?'停用账号':'恢复账号','live-user-status','secondary',`data-id="${u.id}" data-status="${u.status==='active'?'suspended':'active'}"`):''}</article>`).join('');
 if(tab==='audit')body=D.state.audit.map(a=>`<article class="record"><strong>${e(a.type)}</strong><p>${e(a.text)}</p><small>${D.time(a.time)}</small></article>`).join('');
 if(tab==='config')body=`<div class="chips">${D.state.categories.map(n=>button(e(n),'remove-category',n)).join('')}</div><form id="category-form" class="flex">${field('新增分类','name','text','required maxlength="12"')}<button class="btn primary">添加</button></form>`;
 if(tab==='content')body+=`<section class="content-panel space-top"><h2>更改内容展示状态</h2><form id="live-moderate-form" class="stack space-top"><label class="field">选择内容<select name="id">${[...D.state.patterns,...D.state.posts].map(p=>`<option value="${p.id}">${e(p.title)} · ${e(D.status(p.status))}</option>`).join('')}</select></label><label class="field">处理方式<select name="status"><option value="offline">下架，停止新获取</option><option value="restricted">限制访问</option><option value="published">恢复已审核内容展示</option></select></label><label class="field">处理依据<textarea name="reason" required minlength="2" maxlength="1000"></textarea></label><button class="btn primary" type="submit">确认处理</button></form></section>`;
 return D.title('内容管理台','审核、举报与管理操作都会写入审计记录。','<a class="btn secondary" href="#/support-admin">平台客服台</a>')+`<div class="tabs">${[['review','内容审核'],['content','内容列表'],['cases','举报处理'],['config','分类设置'],['audit','操作记录']].map(([v,n])=>B(n,'ops-tab','ghost '+(tab===v?'active':''),`data-id="${v}"`)).join('')}${button('账号管理','live-users')}</div><div class="data-list space-top">${body}</div>`;
};
L.refresh().then(()=>{for(const r of recoveries())L.conflicts.set(r.id,r);}).catch(err=>{D.render();D.toast('服务器连接失败，请检查服务是否启动后刷新。','error');});
})();
