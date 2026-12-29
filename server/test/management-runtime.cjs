// 在服务器后端容器内运行。只创建和删除自带随机名称的隔离测试数据库。
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{Pool}=require('pg'),fs=require('node:fs/promises');
const {start}=require('../dist/main'),{Db}=require('../dist/db'),{Identity}=require('../dist/auth');
const suffix=crypto.randomBytes(6).toString('hex'),name='doudian_test_management_'+suffix;
const original=new URL(process.env.DATABASE_URL),adminURL=new URL(original);adminURL.pathname='/postgres';
const admin=new Pool({connectionString:adminURL.toString(),max:1});
let app,checks=0,created=false;
const password='隔离管理验证使用长密码-'+suffix,root={cookie:''},staff={cookie:''},author={cookie:''};
async function api(c,method,url,body,status=200){const r=await fetch('http://127.0.0.1:3196/api'+url,{method,headers:{Cookie:c.cookie,'X-Doudian-Client':'web','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(r.headers.get('set-cookie'))c.cookie=r.headers.get('set-cookie').split(';')[0];const data=await r.json();assert.equal(r.status,status,method+' '+url+' '+JSON.stringify(data));checks++;return data;}
(async()=>{try{
 assert.match(name,/^doudian_test_management_[a-f0-9]{12}$/);
 await admin.query('CREATE DATABASE '+name);created=true;
 const target=new URL(original);target.pathname='/'+name;process.env.DATABASE_URL=target.toString();process.env.SERVE_FRONTEND='false';process.env.PORT='3196';process.env.HOST='127.0.0.1';process.env.PUBLIC_ORIGIN='http://localhost:3196';process.env.UPLOAD_DIR='/tmp/'+name;
 app=await start();const db=app.get(Db),identity=app.get(Identity);
 // 新安装和升级均使用真实迁移，重复 migrate 必须无副作用。
 await db.migrate();await identity.createAdmin('root'+suffix,password);await api(root,'POST','/auth/login',{username:'root'+suffix,password});root.id=(await api(root,'GET','/state')).current;
 for(const [tag,c] of [['staff',staff],['author',author]])c.id=(await api(c,'POST','/auth/register',{username:tag+suffix,name:'测试'+tag,password})).id;
 const grant=async(modules,enter=true)=>{const r=await db.one('SELECT permission_revision FROM users WHERE id=$1',[staff.id]);return api(root,'PUT','/admin/users/'+staff.id+'/permissions',{access:{enter,modules,deleteUsers:false},revision:r.permission_revision,reason:'隔离库授权验证'});};
 const grid={w:2,h:2,palette:['#FF0000'],cells:[0,0,0,0]};
 const draft=await api(author,'POST','/drafts',{title:'私人草稿',grid});
 const ticket=await api(author,'POST','/tickets',{title:'测试客服工单',text:'保存图纸时出现的问题说明'});
 const form={title:'测试免费图',description:'核对真实权限和审核',category:'可爱动物',grid,files:[],source:'原创绘制',sourceDetail:'本人独立绘制的测试图纸',license:'个人使用'};
 const p=await api(author,'POST','/content/pattern',form);
 await grant({support:'read'});let s=await api(staff,'GET','/state');assert.ok(s.tickets.some(t=>t.id===ticket.id));assert.ok(!s.patterns.some(c=>c.id===p.id));assert.equal(s.drafts.length,0);assert.equal(s.messages.length,0);
 await api(staff,'GET','/admin/users',null,403);await api(staff,'PUT','/admin/users/'+staff.id+'/permissions',{reason:'尝试提权',access:{}},403);
 await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'无权客服回复',status:'resolved'},404);
 await grant({support:'manage',content:'read'});await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'已收到并开始处理',status:'working'});
 await api(staff,'POST','/admin/content/'+p.id+'/review',{decision:'approve',reason:'只读不能审核',updated:p.updated},403);
 await grant({content:'manage',reports:'manage',categories:'manage'});await api(staff,'POST','/admin/content/'+p.id+'/review',{decision:'approve',reason:'核对原创通过',updated:p.updated});
 await api(author,'POST','/content/'+p.id+'/claim',{});const project=await api(author,'POST','/projects',{pid:p.id});
 const report=await api(author,'POST','/reports',{target:p.id,reason:'测试举报的原因说明',evidence:'测试举报的证据和来源说明'});
 await grant({reports:'manage'});await api(staff,'POST','/admin/reports/'+report.id,{decision:'offline',reason:'无内容权限不能下架'},403);await api(staff,'POST','/admin/reports/'+report.id,{decision:'keep',reason:'独立核查后维持展示'});
  await grant({categories:'manage'});const category='测试'+suffix.slice(0,8);
 await api(staff,'POST','/admin/categories',{name:category,reason:'新增测试分类'});await api(staff,'PATCH','/admin/categories/'+encodeURIComponent(category),{action:'rename',name:category+'新',reason:'测试分类改名'});await api(staff,'PATCH','/admin/categories/'+encodeURIComponent(category+'新'),{action:'toggle',enabled:false,reason:'测试停用分类'});await api(author,'POST','/content/pattern',{...form,category:category+'新'},400);
 await api(author,'PATCH','/me/preferences',{studioGuideSeen:true});assert.equal((await api(author,'GET','/state')).studioGuideSeen[author.id],true);
 await grant({support:'manage'},false);await api(staff,'POST','/tickets/'+ticket.id+'/replies',{text:'撤销准入后不能回复'},404);
 const u=await db.one('SELECT * FROM users WHERE id=$1',[staff.id]);await api(root,'PATCH','/admin/users/'+staff.id,{action:'sessions',updated:u.updated,reason:'撤销全部会话测试'});assert.equal((await api(staff,'GET','/state')).current,'guest');
 await api(root,'PATCH','/admin/users/'+staff.id,{action:'delete',updated:u.updated,confirmAccount:u.username,reason:'逻辑删除测试'});assert.equal((await db.one('SELECT status FROM users WHERE id=$1',[staff.id])).status,'deleted');
 assert.ok(await db.one('SELECT id FROM drafts WHERE id=$1',[draft.id]));assert.ok(await db.one('SELECT id FROM projects WHERE id=$1',[project.id]));
 await api(root,'PATCH','/admin/users/'+root.id,{action:'suspend',reason:'保护超级管理员',updated:1},403);
 assert.ok((await db.q('SELECT * FROM audit WHERE before_value IS NOT NULL')).length>0);
 const noPage=await fetch('http://127.0.0.1:3196/');assert.equal(noPage.status,404);checks++;
 console.log('真实 PostgreSQL 管理闭环通过，接口断言 '+checks+' 项；后端不再提供前端页面。');
 }finally{if(app)await app.close();if(created){await admin.query('DROP DATABASE '+name+' WITH (FORCE)');await fs.rm('/tmp/'+name,{recursive:true,force:true});}await admin.end();}
})().catch(e=>{console.error(e.message.replace(/postgres:\/\/[^\s]+/g,'[已隐藏连接信息]'));process.exitCode=1});
