/* 原型和正式管理台共用指标布局；正式版只读服务器汇总。 */
(()=>{'use strict';
const D=DD,LIVE=!!window.DOUDIAN_LIVE;
if(!D.adminPreview||(!LIVE&&!D.analytics))return;
const S=D.adminPreview.settings,e=D.e;
S.analyticsSource=S.analyticsSource||'sample';S.analyticsRangeMode=S.analyticsRangeMode||'relative';S.analyticsPreset=Number(S.analyticsPreset)||14;
let cached=null,cacheKey='',pending='',failure='',serial=0;
const date=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function params(){const q=new URLSearchParams({mode:S.analyticsRangeMode,days:String(S.analyticsPreset)});if(S.analyticsStart)q.set('start',S.analyticsStart);if(S.analyticsEnd)q.set('end',S.analyticsEnd);return q;}
const requestKey=()=>D.uid()+':'+JSON.stringify(D.state.adminPreview?.grants)+':'+params();
function load(force=false){
 if(!LIVE||!D.adminPreview.can('analytics'))return;
 const key=requestKey();if(pending===key||(!force&&cacheKey===key))return;
 const n=++serial;pending=key;failure='';
 D.live.api('/admin/analytics?'+params()).then(r=>{if(n!==serial||requestKey()!==key||!D.adminPreview.can('analytics'))return;if(S.analyticsRangeMode==='relative'&&S.analyticsPreset>r.availableDays)S.analyticsPreset=[30,14,7,1].find(n=>n<=r.availableDays)||1;cached=r;cacheKey=requestKey();}).catch(err=>{if(n===serial&&requestKey()===key){failure=err.message;cacheKey=key;cached=null;}}).finally(()=>{if(n===serial){pending='';if(D.route()==='/admin/analytics')D.render();}});
}
function prototypeReport(){
 const source=S.analyticsSource,base=D.analytics.report(365,source),today=date(Date.now()),first=base.first||today,available=base.availableDays||1;
 if(S.analyticsRangeMode==='relative'&&S.analyticsPreset>available)S.analyticsPreset=[30,14,7,1].find(n=>n<=available)||1;let r;if(S.analyticsRangeMode==='relative')r=D.analytics.report(S.analyticsPreset,source);
 else {let start=S.analyticsStart||first,end=S.analyticsRangeMode==='from-start'?today:(S.analyticsEnd||today);start=start<first?first:start>today?today:start;end=end<start?start:end>today?today:end;r=D.analytics.report(365,source,{start,end});}
 return {...r,start:date(r.start),end:date(r.end),first,today,availableDays:available};
}
function metric(label,value,desc,disabled=false){return '<article class="stat-card '+(disabled?'is-disabled':'')+'"><small>'+label+'</small><strong>'+value+'</strong><span class="caption">'+desc+'</span></article>';}
function bars(rows,key,unit){const max=Math.max(1,...rows.map(r=>r[key]||0)),step=Math.max(1,Math.ceil(rows.length/6));return '<div class="analytics-bars analytics-active-chart">'+rows.map((r,i)=>'<div class="analytics-bar-item" tabindex="0" title="'+e(r.label)+'：'+(r[key]||0)+unit+'" aria-label="'+e(r.label)+'：'+(r[key]||0)+unit+'"><strong>'+(r[key]||0)+'</strong><i style="height:'+Math.round((r[key]||0)/max*145)+'px"></i><small>'+(i%step===0||i===rows.length-1?e(r.short):'')+'</small></div>').join('')+'</div>';}
function dashboard(){
 if(!D.adminPreview.can('analytics'))return '<section class="admin-panel admin-no-access"><h1>暂无此模块权限</h1><p>当前账号没有数据看板权限，请联系超级管理员。</p></section>';
 if(LIVE)load();const r=LIVE?(cacheKey===requestKey()?cached:null):prototypeReport();
 const title=D.title('数据看板',LIVE?'查看真实使用情况；时间按北京时间（Asia/Shanghai）统计。':'本地演示统计；匿名会话不等于真实用户。','<span class="pill">'+(LIVE?'服务器真实数据':S.analyticsSource==='sample'?'演示样例数据':'本机体验数据')+'</span>');
 if(!r)return title+'<section class="admin-panel" role="status">'+(failure?e(failure)+' <button class="btn secondary" data-action="analytics-reload">重试加载</button>':'正在加载统计…')+'</section>';
 const relative=S.analyticsRangeMode==='relative',fromStart=S.analyticsRangeMode==='from-start',preset=S.analyticsPreset;
 const available=r.availableDays,start=relative?r.start:(S.analyticsStart||r.start),end=relative||fromStart?r.end:(S.analyticsEnd||r.end);
 const count=name=>r.events.find(x=>x.name===name)?.count||0;
 const features=[['发现与图纸集市',r.summary.views],['图纸详情',r.summary.details],['免费领取',r.summary.claims],['跟拼启动',r.summary.starts],['转图成功',r.summary.converts],['草稿保存',r.summary.drafts??count('draft_save_success')],['图纸提交审核',count('publish_success')],['成品提交审核',count('post_success')]],max=Math.max(1,...features.map(x=>x[1]));
 return title+'<section class="admin-panel analytics-dashboard"><div class="analytics-explainer"><strong>统计口径</strong><span>'+(LIVE?'DAU 按当天发生有效操作的账号去重，同一账号跨设备也只算一人。单纯登录、打开入口页或进入教程不算活跃；未登录访客另计。管理账号操作不计入产品活跃。':'日活跃会话数按匿名会话去重，仅用于原型演示，不能称为真实 DAU。')+'事件次数表示动作发生次数；提交审核不等于审核通过。</span></div>'+
 '<div class="analytics-filters">'+(!LIVE?'<label class="field"><span>数据来源</span><select id="analytics-source">'+[['sample','演示样例'],['local','本机体验'],['all','样例 + 本机']].map(([v,n])=>'<option value="'+v+'" '+(S.analyticsSource===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>':'')+
 '<label class="field"><span>统计范围</span><select id="analytics-range-mode">'+[['relative','快捷周期（从今天往前推，含今天）'],['custom','自定义起止日期'],['from-start','从起始日期至今']].map(([v,n])=>'<option value="'+v+'" '+(S.analyticsRangeMode===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
 '<label class="field"><span>快捷天数</span><select id="analytics-preset" '+(!relative?'disabled':'')+'>'+[1,7,14,30].map(n=>'<option value="'+n+'" '+(preset===n?'selected ':'')+(available<n?'disabled':'')+'>'+(n===1?'今天':n+'天')+(available<n?'（数据不足）':'')+'</option>').join('')+'</select></label>'+
 '<label class="field"><span>开始日期</span><input id="analytics-start" type="date" value="'+e(start)+'" min="'+r.first+'" max="'+e(end)+'" '+(relative?'disabled':'')+'></label>'+
 '<label class="field"><span>结束日期</span><input id="analytics-end" type="date" value="'+e(end)+'" min="'+e(start)+'" max="'+r.today+'" '+(relative||fromStart?'disabled':'')+'></label></div>'+
 '<div class="between wrap"><p class="admin-note">可用范围：'+r.first+' 至 '+r.today+'（'+available+'天）；本次：'+r.start+' 至 '+r.end+'。'+(relative&&available<preset?'所选快捷周期数据不足，当前仅显示已有日期。':'')+'</p>'+(LIVE?'<div class="flex"><button class="btn secondary small" data-action="analytics-reload">更新统计</button>'+(D.adminPreview.can('analytics',true)?'<button class="btn secondary small" data-action="analytics-export">导出汇总 CSV</button>':'')+'</div>':'')+'</div>'+
 '<div class="stat-cards">'+metric(LIVE?'今日活跃用户（DAU）':'区间末日活跃会话（原型）',r.summary.dauToday,LIVE?'今天有有效操作的账号数，与筛选周期独立':'匿名会话，不等于账号人数')+metric(LIVE?'区间活跃用户':'区间活跃会话（原型）',LIVE?r.uniqueUsers:r.uniqueSessions,'所选区间内去重')+metric('平均每日活跃',r.summary.avgDau,LIVE?'每日活跃账号数的平均值':'每日活跃会话数的平均值')+(LIVE?metric('新注册用户',r.summary.registrations,'所选区间内成功注册的账号数'):'')+metric('免费领取',r.summary.claims,'领取成功；重复领取不重复计数')+metric('跟拼启动',r.summary.starts,'新制作项目创建成功次数')+metric('发布提交',r.summary.publishes,'图纸或成品提交审核次数')+metric('付费人数','—','付费功能正在开发',true)+'</div>'+
 '<div class="admin-columns"><section class="admin-panel"><h2>'+(LIVE?'每日活跃用户趋势（DAU）':'日活跃会话趋势（原型）')+'</h2><p class="admin-note">'+(LIVE?'按账号和北京时间日期去重。':'按匿名会话和本机日期去重。')+'可聚焦柱子查看对应日期和值。</p>'+bars(r.daily,'activeUsers',LIVE?'人':'个')+'</section><section class="admin-panel"><h2>功能使用量（次）</h2><div class="analytics-feature-list">'+features.map(([name,n])=>'<div class="analytics-feature-row"><span>'+name+'</span><b>'+n+'</b><i><em style="width:'+Math.round(n/max*100)+'%"></em></i></div>').join('')+'</div></section></div>'+
 (LIVE?'<div class="admin-columns space-top"><section class="admin-panel"><h2>每日活跃访客（未登录）</h2><p class="admin-note">匿名编号每天轮换，同一浏览器当天去重；跨天、跨设备不合并，不能与账号 DAU 相加。</p>'+bars(r.daily,'activeVisitors','个')+'</section><section class="admin-panel"><h2>每日成功登录人数</h2><p class="admin-note">当天按账号去重；登录本身不计入 DAU。</p>'+bars(r.daily,'logins','人')+'</section></div>':'')+
 '<section class="admin-panel space-top"><h2>找图到制作阶段计数</h2><p class="admin-note">各阶段事件次数独立统计，不是同一批用户的严格转化漏斗。</p><div class="analytics-funnel">'+r.funnel.map((x,i)=>'<div><span>'+(i+1)+'. '+e(x.label)+'</span><strong>'+x.count+'</strong></div>').join('')+'</div></section>'+
 '<section class="admin-panel space-top"><div class="between wrap"><h2>事件明细（次）</h2>'+(!LIVE&&D.adminPreview.can('analytics',true)?'<button class="btn ghost" data-action="analytics-clear">清除本机体验数据</button>':'')+'</div><div class="table-scroll"><table class="data-table"><thead><tr><th>事件</th><th>含义</th><th>次数</th></tr></thead><tbody>'+r.events.map(x=>'<tr><td><code>'+e(x.name)+'</code></td><td>'+e(x.label)+'</td><td>'+x.count+'</td></tr>').join('')+'</tbody></table></div></section>'+
 '<details class="space-top"><summary>查看每日数据表</summary><div class="table-scroll"><table class="data-table"><thead><tr><th>日期</th><th>活跃'+(LIVE?'用户':'会话')+'</th>'+(LIVE?'<th>活跃访客</th><th>登录人数</th><th>注册人数</th>':'')+'</tr></thead><tbody>'+r.daily.map(x=>'<tr><td>'+e(x.label)+'</td><td>'+x.activeUsers+'</td>'+(LIVE?'<td>'+x.activeVisitors+'</td><td>'+x.logins+'</td><td>'+x.registrations+'</td>':'')+'</tr>').join('')+'</tbody></table></div></details>'+
 (r.total?'':'<p class="notice space-top">此区间暂无事件。新版本开始采集后才会产生数据，历史操作不会补造。</p>')+'</section>';
}
const extra=D.extraRoute;D.extraRoute=parts=>parts[0]==='admin'&&parts[1]==='analytics'?dashboard():extra?.(parts);
document.addEventListener('change',ev=>{
 const id=ev.target.id;if(!id?.startsWith('analytics-')||D.route()!=='/admin/analytics'||!D.adminPreview.can('analytics'))return;
 const r=LIVE?cached:prototypeReport();
 if(id==='analytics-source'){S.analyticsSource=ev.target.value;S.analyticsStart='';S.analyticsEnd='';}
 if(id==='analytics-range-mode'){S.analyticsRangeMode=ev.target.value;if(r){S.analyticsStart=r.start;S.analyticsEnd=r.end;}}
 if(id==='analytics-preset')S.analyticsPreset=Number(ev.target.value);
 if(id==='analytics-start'){S.analyticsStart=ev.target.value;if(S.analyticsEnd<S.analyticsStart)S.analyticsEnd=S.analyticsStart;}
 if(id==='analytics-end'){S.analyticsEnd=ev.target.value;if(S.analyticsStart>S.analyticsEnd)S.analyticsStart=S.analyticsEnd;}
 cacheKey='';failure='';D.render();
},true);
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-action^="analytics-"]');if(!b)return;ev.preventDefault();ev.stopImmediatePropagation();if(!D.adminPreview.can('analytics')||b.disabled)return;
 const action=b.dataset.action;
 if(action==='analytics-reload'){cacheKey='';load(true);D.render();}
 if(action==='analytics-clear'&&!LIVE&&D.adminPreview.can('analytics',true)){D.analytics.clear();D.render();D.toast('本机体验数据已清除，演示样例仍保留。');}
 if(action==='analytics-export'&&LIVE&&D.adminPreview.can('analytics',true)){
  b.disabled=true;try{const r=await D.live.api('/admin/analytics/export?'+params()),lines=[['统计时区',r.timezone],['开始日期',r.start,'结束日期',r.end],['日期','活跃用户','活跃访客','登录人数','注册人数'],...r.daily.map(x=>[x.date,x.activeUsers,x.activeVisitors,x.logins,x.registrations]),[],['事件','含义','次数'],...r.events.map(x=>[x.name,x.label,x.count])];
   const blob=new Blob(['\ufeff'+lines.map(row=>row.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='豆点统计-'+r.start+'-'+r.end+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(err){D.toast(err.message,'error');}finally{b.disabled=false;}
 }
},true);
D.render();
})();
