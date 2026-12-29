/* 两个本地 HTML 入口共用演示数据，不连接真实账号或管理接口。 */
(()=>{
'use strict';
const LIVE=!!window.DOUDIAN_LIVE;
const D=DD,e=D.e,I=D.icon,B=D.button,KEY='doudian-prototype-v1',SUPER='me';
const modules=[
 {id:'users',name:'账号管理',icon:'user',desc:'账号资料、停用与恢复；删除需单独授权',effect:'处理权限包含停用、恢复和撤销会话，不包含分配权限'},
 {id:'content',name:'内容管理',icon:'image',desc:'免费图纸、成品分享、评论与审核',effect:'处理权限包含审核、下架、限制和恢复内容'},
 {id:'reports',name:'举报处理',icon:'shield',desc:'举报材料、处理结果与补充说明',effect:'处理权限可结案；内容状态变更还需内容管理处理权限'},
 {id:'support',name:'平台客服',icon:'mail',desc:'用户工单、相关附件与客服回复',effect:'处理权限可回复和更新工单状态'},
 {id:'categories',name:'分类管理',icon:'grid',desc:'新增、改名、排序与停用分类',effect:'处理权限可调整分类，不删除已有内容'},
 {id:'audit',name:'操作记录',icon:'book',desc:'管理操作的人员、原因与前后变化',effect:'仅查看，任何账号都不能在这里修改或删除记录'},
 {id:'analytics',name:'数据看板',icon:'chart',desc:'浏览关键功能使用量与流程转化',effect:LIVE?'仅返回汇总；处理权限可导出 CSV，不能删除线上统计':'只查看演示汇总，不含消息正文、账号身份或图片内容'}
];
const levels={none:'不可见',read:'仅查看',manage:'查看并处理'};
// 正式数据看板由后端独立授权，处理级别只允许导出聚合结果。
const statusNames={active:'正常',suspended:'已停用',deleted:'已删除'};
const settings={query:'',status:'all',access:'all',page:1,type:'all',contentStatus:'all',reportStatus:'all',ticketStatus:'all',auditQuery:'',analyticsSource:'sample',analyticsDays:14};
let permissionDraft=null;
const now=Date.now();
function seed(base=D.state,reset=false){
 const state=structuredClone(base||D.A.seed());
 const make=(id,name,username,color)=>({id,name,username,initial:name[0],color,bio:'管理平台本地示例账号',creator:false,status:'active',created:now-7*86400000});
 Object.assign(state.users,{
  demo_content:state.users.demo_content||make('demo_content','小夏','content_demo','#E7D9BE'),
  demo_support:state.users.demo_support||make('demo_support','小禾','support_demo','#DED6EA'),
  demo_reader:state.users.demo_reader||make('demo_reader','小林','viewer_demo','#D2E2DD'),
  demo_disabled:state.users.demo_disabled||{...make('demo_disabled','小雨','paused_demo','#E8D6CD'),status:'suspended'}
 });
 state.users[SUPER].username='guanli121308';
 state.users[SUPER].status='active';
 for(const u of Object.values(state.users)){
  u.username=u.username||({me:'xiaoman',aya:'aya_garden',lin:'lin_craft',momo:'momo_handmade',guest:'guest'}[u.id]||u.id);
  u.status=u.status||'active';u.created=u.created||now-10*86400000;
 }
 if(!state.adminPreview||reset)state.adminPreview={version:3,grants:{
  demo_content:{enter:true,modules:{content:'manage',reports:'manage',categories:'read'}},
  demo_support:{enter:true,modules:{support:'manage'}},
  demo_reader:{enter:true,modules:{content:'read',support:'read',audit:'read'}},
  demo_disabled:{enter:true,modules:{support:'read'}}
 },logs:[{id:'initial',actor:SUPER,type:'初始化演示',target:'本机管理平台',before:'尚未配置',after:'超级管理员及三种权限示例',reason:'用于确认后台功能与权限交互',time:now}],categoryStates:{},sessionEvents:{},returnPath:'/discover'};
 else state.adminPreview.version=3;
 if(!state.patterns.some(p=>p.id==='admin_demo_heart')||reset){
  state.patterns=state.patterns.filter(p=>p.id!=='admin_demo_heart');
  const grid=D.A.makeGrid('heart');
  state.patterns.push({id:'admin_demo_heart',owner:'me',title:'爱心挂件图纸',description:'第一次发布的免费爱心挂件，等待审核。',category:'小物挂件',art:'heart',bg:'#F0E8DD',type:'interactive',grid,files:[],cover:'',price:0,version:1,status:'pending',source:'原创',sourceDetail:'本人绘制，允许个人非商业使用。',license:'仅限个人非商业使用',created:now-600000});
 }
 if(!state.posts.some(p=>p.id==='admin_demo_post')||reset){
  state.posts=state.posts.filter(p=>p.id!=='admin_demo_post');
  const photo=state.posts.find(p=>p.localPhoto||p.photos?.length);
  state.posts.push({id:'admin_demo_post',owner:'me',title:'今天完成的拼豆小挂件',body:'记录第一次完成的拼豆作品。',category:'小物挂件',art:'heart',bg:'#F0E8DD',photos:structuredClone(photo?.photos||[]),localPhoto:photo?.localPhoto||'',status:'pending',created:now-1800000});
 }
 state.tickets=state.tickets||[];
 if(reset)state.tickets=state.tickets.filter(t=>t.id!=='admin_demo_ticket');
 if(!state.tickets.some(t=>t.id==='admin_demo_ticket'))state.tickets.push({id:'admin_demo_ticket',uid:'me',kind:'图纸与制作',title:'图纸提交后在哪里查看审核进度？',status:'open',created:now-3600000,updated:now-3600000,messages:[{role:'user',text:'我上传了爱心图纸，在自己的作品里能看到，但图纸集市里没有，想确认是不是还在审核。',files:[],time:now-3600000}]});
 state.cases=state.cases||[];
 if(reset)state.cases=state.cases.filter(c=>c.id!=='admin_demo_report');
 if(!state.cases.some(c=>c.id==='admin_demo_report'))state.cases.push({id:'admin_demo_report',uid:'lin',target:'p2',targetType:'pattern',title:'图纸来源说明需要核实',reason:'来源说明不清楚',text:'希望平台核对这张图纸的授权和来源说明。',status:'open',created:now-7200000});
 state.studioGuideSeen=state.studioGuideSeen||{};
 return state;
}
if(!LIVE)try{D.state=seed(D.state);}catch{}
const meta=()=>D.state.adminPreview||{grants:{},logs:[],categoryStates:{},sessionEvents:{}};
function superId(){return LIVE?Object.values(D.state.users).find(u=>u.superAdmin)?.id:SUPER;}
const record=uid=>D.state.users[uid];
const superUser=()=>D.uid()===superId()&&record(superId())?.status==='active';
const grant=(uid=D.uid())=>meta().grants[uid]||{enter:false,modules:{}};
function canEnter(uid=D.uid()){return record(uid)?.status==='active'&&(uid===superId()||grant(uid).enter===true);}
function can(module,write=false,uid=D.uid()){
 if(!canEnter(uid))return false;if(write&&module==='audit')return false;if(uid===superId())return true;
 const value=grant(uid).modules[module];return write?value==='manage':value==='manage'||value==='read';
}
function requirePermission(module,write=false){if(!can(module,write))throw Error(write?'当前账号只有查看权限或未获得此操作权限。':'当前账号没有访问该管理模块的权限。');}
const button=(label,action,id='',cls='secondary',extra='')=>B(label,'admin-'+action,cls,`${id?`data-id="${e(id)}"`:''} ${extra}`);
const link=(label,route,cls='secondary')=>`<a class="btn ${cls}" href="#/admin/${route}">${label}</a>`;
const pill=(text,cls='')=>`<span class="pill ${cls}">${e(text)}</span>`;
const status=u=>pill(statusNames[u.status]||'正常',u.status==='active'?'':u.status==='deleted'?'red':'orange');
const permissionText=(uid)=>uid===superId()?'超级管理员 · 全部权限':!canEnter(uid)?'无后台访问':modules.filter(m=>can(m.id,false,uid)).map(m=>m.name+(can(m.id,true,uid)?'':'（查看）')).join('、')||'仅工作概览';
function save(){try{localStorage.setItem(KEY,JSON.stringify(D.state));return true;}catch{D.toast('本机保存失败，请释放浏览器存储空间后重试。','error');return false;}}
if(!LIVE)D.persist=save;
function log(type,target,before,after,reason){meta().logs.unshift({id:D.id('adm_'),actor:D.uid(),type,target,before,after,reason,time:Date.now()});}
const empty=(title,desc)=>`<div class="admin-empty"><h3>${e(title)}</h3><p>${e(desc)}</p></div>`;
const allContent=()=>[...D.state.patterns.filter(p=>!p.price).map(p=>({...p,contentKind:'pattern'})),...D.state.posts.map(p=>({...p,contentKind:'post'}))].filter(p=>p.status!=='deleted');
const item=id=>D.state.patterns.find(p=>p.id===id)||D.state.posts.find(p=>p.id===id);
const pending=p=>p.status==='pending'||p.pendingRevision?.status==='pending';
const editableContent=p=>p.pendingRevision||p;
function complete(text){save();D.close();D.render();D.toast(text);}
function error(form,message){let p=form.querySelector('.inline-error');if(!p){p=document.createElement('p');p.className='inline-error';p.role='alert';p.tabIndex=-1;form.prepend(p);}p.textContent=message;p.focus();}
function modal(title,body){return`<header class="dialog-head"><h2 id="dialog-title">${e(title)}</h2><button class="icon-btn" data-action="close" aria-label="关闭对话框">${I('close')}</button></header><div class="dialog-body admin-dialog">${body}</div>`;}
const actions=(saveLabel='保存设置',danger=false)=>`<div class="admin-dialog-actions">${B('取消','close','secondary')}<button type="submit" class="btn ${danger?'danger':'primary'}">${saveLabel}</button></div>`;
const reasonField=(label='操作原因',placeholder='请填写本次操作的原因')=>`<label class="field space-top">${label}<textarea name="reason" required minlength="2" maxlength="500" placeholder="${placeholder}"></textarea></label>`;
function overview(){
 const tasks=[{m:'content',title:'待审核内容',value:allContent().filter(pending).length,desc:'图纸与成品分享',to:'content?pending'},
 {m:'reports',title:'未处理举报',value:D.state.cases.filter(c=>c.status!=='resolved').length,desc:'核对来源与反馈',to:'reports'},
 {m:'support',title:'待处理工单',value:D.state.tickets.filter(t=>['open','working','awaiting'].includes(t.status)).length,desc:'回复用户的问题',to:'support'},
 {m:'users',title:'平台账号',value:Object.values(D.state.users).filter(u=>u.id!=='guest'&&u.status!=='deleted').length,desc:'查看账号与权限',to:'users'}].filter(t=>can(t.m));
 return D.title('工作概览','从待办开始，让每一次管理都有据可查。',superUser()&&!LIVE?button('重置本地演示','reset','','ghost'):'')+(tasks.length?`<section class="admin-kpis" aria-label="管理待办">${tasks.map(t=>`<a href="#/admin/${t.to}" class="admin-kpi"><span>${t.title}</span><strong>${t.value}</strong><small>${t.desc} ${I('arrow')}</small></a>`).join('')}</section>`:empty('暂未分配管理模块','你已获准进入管理平台。请联系超级管理员分配需要的模块。'))+`<div class="admin-columns"><section class="admin-panel"><h2>我的可用模块</h2><div class="admin-module-list">${modules.filter(m=>can(m.id)).map(m=>`<a href="#/admin/${m.id}">${I(m.icon)}<span><strong>${m.name}</strong><small>${m.desc}</small></span>${pill(can(m.id,true)?'可处理':'仅查看')}${I('chevron')}</a>`).join('')||'<p class="admin-note">暂无可用模块。</p>'}</div></section><section class="admin-panel"><h2>当前账号权限</h2><div class="admin-permission-identity space-top">${D.avatar(D.uid())}<div><strong>${e(D.user().name)}</strong><p class="caption">${e(D.user().username)}</p></div></div><p>${e(permissionText(D.uid()))}</p><p class="admin-note">${superUser()?'只有超级管理员能给其他账号分配权限。超级管理员账号受保护。':'页面只展示你的授权范围，处理按钮按操作权限显示。'}</p>${button(LIVE?'账号菜单':'切换演示账号','switcher','','secondary space-top')}</section></div>`;
}
function userRows(list){return list.map(u=>{
 const protectedUser=u.id===superId(),deleted=u.status==='deleted';
 const chips=u.id===superId()?pill('超级管理员'):!grant(u.id).enter?pill('未开放后台','gray'):modules.filter(m=>['read','manage'].includes(grant(u.id).modules[m.id])).map(m=>pill(m.name+(grant(u.id).modules[m.id]==='read'?' · 查看':''))).join('')||pill('仅工作概览','gray');
 return`<tr data-account="${e(u.id)}"><td><div class="admin-account-cell">${D.avatar(u.id)}<div><strong>${e(u.name)}</strong><span class="admin-account-sub">${e(u.username)}</span><span class="admin-account-sub">${e(u.id)}</span></div></div></td><td data-label="账号状态">${status(u)}</td><td data-label="管理平台权限"><div class="admin-grants">${chips}</div>${!canEnter(u.id)&&grant(u.id).enter?'<p class="admin-note">账号状态阻止后台访问</p>':''}</td><td data-label="操作"><div class="admin-cell-actions">${button('查看详情','user-detail',u.id,'ghost')}${superUser()&&!protectedUser&&!deleted?button('权限设置','permissions',u.id):''}${can('users',true)&&!protectedUser&&!deleted?button(u.status==='active'?'停用':'恢复','user-action',u.id,u.status==='active'?'ghost':'secondary',`data-kind="${u.status==='active'?'suspend':'restore'}"`):''}${protectedUser?pill('受保护','purple'):''}</div></td></tr>`;
}).join('');}
function users(){
 let list=Object.values(D.state.users).filter(u=>u.id!=='guest');
 const q=settings.query.trim().toLowerCase();if(q)list=list.filter(u=>[u.name,u.username,u.id].some(s=>String(s).toLowerCase().includes(q)));
 if(settings.status!=='all')list=list.filter(u=>u.status===settings.status);
 if(settings.access!=='all')list=list.filter(u=>settings.access==='yes'?canEnter(u.id):!canEnter(u.id));
 const size=6,total=Math.max(1,Math.ceil(list.length/size));settings.page=Math.min(settings.page,total);
 return D.title('账号管理','从账号条目直接配置权限，查看与处理分别授权。',superUser()?pill('超级管理员可分配权限','purple'):pill(can('users',true)?'可管理普通账号':'仅查看'))+`<section class="admin-panel"><form id="admin-user-search" class="admin-toolbar"><label class="field"><span>搜索账号</span><input type="search" name="query" value="${e(settings.query)}" placeholder="账号、昵称或用户编号"></label><label class="field"><span>账号状态</span><select name="status">${[['all','全部状态'],['active','正常'],['suspended','已停用'],['deleted','已删除']].map(([v,n])=>`<option value="${v}" ${settings.status===v?'selected':''}>${n}</option>`).join('')}</select></label><label class="field"><span>后台访问</span><select name="access">${[['all','全部账号'],['yes','可以进入'],['no','不能进入']].map(([v,n])=>`<option value="${v}" ${settings.access===v?'selected':''}>${n}</option>`).join('')}</select></label><button type="submit" class="btn primary">筛选账号</button></form><table class="admin-table"><colgroup><col style="width:26%"><col style="width:12%"><col style="width:32%"><col style="width:30%"></colgroup><thead><tr><th scope="col">账号 / 昵称</th><th scope="col">状态</th><th scope="col">管理平台权限</th><th scope="col">操作</th></tr></thead><tbody>${userRows(list.slice((settings.page-1)*size,settings.page*size))}</tbody></table>${!list.length?empty('没有符合条件的账号','试试其他关键词或清除筛选。')+button('清除筛选','clear-users'):''}<div class="admin-pagination"><span>共 ${list.length} 个账号，每页 ${size} 个</span><div class="flex">${button('上一页','page',String(settings.page-1),'secondary',settings.page<=1?'disabled':'')}<span>第 ${settings.page} / ${total} 页</span>${button('下一页','page',String(settings.page+1),'secondary',settings.page>=total?'disabled':'')}</div></div></section><p class="admin-note">停用会阻止登录；删除采用逻辑删除，不自动清空已领取图纸与他人的制作项目。权限分配仅限超级管理员。</p>`;
}
function content(){
 let list=allContent();if(settings.type!=='all')list=list.filter(p=>p.contentKind===settings.type);
 if(settings.contentStatus!=='all')list=list.filter(p=>settings.contentStatus==='pending'?pending(p):p.status===settings.contentStatus);
 return D.title('内容管理','审核免费图纸与成品分享，保留处理原因和版本记录。',pill(can('content',true)?'可处理':'仅查看'))+`<section class="admin-panel"><form id="admin-content-filter" class="admin-toolbar"><label class="field"><span>内容类型</span><select name="type">${[['all','全部内容'],['pattern','免费图纸'],['post','成品分享']].map(([v,n])=>`<option value="${v}" ${settings.type===v?'selected':''}>${n}</option>`).join('')}</select></label><label class="field"><span>展示状态</span><select name="status">${[['all','全部状态'],['pending','待审核'],['published','已发布'],['rejected','未通过'],['offline','已下架'],['restricted','已限制']].map(([v,n])=>`<option value="${v}" ${settings.contentStatus===v?'selected':''}>${n}</option>`).join('')}</select></label><button type="submit" class="btn secondary">筛选内容</button></form>${list.map(p=>{const d=editableContent(p);return`<article class="admin-content-record"><div class="admin-content-thumb">${D.cover(p)}</div><div><div class="between wrap"><h3>${e(d.title)}</h3>${pill(pending(p)?'待审核':p.status==='offline'?'已下架':D.status(p.status),pending(p)?'orange':'')}</div><p>${p.contentKind==='post'?'成品分享':'免费图纸'} · ${e(record(p.owner)?.name||'已注销用户')} · ${p.pendingRevision?'修订待审核':'第 '+(p.version||1)+' 版'}</p><p>${e(d.sourceDetail||d.body||d.description||'暂无说明')}</p><div class="record-actions">${button('查看内容','content-detail',p.id)}${can('content',true)?pending(p)?button('审核通过','content-action',p.id,'primary','data-kind="approve"')+button('拒绝发布','content-action',p.id,'danger','data-kind="reject"'):['published','changes'].includes(p.status)?button('下架','content-action',p.id,'secondary','data-kind="offline"')+button('限制访问','content-action',p.id,'danger','data-kind="restricted"'):['offline','restricted'].includes(p.status)?button('恢复展示','content-action',p.id,'secondary','data-kind="restore"'):button('重新审核','content-action',p.id,'secondary','data-kind="reopen"'):pill('仅查看','gray')}</div>${p.adminReason?`<p>最近处理：${e(p.adminReason)}</p>`:''}</div></article>`;}).join('')||empty('没有符合条件的内容','调整状态或类型筛选后再试。')}</section>`;
}
function reports(){
 const list=D.state.cases.filter(c=>settings.reportStatus==='all'||c.status===settings.reportStatus);
 return D.title('举报处理','查看材料后独立判断；举报不会自动认定内容违规。',pill(can('reports',true)?'可处理':'仅查看'))+`<section class="admin-panel"><div class="tabs">${[['all','全部'],['open','待处理'],['resolved','已处理']].map(([v,n])=>button(n,'report-filter',v,settings.reportStatus===v?'primary':'ghost')).join('')}</div>${list.map(c=>`<article class="admin-log"><div class="between wrap"><h3>${e(c.title||c.reason||'内容举报')}</h3>${pill(c.status==='resolved'?'已处理':'待处理',c.status==='resolved'?'':'orange')}</div><p>目标内容：${e(item(c.target)?.title||c.target)} · 提交者 ${e(record(c.uid)?.name||'用户')}</p><p>${e(c.text||c.reason||'请核对举报材料')}</p>${c.response?`<p>处理结果：${e(c.response)}</p>`:''}<div class="record-actions">${button('查看材料','report-detail',c.id)}${can('reports',true)&&c.status!=='resolved'?button('处理举报','report-action',c.id,'primary'):''}</div></article>`).join('')||empty('暂无举报记录','用户提交的举报会显示在这里。')}</section>`;
}
function support(){
 const list=D.state.tickets.filter(t=>settings.ticketStatus==='all'||t.status===settings.ticketStatus);
 return D.title('平台客服','处理用户主动提交的工单，回复不会发送到普通私信。',pill(can('support',true)?'可处理':'仅查看'))+`<section class="admin-panel"><div class="tabs">${[['all','全部工单'],['open','待处理'],['working','处理中'],['awaiting','待补充'],['resolved','已解决'],['closed','已关闭']].map(([v,n])=>button(n,'ticket-filter',v,settings.ticketStatus===v?'primary':'ghost')).join('')}</div>${list.map(t=>`<article class="admin-log"><div class="between wrap"><h3>${e(t.title)}</h3>${pill(D.services.ticketStatus(t),['open','awaiting'].includes(t.status)?'orange':'')}</div><p class="caption">${e(t.kind)} · ${e(record(t.uid)?.name||'用户')} · ${D.time(t.updated)}</p><p>${e(t.messages.at(-1)?.text||'等待处理')}</p><div>${button(can('support',true)?'查看并处理':'查看工单','ticket-detail',t.id)}</div></article>`).join('')||empty('暂无符合条件的工单','更换状态筛选，或从帮助与客服提交一条本地工单。')}</section>`;
}
function categories(){return D.title('分类管理','停用后不再供新发布选择，已有内容和历史记录保留。',pill(can('categories',true)?'可处理':'仅查看'))+`<section class="admin-panel"><div class="between wrap"><h2>内容分类</h2>${can('categories',true)?button('新增分类','category-edit','','primary'):''}</div>${D.state.categories.map((name,index)=>`<div class="admin-category-row"><strong>${e(name)}</strong>${pill(meta().categoryStates[name]==='disabled'?'已停用':'使用中',meta().categoryStates[name]==='disabled'?'gray':'')}<span class="caption">${allContent().filter(p=>p.category===name).length} 条内容</span>${can('categories',true)?button('改名','category-edit',name)+button('上移','category-up',name,'ghost',index===0?'disabled':'')+button(meta().categoryStates[name]==='disabled'?'启用':'停用','category-toggle',name,'ghost'):''}</div>`).join('')}</section>`;}
function audit(){
 const q=settings.auditQuery.trim();const list=meta().logs.filter(l=>!q||[l.type,l.target,l.reason,record(l.actor)?.name].join(' ').includes(q));
 return D.title('操作记录','记录管理操作的人员、原因与变更；不提供修改或删除。',pill('仅查看'))+`<section class="admin-panel"><form id="admin-audit-search" class="admin-toolbar"><label class="field"><span>搜索操作记录</span><input type="search" name="query" value="${e(q)}" placeholder="操作人、对象、原因或操作类型"></label><button type="submit" class="btn secondary">查询记录</button></form>${list.map(l=>`<article class="admin-log"><div class="between wrap"><strong>${e(l.type)}</strong><small>${D.time(l.time)} · ${e(record(l.actor)?.name||'已注销账号')}</small></div><p>${e(l.target)}</p><p class="caption">变更前：${e(l.before||'无')}<br>变更后：${e(l.after||'无')}</p><p>原因：${e(l.reason)}</p></article>`).join('')||empty('没有符合条件的记录','更换关键词后再试。')}</section>`;
}
function analytics(){
 requirePermission('analytics');const report=D.analytics?.report(Number(settings.analyticsDays)||14,settings.analyticsSource||'sample')||{total:0,uniqueSessions:0,daily:[],funnel:[],events:[]};
 const max=Math.max(1,...report.daily.map(x=>x.count));
 return D.title('数据看板','看用户从发现图纸到发布作品的关键流程。',pill('本机演示统计 · 不代表云端数据','orange'))+`<section class="admin-panel"><div class="admin-toolbar"><label class="field"><span>统计周期</span><select id="admin-analytics-days"><option value="7" ${Number(settings.analyticsDays)===7?'selected':''}>最近7天</option><option value="14" ${Number(settings.analyticsDays||14)===14?'selected':''}>最近14天</option><option value="30" ${Number(settings.analyticsDays)===30?'selected':''}>最近30天</option></select></label><span class="caption">只记录功能事件名称、时间、页面和本机匿名会话；不收集消息正文、密码、图像或搜索词。</span></div><div class="admin-toolbar"><label class="field"><span>数据来源</span><select id="admin-analytics-source"><option value="sample" ${settings.analyticsSource==='sample'?'selected':''}>演示样例</option><option value="local" ${settings.analyticsSource==='local'?'selected':''}>本机体验</option><option value="all" ${settings.analyticsSource==='all'?'selected':''}>样例 + 本机</option></select></label></div><div class="stat-cards"><article class="stat-card"><small>关键操作事件</small><strong>${report.total}</strong><span class="caption">演示样例及当前浏览器操作</span></article><article class="stat-card"><small>本机匿名会话</small><strong>${report.uniqueSessions}</strong><span class="caption">当前浏览器的演示编号</span></article><article class="stat-card"><small>图纸详情打开</small><strong>${report.funnel[1]?.count||0}</strong><span class="caption">样例期内累计</span></article><article class="stat-card"><small>跟拼启动</small><strong>${report.funnel[3]?.count||0}</strong><span class="caption">详情打开后的示例转化 ${report.funnel[1]?.count?Math.round((report.funnel[3]?.count||0)/report.funnel[1].count*100):0}%</span></article></div><div class="admin-columns"><section class="admin-panel"><h2>每日关键事件</h2><p class="admin-note">匿名汇总趋势；这里只是本地看板样例。</p><div class="analytics-bars" role="img" aria-label="最近${Number(settings.analyticsDays)||14}天关键事件柱状图">${report.daily.map(x=>`<div class="analytics-bar-item" title="${x.label}：${x.count}次"><strong>${x.count}</strong><i style="height:${Math.max(4,Math.round(x.count/max*100))}%"></i><small>${x.short}</small></div>`).join('')}</div></section><section class="admin-panel"><h2>找图到制作漏斗</h2><p class="admin-note">每一项显示进入该步骤的演示事件次数；不是同一批真实用户。</p><div class="analytics-funnel">${report.funnel.map((x,i)=>`<div><span>${i+1}. ${e(x.label)}</span><strong>${x.count}</strong><small>${i?`相对上一步 ${report.funnel[i-1].count?Math.round(x.count/report.funnel[i-1].count*100):0}%`:'基准事件'}</small></div>`).join('')}</div></section></div><section class="admin-panel space-top"><div class="between wrap"><div><h2>关键事件分类</h2><p class="admin-note">已排除私信内容与用户输入。点击记录不会包含搜索词或账号标识。</p></div>${can('analytics',true)?button('清除本机埋点','analytics-clear','','ghost'):''}</div><div class="table-scroll space-top"><table class="data-table"><thead><tr><th>事件</th><th>用途</th><th>次数</th></tr></thead><tbody>${report.events.map(x=>`<tr><td><code>${e(x.name)}</code></td><td>${e(x.label)}</td><td>${x.count}</td></tr>`).join('')}</tbody></table></div></section><p class="admin-note">当前看板数据保存在这个浏览器，不会上传到服务器。以后接入正式统计时，建议仅发送白名单事件，采用滚动匿名会话标识，设置保留周期并继续排除私信正文、账号密码、原图和精确搜索词。</p></section>`;
}
const oldRoute=D.extraRoute,oldLayout=D.layout,oldDraw=D.drawDialog,oldSwitch=D.switchUser;
function denied(){return`<section class="admin-panel admin-no-access"><h1>暂无此模块权限</h1><p class="space-top">${canEnter()?'当前账号未获准查看此模块，请联系超级管理员调整权限。':'当前账号不能进入管理平台。你仍可使用豆点的普通用户功能。'}</p>${canEnter()?link('返回工作概览','overview'):''}<a class="btn secondary" href="#/discover">返回豆点</a>${button(LIVE?'账号菜单':'切换演示账号','switcher')}</section>`;}
D.extraRoute=parts=>{
 if(parts[0]==='ops')return can('content')?content():denied();
 if(parts[0]==='support-admin')return can('support')?support():denied();
 if(parts[0]!=='admin')return oldRoute?.(parts);
 if(!canEnter())return denied();
 const key=(parts[1]||'overview').split('?')[0];
 if(key!=='overview'&&!modules.some(m=>m.id===key))return empty('没有这个管理页面','请从左侧导航选择管理模块。');
 if(key!=='overview'&&!can(key))return denied();
 if(parts[1]==='content?pending'){settings.contentStatus='pending';}
 return({overview,users,content,reports,support,categories,audit,analytics}[key])();
};
D.layout=body=>{
 const route=D.route();const inAdmin=/^\/(admin|ops|support-admin)(\/|$)/.test(route);
 if(!inAdmin){let h=oldLayout(body);if(canEnter())h=h.replace('<div class="sidebar-user">',`<a class="admin-local-link" href="#/admin/overview">${I('shield')} 管理平台 ${I('arrow')}</a><div class="sidebar-user">`);return h;}
 const current=route.split('/')[2]?.split('?')[0]||'overview';
 return`<div class="admin-shell"><aside class="admin-rail"><a href="#/admin/overview" class="admin-brand"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span><strong>豆点管理平台</strong><small>清晰分工，有据可查</small></span></a><nav aria-label="管理平台导航">${canEnter()?`<a href="#/admin/overview" class="${current==='overview'?'active':''}" ${current==='overview'?'aria-current="page"':''}>${I('compass')}工作概览</a>`:''}${modules.filter(m=>can(m.id)).map(m=>`<a href="#/admin/${m.id}" class="${current===m.id?'active':''}" ${current===m.id?'aria-current="page"':''}>${I(m.icon)}${m.name}${!can(m.id,true)?'<span class="pill gray">查看</span>':''}</a>`).join('')}</nav><div class="admin-rail-bottom"><a href="#/discover">${I('arrow')}返回豆点社区</a><div class="caption">${LIVE?'真实管理服务<br>权限由服务器逐次核验':'本地交互演示<br>权限变更仅保存在此浏览器'}</div></div></aside><header class="admin-header"><div class="caption">管理平台 / ${e(modules.find(m=>m.id===current)?.name||'工作概览')}</div><div class="admin-header-identity">${D.avatar(D.uid())}<div><strong>${e(D.user().name)}</strong><small class="caption">${superUser()?'超级管理员':canEnter()?'已获管理授权':'普通用户'}</small></div>${button(LIVE?'账号菜单':'切换账号','switcher','','secondary')}</div><a href="#/discover" class="btn ghost admin-mobile-return">返回豆点</a></header><main id="main" class="admin-main" tabindex="-1"><div class="admin-prototype-note">${I('info')}<span>${LIVE?'管理平台：操作由服务器核验权限并保存；只展示获准访问的资料。':'本地原型：管理平台与豆点社区共用账号、图纸和处理记录；数据保存在当前浏览器，不连接云服务器。'}</span></div>${body}</main></div>`;
};
function permissionBody(uid){
 const u=record(uid);permissionDraft=structuredClone(grant(uid));permissionDraft.modules=permissionDraft.modules||{};
 return`<form id="admin-permissions-form" data-uid="${e(uid)}"><div class="admin-permission-identity">${D.avatar(uid)}<div><h3>${e(u.name)}</h3><small>${e(u.username)} · ${e(u.id)}</small></div></div><label class="admin-permission-gate"><input type="checkbox" name="enter" ${permissionDraft.enter?'checked':''}><span><strong>允许进入管理平台</strong><small>关闭后立即禁止全部后台访问，原模块配置保留，重新开放时可继续使用。</small></span></label><fieldset class="admin-permission-fields" ${permissionDraft.enter?'':'disabled'}><legend>选择可以看到和操作的模块</legend>${modules.map(m=>{const value=permissionDraft.modules[m.id]||'none';return`<div class="admin-permission-row"><label><input type="checkbox" data-module="${m.id}" ${value!=='none'?'checked':''}><span><strong>${m.name}</strong><small>${m.desc}</small></span></label><select aria-label="${m.name}操作范围" data-level="${m.id}" ${value==='none'?'disabled':''}>${(m.id==='audit'?[['read','仅查看']]:[['read','仅查看'],['manage',m.id==='analytics'&&LIVE?'查看并导出':'查看并处理']]).map(([v,n])=>`<option value="${v}" ${value===v?'selected':''}>${n}</option>`).join('')}</select></div>`;}).join('')}</fieldset><fieldset class="admin-permission-fields" id="admin-delete-options" ${permissionDraft.enter&&permissionDraft.modules.users==='manage'?'':'disabled'}><legend>账号管理的附加权限</legend><label class="check-row"><input type="checkbox" name="deleteUsers" ${permissionDraft.deleteUsers?'checked':''}>允许逻辑删除普通账号</label><p class="admin-note">仅在账号管理为“查看并处理”时生效。不能删除超级管理员或其他管理账号。</p></fieldset><div class="notice">${I('shield')}分配权限仍仅限超级管理员，勾选“账号管理”不会获得授权他人的能力。管理权限也不开放私人草稿或全部私信。</div><div class="admin-permission-summary" id="admin-permission-summary" aria-live="polite"></div>${reasonField('授权或调整原因','例如：负责内容审核，不参与客服处理')}<p class="admin-note">只取消关闭窗口不会保存；${LIVE?'点击保存后立即生效；需要使用该账号真实登录检查。':'点击保存后可切换到该账号检查。'}</p>${actions('保存权限')}</form>`;
}
function updateSummary(){
 const f=document.querySelector('#admin-permissions-form');if(!f||!permissionDraft)return;
 const enabled=f.elements.enter.checked;const fieldset=f.querySelector('.admin-permission-fields');fieldset.disabled=!enabled;
 const selected=modules.filter(m=>permissionDraft.modules[m.id]&&permissionDraft.modules[m.id]!=='none');
 const summary=document.querySelector('#admin-permission-summary');summary.textContent=enabled?`保存后可进入管理平台；${selected.length?selected.map(m=>m.name+'：'+levels[permissionDraft.modules[m.id]]).join('；'):'尚未分配模块，只能查看工作概览'}。`:'保存后不可进入管理平台；已选模块暂不生效，普通用户功能保留。';
 document.querySelector('#admin-delete-options').disabled=!(enabled&&permissionDraft.modules.users==='manage');
}
function userDetail(uid){
 const u=record(uid);const owns=allContent().filter(p=>p.owner===uid);
 const removable=superUser()||(can('users',true)&&grant().deleteUsers&&!grant(uid).enter);
 return`<div class="admin-permission-identity">${D.avatar(uid)}<div><h3>${e(u.name)}</h3><p>${e(u.username)}</p></div></div><div class="admin-detail-grid"><div><small>用户编号</small>${e(uid)}</div><div><small>账号状态</small>${status(u)}</div><div><small>注册时间${LIVE?'':'（示例）'}</small>${new Date(u.created).toLocaleDateString('zh-CN')}</div><div><small>管理平台准入</small>${canEnter(uid)?'允许':'不允许'}</div></div><h3>权限范围</h3><p class="space-top">${e(permissionText(uid))}</p><h3 class="space-top">公开发布记录</h3><p class="admin-note">共 ${owns.length} 条图纸与分享，不展示私人草稿、制作备注和私信。</p>${owns.slice(0,4).map(p=>`<p>${e(p.title)} · ${D.status(p.status)}</p>`).join('')}${meta().sessionEvents[uid]?`<p class="admin-note">最近撤销会话：${D.time(meta().sessionEvents[uid])}（本地演示）</p>`:''}<div class="record-actions space-top">${superUser()&&uid!==superId()&&u.status!=='deleted'?button('权限设置','permissions',uid,'primary'):''}${can('users',true)&&uid!==superId()&&u.status!=='deleted'?button('撤销登录会话','user-action',uid,'secondary','data-kind="sessions"'):''}${removable&&uid!==superId()&&u.status!=='deleted'?button('删除账号','user-action',uid,'danger','data-kind="delete"'):''}${uid===superId()?'<p class="notice">超级管理员受保护，不能在此停用、删除或撤销全部管理权限。</p>':''}</div><div class="admin-dialog-actions">${B('关闭','close')}</div>`;
}
function userActionBody(uid,kind){
 const u=record(uid),name={suspend:'停用账号',restore:'恢复账号',delete:'删除账号',sessions:'撤销登录会话'}[kind];
 return`<form id="admin-user-action-form" data-uid="${e(uid)}" data-kind="${kind}"><h3>${e(u.name)} · ${e(u.username)}</h3><p class="space-top">${{suspend:'该账号将不能登录或继续操作；后台权限暂不生效。发布内容不自动删除。',restore:'该账号可重新使用豆点；原来配置的后台权限恢复生效。',delete:'采用逻辑删除：阻止登录、撤销后台准入，展示身份标为已注销。已有图纸、领取和制作关联保留；公开内容需要另外处置。此演示不代表彻底清除所有个人数据。',sessions:LIVE?'撤销此账号的全部登录会话，所有设备下次请求时需要重新登录。':'记录一次会话撤销操作。独立 HTML 没有真实登录令牌，这里不会声称已退出其他真实设备。'}[kind]}</p>${kind==='delete'?`<label class="field space-top">输入登录账号“${e(u.username)}”确认<input name="confirmAccount" required autocomplete="off"></label>`:''}${reasonField()}${actions(name,kind!=='restore')}</form>`;
}
function contentDetail(id){const p=item(id),d=editableContent(p);return`<div class="admin-content-thumb" style="width:140px;height:140px">${D.cover(p)}</div><h3 class="space-top">${e(d.title)}</h3><p>${e(d.description||d.body||'')}</p><div class="admin-detail-grid"><div><small>作者</small>${e(record(p.owner)?.name)}</div><div><small>当前状态</small>${pending(p)?'待审核':D.status(p.status)}</div><div><small>来源说明</small>${e(d.sourceDetail||d.sourceNote||d.source||'未填写')}</div><div><small>使用许可</small>${e(d.license||'成品分享')}</div></div>${LIVE?`<div class="record-actions">${[...(d.files||[]),...(d.photos||[]),...(d.proof?[d.proof]:[])].map(f=>`<a class="btn secondary small" href="/api/assets/${encodeURIComponent(f.id)}" target="_blank" rel="noopener">${e(f.name)}</a>`).join('')}</div><h3 class="space-top">评论</h3>${D.state.comments.filter(c=>c.target===id).map(c=>`<div class="between"><p>${e(c.text)}</p>${can('content',true)?B('删除评论','delete-comment','ghost small',`data-id="${e(c.id)}"`):''}</div>`).join('')||'<p>暂无评论</p>'}`:''}<p class="admin-note">这里只展示该内容及其提交材料，不包含作者私人草稿或其他私人文件。</p>${can('content',true)&&pending(p)?`<div class="record-actions">${button('审核通过','content-action',id,'primary','data-kind="approve"')}${button('拒绝发布','content-action',id,'danger','data-kind="reject"')}</div>`:''}<div class="admin-dialog-actions">${B('关闭','close')}</div>`;}
const contentActions={approve:'审核通过',reject:'拒绝发布',offline:'下架内容',restricted:'限制访问',restore:'恢复展示',reopen:'重新审核'};
function contentActionBody(id,kind){const p=item(id);return`<form id="admin-content-action-form" data-id="${e(id)}" data-kind="${kind}"><h3>${e(editableContent(p).title)}</h3><p class="space-top">${{approve:'通过后公开到图纸集市或成品分享。',reject:'拒绝本次提交，作者可查看原因并重新提交；已有公开版本保留。',offline:'停止公开展示和新领取，已领取的快照与制作进度保留。',restricted:'暂停相关内容访问，保留处理记录和已有数据。',restore:'仅恢复曾通过审核的版本；未审核内容需要先重新审核。',reopen:'重新进入待审核队列，不会直接公开。'}[kind]}</p>${reasonField('处理原因或审核意见')}${actions(contentActions[kind],['reject','restricted','offline'].includes(kind))}</form>`;}
function ticketDetail(id){const t=D.state.tickets.find(t=>t.id===id);return`<h3>${e(t.title)}</h3><p class="admin-note">提交者 ${e(record(t.uid)?.name)} · ${e(t.kind)} · ${D.services.ticketStatus(t)}</p>${t.messages.map(m=>`<article class="admin-support-message ${m.role==='admin'?'staff':''}"><strong>${m.role==='admin'?'平台客服':'提交用户'}</strong><p>${e(m.text)}</p><small>${D.time(m.time)}</small>${m.files?.length?`<p class="admin-note">${m.files.map(f=>LIVE?`<a class="btn ghost small" href="/api/assets/${encodeURIComponent(f.id)}" target="_blank" rel="noopener">${e(f.name)}</a>`:e(f.name)).join('、')}${LIVE?'':'（历史原型附件）'}</p>`:''}</article>`).join('')}${can('support',true)?`<form id="admin-ticket-form" data-id="${e(id)}"><label class="field space-top">客服回复 / 处理说明<textarea name="text" required minlength="2" maxlength="2000" placeholder="说明处理结果或需要用户补充的内容"></textarea></label><label class="field space-top">更新工单状态<select name="status">${[['working','处理中'],['awaiting','等待用户补充'],['resolved','已解决'],['closed','已关闭'],['open','重新打开']].map(([v,n])=>`<option value="${v}" ${t.status===v?'selected':''}>${n}</option>`).join('')}</select></label>${actions('发送回复并更新')}</form>`:'<p class="notice space-top">当前账号仅能查看工单，不能回复或更改状态。</p><div class="admin-dialog-actions">'+B('关闭','close')+'</div>'}`;}
D.drawDialog=()=>{
 const s=D.dialogState;if(!s)return;
 let title,body;
 if((s.type==='account'||s.type==='login')&&LIVE)return oldDraw();
 if(s.type==='account'||s.type==='login'){
  title='你的豆点账号';body=`<div class="admin-permission-identity">${D.avatar(D.uid())}<div><strong>${e(D.user().name)}</strong><p>${e(D.user().username)}${superUser()?' · 超级管理员':''}</p></div></div><div class="service-links"><a href="#/security" data-action="close-link">账号与安全</a><a href="#/support" data-action="close-link">帮助与客服</a>${canEnter()?'<a href="#/admin/overview" data-action="close-link">管理平台</a>':''}</div><details class="admin-menu-group" ${s.type==='login'?'open':''}><summary>切换演示账号</summary>${accountChoices()}</details><p class="admin-note">本地示例身份，不连接服务器，不代表真实登录。</p>`;
 }else if(s.type==='admin-switcher'){title='切换演示账号';body=`<p>切换后会按该账号权限显示页面；可随时切回超级管理员继续设置。</p><div class="stack space-top">${accountChoices()}</div><p class="admin-note">已停用和已删除账号不能进入。当前演示保存在独立的浏览器数据中。</p>`;}
 else if(s.type==='admin-permissions'){if(!superUser()||s.uid===superId()) return D.close();title='账号权限设置';body=permissionBody(s.uid);}
 else if(s.type==='admin-user-detail'){requirePermission('users');title='账号详情';body=userDetail(s.uid);}
 else if(s.type==='admin-user-action'){requirePermission('users',true);title={suspend:'停用账号',restore:'恢复账号',delete:'删除账号',sessions:'撤销登录会话'}[s.kind];body=userActionBody(s.uid,s.kind);}
 else if(s.type==='admin-content-detail'){requirePermission('content');title='查看提交内容';body=contentDetail(s.id);}
 else if(s.type==='admin-content-action'){requirePermission('content',true);title=contentActions[s.kind];body=contentActionBody(s.id,s.kind);}
 else if(s.type==='admin-report-detail'||s.type==='admin-report-action'){
  requirePermission('reports',s.type.endsWith('action'));const c=D.state.cases.find(c=>c.id===s.id);title=s.type.endsWith('action')?'处理举报':'举报材料';body=`<h3>${e(c.title||c.reason||'内容举报')}</h3><p class="space-top">${e(c.text||c.reason)}</p>${LIVE?`<p>${e(c.evidence||'')}</p>${c.proof?`<a href="/api/assets/${encodeURIComponent(c.proof.id)}" target="_blank" rel="noopener">查看举报附件</a>`:''}`:''}<p class="admin-note">目标：${e(item(c.target)?.title||c.target)} · 举报人 ${e(record(c.uid)?.name)}</p>${c.response?`<p>处理记录：${e(c.response)}</p>`:''}${s.type.endsWith('action')?`<form id="admin-report-form" data-id="${e(c.id)}"><label class="field space-top">处理决定<select name="decision"><option value="keep">未发现违规，维持展示</option><option value="offline" ${can('content',true)?'':'disabled'}>举报成立，下架目标内容</option></select></label><p class="admin-note">下架操作还需要“内容管理：查看并处理”权限。</p>${reasonField('核查依据与回复')}${actions('保存处理结果')}</form>`:'<div class="admin-dialog-actions">'+B('关闭','close')+'</div>'}`;
 }else if(s.type==='admin-ticket-detail'){requirePermission('support');title='客服工单';body=ticketDetail(s.id);}
 else if(s.type==='admin-category-edit'){requirePermission('categories',true);title=s.category?'修改分类名称':'新增分类';body=`<form id="admin-category-form" data-original="${e(s.category||'')}"><label class="field">分类名称<input name="categoryName" required maxlength="12" value="${e(s.category||'')}" placeholder="例如：小物挂件"></label>${reasonField()}${actions(s.category?'保存名称':'新增分类')}</form>`;}
 else if(s.type==='admin-reset'){title='重置本地管理演示？';body=`<form id="admin-reset-form"><p>恢复管理示例权限与待审内容；保留你在社区新增的作品、草稿和制作进度，不影响云服务器。</p><label class="check-row space-top"><input type="checkbox" name="confirmReset" required>我确认重置此管理演示</label>${actions('重置本地演示',true)}</form>`;}
 else return oldDraw();
 document.querySelector('#dialog').innerHTML=modal(title,body);
 if(s.type==='admin-permissions')updateSummary();D.hydrate(document.querySelector('#dialog'));
};
function accountChoices(){return Object.values(D.state.users).filter(u=>u.id!=='guest').sort((a,b)=>(a.id===superId()?-1:b.id===superId()?1:0)).map(u=>`<button class="admin-demo-account ${u.id===D.uid()?'active':''}" data-action="admin-switch" data-id="${e(u.id)}" ${u.status!=='active'?'disabled':''}>${D.avatar(u.id)}<span><strong>${e(u.name)}</strong><small>${e(u.username)} · ${u.status!=='active'?statusNames[u.status]:permissionText(u.id)}</small></span>${u.id===D.uid()?pill('当前'):I('arrow')}</button>`).join('');}
function switchAccount(uid){
 if(record(uid)?.status!=='active')return D.toast('该账号已停用或删除，不能登录。','error');
 const wasAdmin=/^\/(admin|ops|support-admin)/.test(D.route());const before=D.uid();D.afterLogin=null;oldSwitch(uid);
 if(wasAdmin&&canEnter(uid))D.nav('/admin/overview');else D.nav('/discover');
 D.render();if(before!==uid)D.toast('已切换为'+D.user().name+' · '+(uid===superId()?'超级管理员':canEnter(uid)?'已获管理授权':'普通用户'));
}
if(!LIVE)D.switchUser=switchAccount;
document.addEventListener('change',ev=>{
 const form=ev.target.closest('#admin-permissions-form');if(!form||!permissionDraft)return;
 if(ev.target.name==='enter')permissionDraft.enter=ev.target.checked;
 if(ev.target.dataset.module){const id=ev.target.dataset.module,select=form.querySelector(`[data-level="${id}"]`);permissionDraft.modules[id]=ev.target.checked?(select.value||'read'):'none';select.disabled=!ev.target.checked;}
 if(ev.target.dataset.level)permissionDraft.modules[ev.target.dataset.level]=ev.target.value;
 if(ev.target.name==='deleteUsers')permissionDraft.deleteUsers=ev.target.checked;
 updateSummary();
},true);
// 阻断旧原型的管理操作，避免从旧入口绕过当前演示权限。
const legacyAdmin=new Set(['review','moderate','case-decision','remove-category','ops-preview','ops-tab','svc-deliver','settle-approve','ops-deliver','ops-refund']);
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-action]');if(!el)return;
 const a=el.dataset.action,id=el.dataset.id,kind=el.dataset.kind;
 if(legacyAdmin.has(a)){ev.preventDefault();ev.stopImmediatePropagation();D.toast('请从统一管理平台执行此操作。','error');return;}
 if(a==='switch-account'){ev.preventDefault();ev.stopImmediatePropagation();switchAccount(id);return;}
 if(!a.startsWith('admin-'))return;
 ev.preventDefault();ev.stopImmediatePropagation();if(el.disabled)return;
 try{
  if(a==='admin-switcher')D.open(LIVE?'account':'admin-switcher');
  else if(a==='admin-switch'){if(LIVE)throw Error('请使用真实账号登录');switchAccount(id);}
  else if(a==='admin-reset'){if(LIVE)throw Error('真实网站不提供重置演示');D.open('admin-reset');}
  else if(a==='admin-permissions'){if(!superUser())throw Error('只有超级管理员可以分配权限。');if(id===superId()||record(id)?.status==='deleted')throw Error('该账号不能修改权限。');D.open('admin-permissions',{uid:id});}
  else if(a==='admin-user-detail'){requirePermission('users');D.open('admin-user-detail',{uid:id});}
  else if(a==='admin-user-action'){requirePermission('users',true);if(id===superId())throw Error('超级管理员账号受保护。');if(!superUser()&&grant(id).enter)throw Error('只能管理普通账号，不能处理其他管理账号。');if(kind==='delete'&&!superUser()&&!grant().deleteUsers)throw Error('未获得删除账号权限。');D.open('admin-user-action',{uid:id,kind});}
  else if(a==='admin-analytics-clear'){requirePermission('analytics',true);if(LIVE)throw Error('正式统计不支持清除');D.analytics.clear();D.render();D.toast('本机操作事件已清除，合成样例保留。');}
  else if(a==='admin-page'){requirePermission('users');settings.page=Math.max(1,Number(id));D.render();}
  else if(a==='admin-clear-users'){Object.assign(settings,{query:'',status:'all',access:'all',page:1});D.render();}
  else if(a==='admin-content-detail'){requirePermission('content');D.open('admin-content-detail',{id});}
  else if(a==='admin-content-action'){requirePermission('content',true);if(!contentActions[kind])throw Error('无效操作。');D.open('admin-content-action',{id,kind});}
  else if(a==='admin-report-detail'||a==='admin-report-action'){requirePermission('reports',a.endsWith('action'));D.open(a,{id});}
  else if(a==='admin-report-filter'){requirePermission('reports');settings.reportStatus=id;D.render();}
  else if(a==='admin-ticket-detail'){requirePermission('support');D.open('admin-ticket-detail',{id});}
  else if(a==='admin-ticket-filter'){requirePermission('support');settings.ticketStatus=id;D.render();}
  else if(a==='admin-category-edit'){requirePermission('categories',true);D.open('admin-category-edit',{category:id});}
  else if(LIVE&&['admin-category-up','admin-category-toggle'].includes(a)){requirePermission('categories',true);D.managementLive.categoryAction(el);}
  else if(a==='admin-category-up'){requirePermission('categories',true);const i=D.state.categories.indexOf(id);if(i>0){[D.state.categories[i-1],D.state.categories[i]]=[D.state.categories[i],D.state.categories[i-1]];log('分类排序',id,'第 '+(i+1)+' 项','第 '+i+' 项','手动上移分类');save();D.render();}}
  else if(a==='admin-category-toggle'){requirePermission('categories',true);const before=meta().categoryStates[id]||'active';D.reason(before==='active'?'停用分类':'启用分类','已有内容保留；新发布选择范围同步变化。',reason=>{requirePermission('categories',true);meta().categoryStates[id]=before==='active'?'disabled':'active';log('分类状态',id,before,meta().categoryStates[id],reason);complete('分类状态已更新（本地）');});}
 }catch(err){D.toast(err.message,'error');}
},true);
document.addEventListener('submit',ev=>{
 const f=ev.target;if(!f.id.startsWith('admin-')){
  if(f.id==='category-form'||f.id==='svc-reply-form'&&D.route().startsWith('/support-admin')){ev.preventDefault();ev.stopImmediatePropagation();D.toast('请在管理平台使用新的处理入口。','error');}
  return;
 }
 ev.preventDefault();ev.stopImmediatePropagation();const fd=new FormData(f),value=k=>String(fd.get(k)||'').trim(),reason=value('reason');
 if(LIVE&&!['admin-user-search','admin-content-filter','admin-audit-search'].includes(f.id)){const submit=ev.submitter;if(submit?.disabled)return;if(submit)submit.disabled=true;D.managementLive.submit(f,fd).catch(err=>error(f,err.message)).finally(()=>{if(submit?.isConnected)submit.disabled=false;});return;}
 try{
  if(f.id==='admin-user-search'){requirePermission('users');Object.assign(settings,{query:value('query'),status:value('status'),access:value('access'),page:1});D.render();}
  else if(f.id==='admin-content-filter'){requirePermission('content');settings.type=value('type');settings.contentStatus=value('status');if(D.route().includes('?'))history.replaceState(null,'','#/admin/content');D.render();}
  else if(f.id==='admin-audit-search'){requirePermission('audit');settings.auditQuery=value('query');D.render();}
  else if(f.id==='admin-permissions-form'){
   if(!superUser())throw Error('只有超级管理员可以分配权限。');const uid=f.dataset.uid;if(uid===superId()||record(uid)?.status==='deleted')throw Error('不能修改该账号的权限。');if(reason.length<2)throw Error('请填写至少两个字的调整原因。');
   const before=permissionText(uid),next={enter:f.elements.enter.checked,modules:structuredClone(permissionDraft.modules),deleteUsers:permissionDraft.deleteUsers===true};
   for(const m of modules)if(!['none','read',...(m.id==='audit'?[]:['manage'])].includes(next.modules[m.id]||'none'))throw Error('权限范围无效。');
   meta().grants[uid]=next;log('调整账号权限',record(uid).username,before,permissionText(uid),reason);complete('账号权限已保存，可切换账号检查');
  }else if(f.id==='admin-user-action-form'){
   requirePermission('users',true);const uid=f.dataset.uid,kind=f.dataset.kind,u=record(uid);if(!u||uid===superId()||uid===D.uid())throw Error('不能处理自己或超级管理员账号。');if(!superUser()&&grant(uid).enter)throw Error('不能处理其他管理账号。');if(reason.length<2)throw Error('请填写至少两个字的操作原因。');const before=u.status;
   if(kind==='delete'){if(!superUser()&&!grant().deleteUsers)throw Error('没有删除账号权限。');if(value('confirmAccount')!==u.username)throw Error('输入的登录账号不一致，请核对。');u.status='deleted';meta().grants[uid]={enter:false,modules:{}};u.previousName=u.name;u.name='已注销用户';u.initial='销';}
   else if(kind==='suspend')u.status='suspended';else if(kind==='restore')u.status='active';else if(kind!=='sessions')throw Error('无效操作。');
   meta().sessionEvents[uid]=Date.now();log({delete:'逻辑删除账号',suspend:'停用账号',restore:'恢复账号',sessions:'撤销会话演示'}[kind],u.username,before,kind==='sessions'?'已记录本地会话撤销':u.status,reason);complete(kind==='sessions'?'已记录演示操作，不影响真实设备':'账号状态已更新（本地）');
  }else if(f.id==='admin-content-action-form'){
   requirePermission('content',true);const p=item(f.dataset.id),kind=f.dataset.kind;if(!p)throw Error('内容不存在。');if(reason.length<2)throw Error('请填写至少两个字的处理原因。');const before=p.status;
   if(['approve','reject'].includes(kind)&&!pending(p))throw Error('内容状态已变化，请刷新后再处理。');
   if(kind==='approve'){if(p.pendingRevision){const revision=p.pendingRevision;Object.assign(p,revision,{id:p.id,owner:p.owner,pendingRevision:null});}p.status='published';p.adminApproved=true;}
   else if(kind==='reject'){if(p.pendingRevision){p.rejectedRevision={...p.pendingRevision,status:'rejected',reason};p.pendingRevision=null;}else p.status='rejected';}
   else if(kind==='reopen')p.status='pending';
   else if(kind==='restore'){if(!p.adminApproved&&!p.wasPublished)throw Error('未审核通过的内容不能直接恢复，请先重新审核。');p.status='published';}
   else if(['offline','restricted'].includes(kind)){if(p.status==='published')p.wasPublished=true;p.status=kind;}
   else throw Error('无效操作。');
   p.adminReason=reason;p.updated=Date.now();log(contentActions[kind],p.title,before,p.status,reason);D.notify('《'+p.title+'》'+contentActions[kind]+'：'+reason,'/me/creations',p.owner);complete('处理已保存（本地），公开列表同步更新');
  }else if(f.id==='admin-ticket-form'){
   requirePermission('support',true);const t=D.state.tickets.find(t=>t.id===f.dataset.id),text=value('text'),next=value('status');if(!t)throw Error('工单不存在。');if(text.length<2)throw Error('请填写至少两个字的回复。');if(!['working','awaiting','resolved','closed','open'].includes(next))throw Error('无效工单状态。');const before=t.status;t.messages.push({role:'admin',text,time:Date.now(),files:[],actor:D.uid()});t.status=next;t.updated=Date.now();log('客服回复',t.title,before,next,text);D.notify('平台客服已回复：'+t.title,'/ticket/'+t.id,t.uid);complete('客服回复已保存（本地）');
  }else if(f.id==='admin-report-form'){
   requirePermission('reports',true);const c=D.state.cases.find(c=>c.id===f.dataset.id);if(!c||c.status==='resolved')throw Error('举报已处理或不存在。');if(reason.length<2)throw Error('请填写核查依据。');const decision=value('decision');if(!['keep','offline'].includes(decision))throw Error('无效处理决定。');if(decision==='offline'){requirePermission('content',true);const p=item(c.target);if(!p)throw Error('目标内容不存在。');const before=p.status;p.wasPublished=p.status==='published'||p.wasPublished;p.status='offline';p.adminReason=reason;log('举报关联下架',p.title,before,'offline',reason);}c.status='resolved';c.response=reason;c.decision=decision;log('处理举报',c.id,'open','resolved',reason);D.notify('你的举报已有处理结果','/me/cases',c.uid);complete('举报处理已保存（本地）');
  }else if(f.id==='admin-category-form'){
   requirePermission('categories',true);const name=value('categoryName'),before=f.dataset.original;if(!name||name.length>12)throw Error('分类名称为1至12个字符。');if(reason.length<2)throw Error('请填写变更原因。');if(name!==before&&D.state.categories.includes(name))throw Error('已存在同名分类。');if(before){const i=D.state.categories.indexOf(before);if(i<0)throw Error('分类不存在。');D.state.categories[i]=name;meta().categoryStates[name]=meta().categoryStates[before]||'active';delete meta().categoryStates[before];for(const p of [...D.state.patterns,...D.state.posts])if(p.category===before)p.category=name;}else D.state.categories.push(name);log(before?'分类改名':'新增分类',name,before||'无',name,reason);complete('分类已保存（本地）');
  }else if(f.id==='admin-reset-form'){if(!fd.has('confirmReset'))throw Error('请先确认重置。');D.state=seed(D.state,true);save();D.close();D.nav('/admin/overview');D.render();D.toast('本地管理演示已重置');}
 }catch(err){error(f,err.message);}
},true);
document.addEventListener('change',ev=>{if(ev.target.id==='admin-analytics-days'&&can('analytics')){settings.analyticsDays=Number(ev.target.value);D.render();}if(ev.target.id==='admin-analytics-source'&&can('analytics')){settings.analyticsSource=ev.target.value;D.render();}},true);
// 后台停用的分类在本地发布表单中不再可选；已有作品保持原分类。
const render=D.render;
D.render=()=>{
 render();
 if(!D.route().startsWith('/admin')){
  document.querySelectorAll('[name="category"] option').forEach(o=>{if(meta().categoryStates[o.value]==='disabled')o.disabled=true;});
  const badge=document.querySelector('.demo-tag');if(badge&&!LIVE)badge.textContent='管理平台交互演示';
 }
};
D.adminPreview={can,canEnter,superUser,modules,grant,key:KEY,settings};
if(!LIVE){if(record(D.uid())?.status!=='active')D.state.current=SUPER;save();}
if(!location.hash)D.nav(decodeURIComponent(location.pathname).endsWith('/管理平台演示.html')?'/admin/overview':'/discover');
D.render();
})();


