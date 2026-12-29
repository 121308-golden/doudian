import { randomUUID } from 'node:crypto';
import { Db } from './db';
import { canEnter, requirePermission } from './permissions';
import { reject } from './util';

export const eventLabels: Record<string,string> = {
  page_discover:'打开发现页',page_patterns:'打开图纸集市',pattern_open:'打开图纸详情',post_open:'打开成品详情',
  search_submit:'提交搜索',studio_open:'进入创作台',convert_attempt:'尝试转图',studio_convert_success:'转图成功',
  publish_attempt:'尝试提交图纸',post_attempt:'尝试提交成品',tutorial_skip:'跳过引导',tutorial_complete:'完成引导',tutorial_reopen:'重看引导',
  pattern_claim:'免费领取成功',project_start:'创建跟拼成功',draft_save_success:'保存草稿成功',publish_success:'图纸提交审核',
  post_success:'成品提交审核',like:'点赞成功',follow:'关注成功',favorite:'收藏成功',conversation_start:'新建私信会话',
  message_send_success:'私信发送成功',report_submit_success:'举报提交成功',ticket_submit_success:'工单提交成功',
  login_success:'登录成功',register_success:'注册成功',review_approve:'审核通过',review_reject:'审核未通过',api_failure:'关键接口失败'
};
const clientEvents = new Set(['page_discover','page_patterns','pattern_open','post_open','search_submit','studio_open','convert_attempt','studio_convert_success','publish_attempt','post_attempt','tutorial_skip','tutorial_complete','tutorial_reopen']);
const activeEvents = ['pattern_open','post_open','search_submit','pattern_claim','project_start','studio_convert_success','draft_save_success','publish_success','post_success','like','follow','favorite','conversation_start','message_send_success','report_submit_success','ticket_submit_success'];
const DAY=86400000, OFFSET=8*3600000;
export const dateKey=(ms:number)=>new Date(ms+OFFSET).toISOString().slice(0,10);
const midnight=(date:string)=>Date.parse(date+'T00:00:00+08:00');
export class Analytics {
  private lastCleanup=0;
  constructor(readonly db:Db){}
  async save(event:string,u:any,visitor:string,id:string=randomUUID(),created=Date.now(),includeAdmin=false){
    if(!eventLabels[event]||(!includeAdmin&&canEnter(u)))return;
    await this.db.q('INSERT INTO analytics_events(id,event,created,actor,visitor) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[id,event,created,u?.id||null,visitor||null]);
    if(Date.now()-this.lastCleanup>3600000){this.lastCleanup=Date.now();await this.db.q('DELETE FROM analytics_events WHERE created<$1',[Date.now()-365*DAY]);}
  }
  // 统计写入失败不改变已经完成的业务响应。
  async safe(event:string,u:any,visitor:string,id?:string,includeAdmin=false){try{await this.save(event,u,visitor,id,Date.now(),includeAdmin);}catch{console.error('统计事件保存失败');}}
  async ingest(u:any,visitor:string,b:any){
    if(!b||Object.keys(b).some(k=>k!=='events')||!Array.isArray(b.events)||b.events.length<1||b.events.length>20)return reject(400,'统计批次无效');
    for(const e of b.events){
      if(!e||typeof e!=='object'||Object.keys(e).some(k=>!['id','event'].includes(k))||!clientEvents.has(e.event)||typeof e.id!=='string'||!/^([a-f0-9]{8}-){1}[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(e.id))return reject(400,'统计事件无效');
    }
    await this.db.tx(async()=>{for(const e of b.events)await this.save(e.event,u,visitor,'client:'+e.id);});
    return {ok:true};
  }
  async report(u:any,q:any){
    requirePermission(u,'analytics');
    const today=dateKey(Date.now()),cfg=await this.db.one('SELECT started_at FROM analytics_config WHERE singleton=true');
    const first=dateKey(Math.max(cfg.started_at,midnight(today)-364*DAY));
    const availableDays=Math.floor((midnight(today)-midnight(first))/DAY)+1;
    const mode=q.mode||'relative',days=Number(q.days||14);
    if(!['relative','custom','from-start'].includes(mode)||!Number.isInteger(days)||![1,7,14,30].includes(days))return reject(400,'统计周期无效');
    let start:string,end:string;
    if(mode==='relative'){const n=[30,14,7,1].find(n=>n<=days&&n<=availableDays)||1;end=today;start=dateKey(midnight(today)-(n-1)*DAY);}
    else {start=q.start||first;end=mode==='from-start'?today:(q.end||today);}
    const valid=(s:any)=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(midnight(s))&&dateKey(midnight(s))===s;
    if(!valid(start)||!valid(end)||start<first||end>today||end<start)return reject(400,'请选择可用范围内的起止日期');
    const from=midnight(start),until=midnight(end)+DAY;
    const [rows,events,totals,todayRow]=await Promise.all([
      this.db.q(`SELECT to_char(to_timestamp(created/1000.0) AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD') date,
        count(*)::int count,count(DISTINCT actor) FILTER(WHERE event=ANY($3::text[]))::int "activeUsers",
        count(DISTINCT visitor) FILTER(WHERE actor IS NULL AND event=ANY($3::text[]))::int "activeVisitors",
        count(DISTINCT actor) FILTER(WHERE event='login_success')::int logins,
        count(DISTINCT actor) FILTER(WHERE event='register_success')::int registrations
        FROM analytics_events WHERE created>=$1 AND created<$2 GROUP BY 1 ORDER BY 1`,[from,until,activeEvents]),
      this.db.q('SELECT event name,count(*)::int count FROM analytics_events WHERE created>=$1 AND created<$2 GROUP BY event ORDER BY count(*) DESC',[from,until]),
      this.db.one('SELECT count(DISTINCT actor) FILTER(WHERE event=ANY($3::text[]))::int users FROM analytics_events WHERE created>=$1 AND created<$2',[from,until,activeEvents]),
      this.db.one('SELECT count(DISTINCT actor) FILTER(WHERE event=ANY($2::text[]))::int users FROM analytics_events WHERE created>=$1',[midnight(today),activeEvents])
    ]);
    const map=new Map(rows.map(r=>[r.date,r])),daily=[];
    for(let t=from;t<until;t+=DAY){const date=dateKey(t);daily.push({date,short:date.slice(5).replace('-','/'),label:date,...(map.get(date)||{count:0,activeUsers:0,activeVisitors:0,logins:0,registrations:0})});}
    const counts=Object.fromEntries(events.map(r=>[r.name,r.count])),count=(...names:string[])=>names.reduce((s,n)=>s+(counts[n]||0),0);
    return {source:'server',timezone:'Asia/Shanghai',first,today,availableDays,start,end,daily,
      total:count(...Object.keys(counts)),uniqueUsers:totals.users,
      summary:{dauToday:todayRow.users,avgDau:Math.round(daily.reduce((s,r)=>s+r.activeUsers,0)/daily.length*10)/10,views:count('page_discover','page_patterns'),details:count('pattern_open'),claims:count('pattern_claim'),starts:count('project_start'),converts:count('studio_convert_success'),drafts:count('draft_save_success'),publishes:count('publish_success','post_success'),logins:daily.reduce((s,r)=>s+r.logins,0),registrations:count('register_success')},
      funnel:[['打开图纸集市','page_patterns'],['打开图纸详情','pattern_open'],['领取免费图纸','pattern_claim'],['开始跟拼','project_start']].map(([label,event])=>({label,event,count:count(event)})),
      events:events.map(r=>({...r,label:eventLabels[r.name]||r.name}))};
  }
}
