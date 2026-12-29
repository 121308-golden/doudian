import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import { start } from '../src/main';
import { Db } from '../src/db';
import { Identity } from '../src/auth';
import { dateKey } from '../src/analytics';

test('真实统计：白名单、去重、服务端成功、活跃口径、日期边界、权限和私信隔离',async()=>{
  const env=await require('../scripts/test-env.cjs').prepareTestDatabase();
  const suffix=randomBytes(5).toString('hex'),name='doudian_test_analytics_'+suffix;
  const url=new URL(env.DATABASE_URL),adminURL=new URL(url);adminURL.pathname='/postgres';
  const maintenance=new Pool({connectionString:adminURL.toString(),max:1});let app:any;
  await maintenance.query('CREATE DATABASE '+name);url.pathname='/'+name;
  Object.assign(process.env,env,{DATABASE_URL:url.toString(),PORT:'3118',HOST:'127.0.0.1',PUBLIC_ORIGIN:'http://localhost:3118',SERVE_FRONTEND:'false'});
  type Client={cookies:Map<string,string>,id?:string};
  const client=():Client=>({cookies:new Map()}),root=client(),staff=client(),a=client(),b=client(),idle=client(),guest=client();
  const password='统计测试专用长密码-'+suffix;
  let checks=0;
  async function api(c:Client,method:string,path:string,data?:any,status=200){
    const r=await fetch('http://127.0.0.1:3118/api'+path,{method,headers:{'X-Doudian-Client':'web','Content-Type':'application/json',Cookie:[...c.cookies].map(([k,v])=>k+'='+v).join('; ')},...(data===undefined?{}:{body:JSON.stringify(data)})});
    for(const cookie of r.headers.getSetCookie()){const [key,...value]=cookie.split(';')[0].split('=');c.cookies.set(key,value.join('='));}
    const body:any=await r.json();assert.equal(r.status,status,method+' '+path+' '+JSON.stringify(body));checks++;return body;
  }
  const batch=(event:string,id=randomUUID())=>({events:[{event,id}]});
  const count=(r:any,event:string)=>r.events.find((e:any)=>e.name===event)?.count||0;
  try{
    app=await start();const db:Db=app.get(Db);await db.migrate();
    await app.get(Identity).createAdmin('analyticsroot'+suffix,password);
    root.id=(await api(root,'POST','/auth/login',{username:'analyticsroot'+suffix,password})).id;
    for(const [tag,c]of [['author',a],['peer',b],['idle',idle],['staff',staff]]as const)c.id=(await api(c,'POST','/auth/register',{username:tag+suffix,name:'统计测试'+tag,password})).id;
    let r=await api(root,'GET','/admin/analytics');assert.equal(r.availableDays,1);assert.equal(r.start,r.end);assert.equal(r.daily.length,1);assert.equal(r.summary.dauToday,0);
    await api(idle,'POST','/auth/login',{username:'idle'+suffix,password});await api(idle,'POST','/auth/login',{username:'idle'+suffix,password});
    await api(root,'POST','/analytics/events',batch('pattern_open'));assert.equal((await api(root,'GET','/admin/analytics')).summary.dauToday,0,'管理员测试不计活跃');
    const evt=batch('pattern_open');await api(guest,'POST','/analytics/events',evt);await api(guest,'POST','/analytics/events',evt);
    await api(a,'POST','/analytics/events',batch('pattern_open'));await api(a,'POST','/analytics/events',batch('pattern_open'));
    await api(a,'POST','/analytics/events',batch('message_send_success'),400);
    await api(a,'POST','/analytics/events',{events:[{event:'pattern_open',id:randomUUID(),text:'不能采集的私信正文'}]},400);
    await api(a,'POST','/analytics/events',{events:[{event:'pattern_open',id:randomUUID(),time:0}]},400);
    const draft=await api(a,'POST','/drafts',{title:'统计隔离图',grid:{w:2,h:2,palette:['#FF0000'],cells:[0,0,0,0]}});
    await api(a,'POST','/drafts',{title:'无效图纸',grid:{w:2,h:2,palette:['#FF0000'],cells:[8]}},400);
    const form={title:'统计隔离图',description:'用于统计验证的图纸',category:'可爱动物',grid:draft.grid,files:[],source:'原创绘制',sourceDetail:'本人独立手绘的测试内容',license:'个人使用'};
    const pattern=await api(a,'POST','/content/pattern',form);
    await api(root,'POST','/admin/content/'+pattern.id+'/review',{decision:'approve',reason:'隔离测试审核通过',updated:pattern.updated});
    await api(a,'POST','/content/'+pattern.id+'/claim',{});await api(a,'POST','/content/'+pattern.id+'/claim',{});
    await api(a,'POST','/projects',{pid:pattern.id});
    const conversation=await api(a,'POST','/conversations',{peer:b.id});await api(a,'POST','/conversations',{peer:b.id});
    await api(a,'POST','/conversations/'+conversation.id+'/messages',{text:'不应出现在统计内的私信正文'});
    await api(a,'POST','/conversations/'+conversation.id+'/messages',{text:'不能发送的第二条消息'},403);
    assert.equal((await api(idle,'GET','/messages')).messages.length,0);
    assert.equal((await api(b,'GET','/messages')).messages.length,1);
    await api(a,'PUT','/relations/like/'+pattern.id,{active:true});await api(a,'PUT','/relations/like/'+pattern.id,{active:true});
    r=await api(root,'GET','/admin/analytics');
    assert.equal(r.summary.dauToday,1);assert.equal(r.uniqueUsers,1);assert.equal(r.daily[0].activeVisitors,1);assert.equal(r.daily[0].logins,1);
    for(const event of ['draft_save_success','publish_success','pattern_claim','project_start','conversation_start','message_send_success','like','review_approve'])assert.equal(count(r,event),1,event);
    assert.equal(count(r,'pattern_open'),3);assert.ok(count(r,'api_failure')>=1);
    assert.ok(!JSON.stringify(r).includes('不应出现在统计内'));assert.ok(!JSON.stringify(r).includes(a.id!));
    await api(a,'GET','/admin/analytics',undefined,403);
    const grant=async(level:string)=>{const row=await db.one('SELECT permission_revision FROM users WHERE id=$1',[staff.id]);await api(root,'PUT','/admin/users/'+staff.id+'/permissions',{revision:row.permission_revision,reason:'验证独立统计权限',access:{enter:true,deleteUsers:false,modules:{analytics:level}}});};
    await grant('read');await api(staff,'GET','/admin/analytics');await api(staff,'GET','/admin/analytics/export',undefined,403);
    await grant('manage');await api(staff,'GET','/admin/analytics/export');assert.ok(await db.one("SELECT id FROM audit WHERE actor=$1 AND type='导出统计汇总'",[staff.id]));
    await grant('none');await api(staff,'GET','/admin/analytics',undefined,403);
    const today=dateKey(Date.now()),old=Date.now()-40*86400000;await db.q('UPDATE analytics_config SET started_at=$1',[old]);
    const boundary=Date.parse(today+'T00:00:00+08:00');
    await db.q('INSERT INTO analytics_events(id,event,created,actor) VALUES($1,$2,$3,$4),($5,$2,$6,$4)',[randomUUID(),'pattern_open',boundary-1,b.id,randomUUID(),boundary]);
    r=await api(root,'GET','/admin/analytics?mode=relative&days=7');assert.equal(r.daily.length,7);assert.equal(r.daily.at(-1).activeUsers,2);assert.equal(r.daily.at(-2).activeUsers,1);
    const yesterday=dateKey(boundary-1);r=await api(root,'GET','/admin/analytics?mode=custom&start='+yesterday+'&end='+yesterday);assert.equal(r.daily.length,1);assert.equal(r.daily[0].activeUsers,1);assert.equal(r.summary.dauToday,2,'今日DAU不随历史筛选改变');
    r=await api(root,'GET','/admin/analytics?mode=from-start&start='+yesterday);assert.equal(r.daily.length,2);
    await api(root,'GET','/admin/analytics?mode=custom&start='+today+'&end='+yesterday,undefined,400);
    await api(root,'GET','/admin/analytics?mode=custom&start=2026-02-31&end='+today,undefined,400);
    await api(root,'GET','/admin/analytics?mode=custom&start=2000-01-01&end='+today,undefined,400);
    assert.equal(await db.one('SELECT id FROM analytics_events WHERE id=$1',['client:'+evt.events[0].id]).then(x=>!!x),true);
    console.log('真实统计与私信隔离验证通过，接口断言 '+checks+' 项。');
  }finally{if(app)await app.close();await maintenance.query('DROP DATABASE '+name+' WITH (FORCE)');await maintenance.end();}
});
