import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { Db } from '../src/db';
import { start } from '../src/main';
import { hashPassword } from '../src/auth';

test('真实数据库管理闭环：授权隔离、私有数据、审核、分类、撤销与逻辑删除',{skip:!process.env.TEST_DATABASE_URL},async()=>{
 Object.assign(process.env,await require('../scripts/test-env.cjs').prepareTestDatabase());
 process.env.PORT='3106';process.env.PUBLIC_ORIGIN='http://localhost:3106';process.env.SERVE_FRONTEND='false';
 const app=await start(),db=app.get(Db),suffix=randomBytes(5).toString('hex'),password='管理闭环测试使用安全长密码-'+suffix;
 const root:any={cookie:'',id:''},staff:any={cookie:'',id:''},author:any={cookie:'',id:''};
 async function api(client:any,method:string,url:string,data?:any,status=200){
  const r=await fetch('http://127.0.0.1:3106/api'+url,{method,headers:{'X-Doudian-Client':'web','Content-Type':'application/json',Cookie:client.cookie},...(data?{body:JSON.stringify(data)}:{})});
  if(r.headers.get('set-cookie'))client.cookie=r.headers.get('set-cookie')!.split(';')[0];const b:any=await r.json();assert.equal(r.status,status,method+' '+url+' '+JSON.stringify(b));return b;
 }
 async function grant(modules:any,enter=true,deleteUsers=false){const r=await db.one('SELECT permission_revision FROM users WHERE id=$1',[staff.id]);return api(root,'PUT','/admin/users/'+staff.id+'/permissions',{access:{enter,modules,deleteUsers},revision:r.permission_revision,reason:'测试按账号设置权限'});}
 try{
  for(const [tag,c]of [['root',root],['staff',staff],['author',author]]as const)c.id=(await api(c,'POST','/auth/register',{username:'mg'+tag+suffix,name:'测试'+tag,password})).id;
  // 隔离测试库中的专用超级管理员。生产创建由初始化命令完成。
  await db.q('UPDATE users SET super_admin=false WHERE super_admin=true');await db.q("UPDATE users SET super_admin=true,role='admin' WHERE id=$1",[root.id]);
  const draft=await api(author,'POST','/drafts',{title:'不能被管理员读取的私人草稿',grid:{w:2,h:2,palette:['#FF0000'],cells:[0,0,0,0]}});
  const ticket=await api(author,'POST','/tickets',{title:'真实客服测试',text:'这里是用户提交的问题说明'});
  const p=await api(author,'POST','/content/pattern',{title:'真实管理测试图',description:'用于权限闭环检查',category:'可爱动物',grid:draft.grid,files:[],source:'原创绘制',sourceDetail:'本人手工绘制的测试图纸',license:'个人使用'});
  await grant({support:'read'});
  const state=await api(staff,'GET','/state');assert.ok(state.tickets.some((t:any)=>t.id===ticket.id));assert.ok(!state.patterns.some((c:any)=>c.id===p.id));assert.equal(state.drafts.length,0);assert.equal(state.projects.length,0);assert.equal(state.messages.length,0);
  await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'越权客服回复',status:'resolved'},404);
  await api(staff,'GET','/admin/users',undefined,403);
  await api(staff,'PUT','/admin/users/'+staff.id+'/permissions',{access:{enter:true,deleteUsers:true,modules:{users:'manage'}},reason:'尝试自己提权'},403);
  await grant({support:'manage',content:'read'});
  await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'已收到并开始处理',status:'working'});
  await api(staff,'POST','/admin/content/'+p.id+'/review',{decision:'approve',reason:'只读不能审核',updated:p.updated},403);
  await grant({content:'manage',reports:'manage',categories:'manage'});
  await api(staff,'POST','/admin/content/'+p.id+'/review',{decision:'approve',reason:'核对来源通过',updated:p.updated});
  const report=await api(author,'POST','/reports',{target:p.id,reason:'测试举报原因说明',evidence:'测试举报的证据来源说明'});
  await grant({reports:'manage'});
  await api(staff,'POST','/admin/reports/'+report.id,{decision:'offline',reason:'无内容管理不可下架'},403);
  await api(staff,'POST','/admin/reports/'+report.id,{decision:'keep',reason:'独立核查后维持展示'});
  await grant({categories:'manage'});
  const name='测试'+suffix.slice(0,8);
  await api(staff,'POST','/admin/categories',{name,reason:'创建测试分类'});
  await api(staff,'PATCH','/admin/categories/'+encodeURIComponent(name),{action:'toggle',enabled:false,reason:'测试停用分类'});
  await api(author,'POST','/content/pattern',{...p,category:name},400);
  await api(author,'PATCH','/me/preferences',{studioGuideSeen:true});assert.equal((await api(author,'GET','/state')).studioGuideSeen[author.id],true);
  await grant({support:'manage'},false);
  await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'撤销后不能回复'},404);
  const row=await db.one('SELECT * FROM users WHERE id=$1',[staff.id]);
  await api(root,'PATCH','/admin/users/'+staff.id,{action:'sessions',updated:row.updated,reason:'撤销全部会话'});assert.equal((await api(staff,'GET','/state')).current,'guest');
  await api(root,'PATCH','/admin/users/'+staff.id,{action:'delete',updated:row.updated,confirmAccount:row.username,reason:'测试逻辑删除'});
  assert.equal((await db.one('SELECT status FROM users WHERE id=$1',[staff.id])).status,'deleted');
  assert.ok(await db.one('SELECT id FROM drafts WHERE id=$1',[draft.id]));
  assert.ok((await db.q('SELECT * FROM audit WHERE actor=$1 AND before_value IS NOT NULL',[root.id])).length>0);
  console.log('真实管理闭环全部通过');
 }finally{await app.close();}
});
