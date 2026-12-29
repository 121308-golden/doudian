import { Injectable } from '@nestjs/common';
import { Db } from './db';
import { Identity } from './auth';
import { Content } from './content';
import { Making } from './making';
import { object, text, reject, now } from './util';
import { can } from './permissions';
import { Management } from './management';

@Injectable()
export class State {
  constructor(readonly db: Db, readonly identity: Identity, readonly content: Content, readonly making: Making) {}
  async read(u: any, query = '') {
    const uid = u?.id || 'guest', admin = can(u,'content');
    const users: any = { guest: { id: 'guest', name: '游客', initial: '客', color: '#DDD', bio: '', creator: false } };
    for (const user of await this.db.q("SELECT id,name,bio,color,initial FROM users WHERE status='active' ORDER BY created DESC LIMIT 1000")) users[user.id] = this.identity.publicUser(user);
    if(u)users[uid]=this.identity.publicUser(u,true);
    const contents = await this.db.q("SELECT * FROM contents WHERE (status IN ('published','changes') AND ($3='' OR title ILIKE $4 OR category ILIKE $4 OR data->>'description' ILIKE $4 OR data->>'body' ILIKE $4)) OR (owner=$1 AND status<>'deleted') OR ($2 AND status<>'deleted') ORDER BY created DESC LIMIT 150", [uid, admin, query, '%' + query.replace(/[\\%_]/g, '\\$&') + '%']);
    const s: any = { schema: 1, communityRevision: 3, current: uid, users, patterns: [], posts: [], comments: [], projects: [], drafts: [], grants: [], orders: [], cases: [], notifications: [], messages: [], conversations: [], history: [], audit: [], settlements: [], postDrafts: [], tickets: [], customPalettes: [], security: {}, settings: {}, likes: {}, favorites: {}, follows: {}, blocked: {}, hiddenContent: {}, mutedAuthors: {}, materialInventory: {}, likeCounts: {}, config: { maxImageMB: 20, maxFiles: 10, maxFileMB: 20, live: true, paid: false }, categories: (await this.db.q('SELECT name FROM categories ORDER BY name')).map(r => r.name) };
    for (const c of contents) s[c.kind === 'post' ? 'posts' : 'patterns'].push(this.content.dto(c, admin || c.owner === uid));
    const visibleIds = contents.filter(c => ['published', 'changes'].includes(c.status) || admin || c.owner === uid).map(c => c.id);
    s.comments = (await this.db.q('SELECT * FROM comments WHERE target=ANY($1::text[]) ORDER BY created DESC LIMIT 1000', [visibleIds])).map(c => ({ id: c.id, uid: c.owner, target: c.target, parent: c.parent_id, text: c.text, created: c.created }));
    for (const r of await this.db.q("SELECT target,count(*)::int n FROM relations WHERE kind='like' AND target=ANY($1::text[]) GROUP BY target", [visibleIds])) s.likeCounts[r.target] = r.n;
    if (!u) return s;
    const own = await this.db.one('SELECT preferences,private_data FROM users WHERE id=$1', [uid]);
    const management=await new Management(this.db,this.content).summary(u);
    Object.assign(s.users,management.users||{});delete management.users;
    // 列表里的安全账号资料不覆盖当前登录身份的准入信息。
    s.users[uid]={...s.users[uid],...this.identity.publicUser(u,true)};
    s.adminPreview=management;
    const categories=await this.db.q('SELECT * FROM categories ORDER BY position,name');
    s.categories=categories.map(c=>c.name);s.adminPreview.categoryStates=Object.fromEntries(categories.map(c=>[c.name,c.enabled?'active':'disabled']));
    s.studioGuideSeen={[uid]:own.preferences.studioGuideSeen===true};
    s.settings[uid] = { history: true, notifications: true, dm: 'all', grid: true, opacity: 25, ...own.preferences };
    s.materialInventory[uid] = own.private_data.materialInventory || {};
    s.customPalettes = own.private_data.customPalettes || [];
    s.postDrafts = (own.private_data.postDrafts || []).map((d: any) => ({ ...d, uid }));
    s.history = s.settings[uid].history ? (own.private_data.history || []).map((h: any) => ({ ...h, uid })) : [];
    const maps: any = { like: 'likes', favorite: 'favorites', follow: 'follows', block: 'blocked', mute: 'mutedAuthors', hide: 'hiddenContent' };
    for (const k of Object.values(maps) as string[]) s[k][uid] = [];
    for (const r of await this.db.q('SELECT kind,target FROM relations WHERE owner=$1', [uid])) s[maps[r.kind]][uid].push(r.kind === 'hide' ? { id: r.target, kind: contents.find(c => c.id === r.target)?.kind || 'pattern' } : r.target);
    s.drafts = (await this.db.q('SELECT * FROM drafts WHERE owner=$1 ORDER BY updated DESC', [uid])).map(r => this.making.dto(r));
    s.projects = (await this.db.q('SELECT * FROM projects WHERE owner=$1 ORDER BY updated DESC', [uid])).map(r => this.making.dto(r));
    s.grants = (await this.db.q('SELECT * FROM library WHERE owner=$1', [uid])).map(r => ({ id: r.id, uid, pid: r.pattern_id, version: r.snapshot.version, active: true, source: 'free', snapshot: r.snapshot }));
    const restricted = new Set((await this.db.q("SELECT id FROM contents WHERE status='restricted' AND owner<>$1", [uid])).map(c=>c.id));
    if(!admin){
      for(const g of s.grants)if(restricted.has(g.pid))g.snapshot={...g.snapshot,grid:null,files:[],cover:'',status:'restricted'};
      for(const j of s.projects)if(restricted.has(j.pid)){j.grid=null;j.files=[];j.cover='';j.done=[];}
    }
    // 已领取的下架图纸仍能通过个人图纸库阅读；不把它重新放回公开信息流。
    for (const g of s.grants) if (!s.patterns.some((p: any) => p.id === g.pid)) { const status = await this.db.one('SELECT status FROM contents WHERE id=$1', [g.pid]); s.patterns.push({ ...g.snapshot, status: status?.status === 'restricted' ? 'restricted' : 'offline' }); }
    s.notifications = (await this.db.q('SELECT * FROM notifications WHERE owner=$1 ORDER BY created DESC LIMIT 300', [uid])).map(r => ({ id: r.id, uid, text: r.text, route: r.route, read: r.is_read, interaction: r.interaction, time: r.created }));
    const conversations = await this.db.q('SELECT * FROM conversations WHERE a=$1 OR b=$1 ORDER BY created DESC', [uid]);
    s.conversations = conversations.map(c => ({ id: c.id, members: [c.a, c.b], requester: c.requester, accepted: c.accepted }));
    const messages = await this.db.q('SELECT * FROM messages WHERE conversation_id=ANY($1::text[]) ORDER BY created DESC LIMIT 1000', [conversations.map(c => c.id)]);
    s.messages = messages.reverse().map(m => { const c = conversations.find(c => c.id === m.conversation_id); return { id: m.id, from: m.sender, to: c.a === m.sender ? c.b : c.a, text: m.text, card: m.card, time: m.created }; });
    s.cases = (await this.db.q('SELECT * FROM reports WHERE owner=$1 OR $2 ORDER BY created DESC LIMIT 300', [uid, can(u,'reports')])).map(r => ({ ...r.data, id: r.id, uid: r.owner, target: r.target, status: r.status, created: r.created, updated:r.updated }));
    s.tickets = (await this.db.q('SELECT * FROM tickets WHERE owner=$1 OR $2 ORDER BY updated DESC LIMIT 300', [uid, can(u,'support')])).map(r => ({ ...r.data, id: r.id, uid: r.owner, status: r.status, created: r.created, updated: r.updated }));
    if (can(u,'audit')) s.audit = (await this.db.q('SELECT * FROM audit ORDER BY created DESC LIMIT 300')).map(r => ({ id: r.id, uid: r.actor, type: r.type, text: r.detail + ' · ' + r.target, time: r.created }));
    return s;
  }
  async messages(u:any){
    const conversations=await this.db.q('SELECT * FROM conversations WHERE a=$1 OR b=$1 ORDER BY created DESC',[u.id]);
    const messages=await this.db.q('SELECT * FROM messages WHERE conversation_id=ANY($1::text[]) ORDER BY created DESC LIMIT 1000',[conversations.map(c=>c.id)]);
    const users:any={};
    for(const p of await this.db.q('SELECT id,name,bio,color,initial FROM users WHERE id=ANY($1::text[])',[conversations.flatMap(c=>[c.a,c.b])]))users[p.id]=this.identity.publicUser(p);
    return {users,conversations:conversations.map(c=>({id:c.id,members:[c.a,c.b],requester:c.requester,accepted:c.accepted})),
      messages:messages.reverse().map(m=>{const c=conversations.find(c=>c.id===m.conversation_id);return{id:m.id,from:m.sender,to:c.a===m.sender?c.b:c.a,text:m.text,card:m.card,time:m.created};})};
  }
  async profile(u: any, b: any) {
    const name = text(b.name, 2, 30, '昵称'), bio = text(b.bio || '', 0, 300, '个人简介');
    await this.db.q('UPDATE users SET name=$1,bio=$2,initial=$3,updated=$4 WHERE id=$5', [name, bio, [...name][0], now(), u.id]); return { ok: true };
  }
  async preferences(u: any, b: any) {
    object(b); const p: any = {};
    for (const k of ['history', 'notifications', 'grid', 'studioGuideSeen']) if (b[k] !== undefined) { if (typeof b[k] !== 'boolean') return reject(400, '偏好值无效'); p[k] = b[k]; }
    if (b.dm !== undefined) { if (!['all', 'following', 'none'].includes(b.dm)) return reject(400, '私信偏好无效'); p.dm = b.dm; }
    if (b.opacity !== undefined) { if (!Number.isFinite(b.opacity) || b.opacity < 0 || b.opacity > 90) return reject(400, '透明度无效'); p.opacity = b.opacity; }
    await this.db.q('UPDATE users SET preferences=preferences||$1::jsonb,updated=$2 WHERE id=$3', [JSON.stringify(p), now(), u.id]);
    if (p.history === false) await this.db.q("UPDATE users SET private_data=private_data-'history' WHERE id=$1", [u.id]);
    return { ok: true };
  }
  async privateData(u: any, key: string, value: any) {
    // 仅接受明确的个人配置字段，不接受state、账号角色或他人的业务记录。
    if (!['materialInventory', 'customPalettes', 'history', 'postDrafts'].includes(key)) return reject(400, '不支持的数据字段');
    if (JSON.stringify(value).length > 500000) return reject(413, '个人配置过大');
    if (key === 'materialInventory') {
      object(value); const safe: Record<string, number> = {};
      if (Object.keys(value).length > 10000) return reject(400, '库存条目过多');
      for (const [k,v] of Object.entries(value)) { if (['__proto__','constructor','prototype'].includes(k) || k.length > 250 || !Number.isInteger(v) || Number(v) < 0 || Number(v) > 1000000) return reject(400, '库存数量或色号格式错误'); safe[k] = Number(v); }
      value = safe;
    }
    else if (!Array.isArray(value) || value.length > (key === 'history' ? 300 : 100)) return reject(400, '配置格式无效');
    if (key === 'history') value = value.map((h: any) => ({ pid: text(h.pid, 1, 100), time: Number.isFinite(h.time) ? h.time : now() }));
    if (key === 'customPalettes') value = value.map((p: any) => {
      object(p);
      const colors = (v: any) => { if (!Array.isArray(v) || v.length > 1000) return reject(400,'色卡颜色数量无效'); return v.map((c:any) => { object(c); if (!/^#[0-9a-f]{6}$/i.test(c.hex) || !['standard','transparent','pearl','fluorescent','glow','unknown'].includes(c.material)) return reject(400,'色卡颜色值无效'); return {code:text(c.code,1,40),hex:c.hex,material:c.material,displayNameZh:text(c.displayNameZh||'',0,100)}; }); };
      return {id:text(p.id,1,100),brand:text(p.brand,1,80),name:text(p.name,1,160),version:text(p.version||'用户导入',0,160),basic:colors(p.basic),special:colors(p.special||[])};
    });
    if (key === 'postDrafts') value = await Promise.all(value.map(async (d:any) => {
      object(d); const f=object(d.form); if (!Array.isArray(f.photos||[]) || (f.photos||[]).length>9) return reject(400,'分享草稿最多9张图片');
      const form:any={photos:await Promise.all((f.photos||[]).map((p:any)=>this.content.files.owned(u.id,p,true)))};
      for (const k of ['title','body','pid','category','materials','duration','tags','sourceNote']) form[k]=text(f[k]||'',0,k==='body'?5000:500);
      const did=text(d.id,1,100);form.draftId=did;if(f.editId)form.editId=text(f.editId,1,100);
      return {id:did,uid:u.id,title:text(d.title,1,60),form,updated:now()};
    }));
    await this.db.q('UPDATE users SET private_data=jsonb_set(private_data,ARRAY[$1]::text[],$2::jsonb,true),updated=$3 WHERE id=$4', [key, JSON.stringify(value), now(), u.id]); return { ok: true };
  }
}
