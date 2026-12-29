import { Db } from './db';
import { Content } from './content';
import { can, canEnter, requirePermission, requireSuper, superAdmin, modules } from './permissions';
import { id, now, object, reject, text } from './util';

/** 所有管理操作在服务端核验；前端隐藏按钮仅用于提示。 */
export class Management {
  constructor(readonly db: Db, readonly content: Content) {}
  async log(u: any, type: string, target: string, before: any, after: any, reason: string) {
    await this.db.q('INSERT INTO audit(id,actor,type,target,detail,created,before_value,after_value) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [id('a_'),u.id,type,target,reason,now(),JSON.stringify(before),JSON.stringify(after)]);
  }
  async account(u: any, uid: string, b: any) {
    requirePermission(u,'users',true);
    const reason=text(b.reason,2,500,'操作原因'), action=text(b.action,1,30);
    if (!['suspend','restore','delete','sessions'].includes(action)) return reject(400,'账号操作无效');
    return this.db.tx(async()=>{
      const target=await this.db.one('SELECT * FROM users WHERE id=$1 FOR UPDATE',[uid]);
      if(!target) return reject(404,'账号不存在');
      if(uid===u.id||target.super_admin)return reject(403,'不能处理自己或超级管理员');
      if(!superAdmin(u)&&(target.role==='admin'||target.admin_access?.enter))return reject(403,'只能管理普通账号');
      if(target.status==='deleted')return reject(409,'该账号已删除');
      if(b.updated!==target.updated)return reject(409,'账号已被更新，请刷新后重试','REVISION_CONFLICT');
      let status=target.status;
      if(action==='delete'){
        if(!superAdmin(u)&&u.admin_access?.deleteUsers!==true)return reject(403,'没有删除账号的附加权限');
        if(b.confirmAccount!==target.username)return reject(400,'确认账号不一致');
        status='deleted';
        await this.db.q("UPDATE users SET status='deleted',admin_access='{}',permission_revision=permission_revision+1,name='已注销用户',initial='销',bio='',updated=$2 WHERE id=$1",[uid,now()]);
      }else if(action!=='sessions'){
        status=action==='suspend'?'suspended':'active';
        await this.db.q('UPDATE users SET status=$2,updated=$3 WHERE id=$1',[uid,status,now()]);
      }
      await this.db.q('DELETE FROM sessions WHERE user_id=$1',[uid]);
      await this.log(u,{suspend:'停用账号',restore:'恢复账号',delete:'逻辑删除账号',sessions:'撤销登录会话'}[action]!,target.username,target.status,action==='sessions'?'全部会话已撤销':status,reason);
      return {ok:true};
    });
  }
  async permissions(u: any, uid: string, b: any) {
    requireSuper(u); const reason=text(b.reason,2,500,'调整原因'), access=object(b.access);
    if(typeof access.enter!=='boolean'||typeof access.deleteUsers!=='boolean')return reject(400,'权限格式无效');
    const input=object(access.modules), safe:any={enter:access.enter,deleteUsers:access.deleteUsers,modules:{}};
    if(Object.keys(input).some(k=>!modules.includes(k as any)))return reject(400,'存在未知管理模块');
    for(const m of modules){const level=input[m]||'none';if(!['none','read',...(m==='audit'?[]:['manage'])].includes(level))return reject(400,'权限级别无效');safe.modules[m]=level;}
    return this.db.tx(async()=>{
      const target=await this.db.one('SELECT * FROM users WHERE id=$1 FOR UPDATE',[uid]);
      if(!target)return reject(404,'账号不存在');
      if(target.super_admin||target.status==='deleted'||target.id===u.id)return reject(403,'该账号不能调整权限');
      if(b.revision!==target.permission_revision)return reject(409,'权限已被修改，请刷新后重试','REVISION_CONFLICT');
      await this.db.q('UPDATE users SET admin_access=$2,permission_revision=permission_revision+1,updated=$3 WHERE id=$1',[uid,safe,now()]);
      await this.log(u,'调整账号权限',target.username,target.admin_access,safe,reason);
      return {ok:true};
    });
  }
  async reopen(u:any,cid:string,b:any){
    requirePermission(u,'content',true);const reason=text(b.reason,2,500);
    return this.db.tx(async()=>{
      const c=await this.db.one('SELECT * FROM contents WHERE id=$1 FOR UPDATE',[cid]);
      if(!c)return reject(404,'内容不存在');
      if(c.updated!==b.updated)return reject(409,'内容已更新，请刷新后重试');
      if(c.status!=='rejected')return reject(409,'只有未通过的内容可以重新审核');
      await this.db.q("UPDATE contents SET status='pending',updated=$2 WHERE id=$1",[cid,now()]);
      await this.log(u,'重新审核',cid,c.status,'pending',reason);return {ok:true};
    });
  }
  async category(u:any,name:string|undefined,b:any){
    requirePermission(u,'categories',true);const reason=text(b.reason,2,500);
    return this.db.tx(async()=>{
      // 分类改名和排序串行，保证多个管理员同时操作时的一致性。
      await this.db.q('LOCK TABLE categories IN EXCLUSIVE MODE');
      if(!name){
        const next=text(b.name,1,12,'分类名称');
        if(await this.db.one('SELECT name FROM categories WHERE name=$1',[next]))return reject(409,'已存在同名分类');
        await this.db.q('INSERT INTO categories(name,position) VALUES($1,(SELECT COALESCE(max(position),0)+1 FROM categories))',[next]);
        await this.log(u,'新增分类',next,null,next,reason);return {ok:true};
      }
      const c=await this.db.one('SELECT * FROM categories WHERE name=$1',[name]);if(!c)return reject(404,'分类不存在');
      if(b.action==='rename'){
        const next=text(b.name,1,12,'分类名称');if(next===name)return {ok:true};
        if(await this.db.one('SELECT name FROM categories WHERE name=$1',[next]))return reject(409,'已存在同名分类');
        await this.db.q('UPDATE categories SET name=$2 WHERE name=$1',[name,next]);
        // 只更改分类标签；历史领取和制作快照保持原样。
        await this.db.q("UPDATE contents SET category=CASE WHEN category=$1 THEN $2 ELSE category END,data=CASE WHEN data->>'category'=$1 THEN jsonb_set(data,'{category}',to_jsonb($2::text)) ELSE data END,pending_data=CASE WHEN pending_data->>'category'=$1 THEN jsonb_set(pending_data,'{category}',to_jsonb($2::text)) ELSE pending_data END,updated=$3 WHERE category=$1 OR pending_data->>'category'=$1",[name,next,now()]);
      }else if(b.action==='toggle'){
        if(typeof b.enabled!=='boolean')return reject(400,'分类状态无效');
        await this.db.q('UPDATE categories SET enabled=$2 WHERE name=$1',[name,b.enabled]);
      }else if(b.action==='up'){
        const prev=await this.db.one('SELECT * FROM categories WHERE position<$1 ORDER BY position DESC LIMIT 1',[c.position]);
        if(prev){await this.db.q('UPDATE categories SET position=$2 WHERE name=$1',[name,prev.position]);await this.db.q('UPDATE categories SET position=$2 WHERE name=$1',[prev.name,c.position]);}
      }else return reject(400,'分类操作无效');
      const after=await this.db.one('SELECT * FROM categories WHERE name=$1',[b.action==='rename'?b.name:name]);
      await this.log(u,'分类管理:'+b.action,name,c,after,reason);return {ok:true};
    });
  }
  async summary(u:any){
    if(!canEnter(u))return {grants:{},logs:[],categoryStates:{},sessionEvents:{}};
    const grants:any={[u.id]:{...u.admin_access,revision:u.permission_revision}},users:any={};
    if(can(u,'users'))for(const v of await this.db.q('SELECT id,username,name,initial,bio,color,role,status,created,updated,super_admin,admin_access,permission_revision FROM users ORDER BY created DESC LIMIT 1000')){
      users[v.id]={id:v.id,name:v.name,initial:v.initial,color:v.color,bio:v.bio,username:v.username,status:v.status,role:v.role,created:v.created,updated:v.updated,superAdmin:v.super_admin};
      grants[v.id]={...v.admin_access,revision:v.permission_revision};
    }
    const logs=can(u,'audit')?(await this.db.q('SELECT * FROM audit ORDER BY created DESC LIMIT 500')).map(l=>({id:l.id,actor:l.actor,type:l.type,target:l.target,reason:l.detail,time:l.created,before:typeof l.before_value==='string'?l.before_value:JSON.stringify(l.before_value??''),after:typeof l.after_value==='string'?l.after_value:JSON.stringify(l.after_value??'')})):[];
    return {grants,users,logs,sessionEvents:{},categoryStates:{}};
  }
}
