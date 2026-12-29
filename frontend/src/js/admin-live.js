/* 管理界面真实服务适配：共用已确认的界面，操作结果始终以服务端为准。 */
(()=>{'use strict';if(!window.DOUDIAN_LIVE)return;
const D=DD,api=(...args)=>D.live.api(...args),item=id=>[...D.state.patterns,...D.state.posts].find(p=>p.id===id);
async function done(message){D.close();await D.live.refresh();D.toast(message);}
async function submit(f,fd){
 const v=k=>String(fd.get(k)||'').trim(),reason=v('reason'),id=f.dataset.id,uid=f.dataset.uid;
 if(f.id==='admin-permissions-form'){
  const access={enter:f.elements.enter.checked,modules:{},deleteUsers:f.elements.deleteUsers.checked};
  for(const row of f.querySelectorAll('[data-module]'))access.modules[row.dataset.module]=row.checked?f.querySelector('[data-level="'+row.dataset.module+'"]').value:'none';
  await api('/admin/users/'+uid+'/permissions','PUT',{access,reason,revision:D.state.adminPreview.grants[uid]?.revision});
 }else if(f.id==='admin-user-action-form')await api('/admin/users/'+uid,'PATCH',{action:f.dataset.kind,reason,confirmAccount:v('confirmAccount'),updated:D.state.users[uid]?.updated});
 else if(f.id==='admin-content-action-form'){
  const p=item(id);if(!p)throw Error('内容已变化，请刷新');const kind=f.dataset.kind;
  if(['approve','reject'].includes(kind))await api('/admin/content/'+id+'/review','POST',{decision:kind,reason,updated:p.updated});
  else if(kind==='reopen')await api('/admin/content/'+id+'/reopen','POST',{reason,updated:p.updated});
  else await api('/admin/content/'+id+'/status','POST',{status:kind==='restore'?'published':kind,reason,updated:p.updated});
 }else if(f.id==='admin-ticket-form')await api('/tickets/'+id+'/replies','POST',{text:v('text'),status:v('status'),updated:D.state.tickets.find(t=>t.id===id)?.updated});
 else if(f.id==='admin-report-form')await api('/admin/reports/'+id,'POST',{decision:v('decision'),reason});
 else if(f.id==='admin-category-form'){
  const original=f.dataset.original;await api('/admin/categories'+(original?'/'+encodeURIComponent(original):''),original?'PATCH':'POST',{action:'rename',name:v('categoryName'),reason});
 }else throw Error('真实网站不提供重置或切换演示身份');
 await done('操作已保存至服务器');
}
function categoryAction(el){
 const name=el.dataset.id,up=el.dataset.action==='admin-category-up',enabled=D.state.adminPreview.categoryStates[name]==='disabled';
 D.reason(up?'上移分类':enabled?'启用分类':'停用分类','填写调整原因，已有作品及历史领取记录保留。',async reason=>{
  await api('/admin/categories/'+encodeURIComponent(name),'PATCH',{action:up?'up':'toggle',enabled,reason});await done('分类已更新');
 });
}
D.managementLive={submit,categoryAction};
})();
