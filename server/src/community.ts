import { Injectable } from '@nestjs/common';
import { Db } from './db';
import { can, requirePermission } from './permissions';
import { Content } from './content';
import { Files } from './files';
import { id, now, reject, text, object, Limiter } from './util';
@Injectable()
export class Community {
  limiter = new Limiter();
  constructor(readonly db: Db, readonly content: Content, readonly files: Files) {}
  async blocked(a: string, b: string) { return !!await this.db.one("SELECT target FROM relations WHERE kind='block' AND ((owner=$1 AND target=$2) OR (owner=$2 AND target=$1))", [a, b]); }
  async relation(u: any, kind: string, target: string, active: boolean) {
    if (!['follow', 'favorite', 'like', 'mute', 'block', 'hide'].includes(kind) || typeof active !== 'boolean') return reject(400, '关系操作无效');
    if (['follow', 'mute', 'block'].includes(kind)) {
      if (target === u.id || !await this.db.one("SELECT id FROM users WHERE id=$1 AND status='active'", [target])) return reject(400, '目标用户无效');
      if (kind === 'follow' && active && await this.blocked(u.id, target)) return reject(403, '存在屏蔽关系，无法关注');
    } else { const c = await this.content.visible(target, u, true); if (kind === 'like' && active && await this.blocked(u.id, c.owner)) return reject(403, '存在屏蔽关系，不能点赞'); }
    let changed=false;
    if (active) {
      const rows = await this.db.q('INSERT INTO relations(owner,kind,target,created) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING target', [u.id, kind, target, now()]);
      changed=rows.length>0;
      if (rows.length && ['like','follow'].includes(kind)) {
        const content = kind === 'like' ? await this.content.visible(target, u, true) : null;
        const owner = content?.owner || target;
        if (owner !== u.id && !await this.blocked(owner,u.id)) await this.content.notify(owner, u.name + (kind === 'follow' ? '关注了你' : '赞了你的内容'), content ? '/' + content.kind + '/' + content.id : '/creator/' + u.id, true);
      }
    }
    else await this.db.q('DELETE FROM relations WHERE owner=$1 AND kind=$2 AND target=$3', [u.id, kind, target]);
    return { active, changed };
  }
  async comment(u: any, cid: string, b: any) {
    this.limiter.take('comment:' + u.id, 30, 60000);
    const r = await this.content.visible(cid, u, true);
    if (await this.blocked(u.id, r.owner)) return reject(403, '存在屏蔽关系，不能评论');
    const body = text(b.text, 1, 2000, '评论');
    let parent = null;
    if (b.parent) { parent = await this.db.one('SELECT * FROM comments WHERE id=$1 AND target=$2', [b.parent, cid]); if (!parent) return reject(400, '回复目标不属于该内容'); }
    await this.db.q('INSERT INTO comments(id,owner,target,parent_id,text,created) VALUES($1,$2,$3,$4,$5,$6)', [id('c_'), u.id, cid, parent?.id || null, body, now()]);
    if (r.owner !== u.id) await this.content.notify(r.owner, u.name + '评论了你的内容', '/' + r.kind + '/' + r.id, true);
    return { ok: true };
  }
  async conversation(u: any, peer: string) {
    const p = await this.db.one("SELECT * FROM users WHERE id=$1 AND status='active'", [peer]);
    if (!p || peer === u.id || await this.blocked(u.id, peer)) return reject(403, '无法与该用户建立会话');
    if (p.preferences.dm === 'none') return reject(403, '对方暂不接受私信');
    if (p.preferences.dm === 'following' && !await this.db.one("SELECT 1 FROM relations WHERE owner=$1 AND kind='follow' AND target=$2", [peer, u.id])) return reject(403, '对方仅接收已关注用户的私信');
    const [a, b] = [u.id, peer].sort();
    return this.db.one('INSERT INTO conversations(id,a,b,requester,created) VALUES($1,$2,$3,$4,$5) ON CONFLICT(a,b) DO UPDATE SET a=EXCLUDED.a RETURNING *', [id('v_'), a, b, u.id, now()]);
  }
  async message(u: any, vid: string, b: any) {
    this.limiter.take('message:' + u.id, 30, 60000);
    return this.db.tx(async () => {
      const c = await this.db.one('SELECT * FROM conversations WHERE id=$1 AND (a=$2 OR b=$2) FOR UPDATE', [vid, u.id]);
      if (!c) return reject(404, '会话不存在');
      const peer = c.a === u.id ? c.b : c.a;
      if (await this.blocked(u.id, peer)) return reject(403, '存在屏蔽关系，无法发送');
      const p = await this.db.one('SELECT preferences,status FROM users WHERE id=$1', [peer]);
      if (p.status !== 'active' || p.preferences.dm === 'none') return reject(403, '对方暂不接收私信');
      if (!c.accepted && (c.requester !== u.id || await this.db.one('SELECT id FROM messages WHERE conversation_id=$1 LIMIT 1', [vid]))) return reject(403, '请等待对方接受消息请求');
      const body = text(b.text || '', 0, 2000, '消息'); let card = null;
      if (b.pid) { const r = await this.content.visible(text(b.pid, 1, 100), u, true); if (r.kind !== 'pattern') return reject(400, '只能分享图纸卡'); card = { title: r.title, route: '/pattern/' + r.id }; }
      if (!body && !card) return reject(400, '消息不能为空');
      await this.db.q('INSERT INTO messages(id,conversation_id,sender,text,card,created) VALUES($1,$2,$3,$4,$5,$6)', [id('m_'), vid, u.id, body, card, now()]);
      await this.content.notify(peer, u.name + '发来一条私信', '/messages'); return { ok: true };
    });
  }
  async accept(u: any, vid: string, accept: boolean) {
    const c = await this.db.one('SELECT * FROM conversations WHERE id=$1 AND (a=$2 OR b=$2)', [vid, u.id]);
    if (!c || c.requester === u.id) return reject(403, '不能处理该消息请求');
    if (accept) await this.db.q('UPDATE conversations SET accepted=true WHERE id=$1', [vid]);
    else await this.db.q('DELETE FROM conversations WHERE id=$1', [vid]);
    return { ok: true };
  }
  async report(u: any, b: any) {
    this.limiter.take('report:' + u.id, 10, 3600000); object(b);
    const target = text(b.target, 1, 100);
    if (b.targetType === 'message') {
      if (!await this.db.one('SELECT id FROM conversations WHERE (a=$1 AND b=$2) OR (a=$2 AND b=$1)', [u.id, target])) return reject(400, '只能举报参与过对话的用户');
    } else await this.content.visible(target, u);
    const d = { targetType: b.targetType === 'message' ? 'message' : 'content', kind: text(b.kind || 'content', 1, 40), reason: text(b.reason, 5, 2000), evidence: text(b.evidence, 5, 3000), proof: await this.files.owned(u.id, b.proof) };
    const r = await this.db.one('INSERT INTO reports(id,owner,target,data,created,updated) VALUES($1,$2,$3,$4,$5,$5) RETURNING *', [id('r_'), u.id, target, d, now()]);
    await this.content.audit(u.id, '举报提交', r.id, '等待管理员核查'); return r;
  }
  async decide(u: any, rid: string, b: any) {
    requirePermission(u,'reports',true);
    const reason = text(b.reason, 2, 2000), decision = text(b.decision, 1, 40);
    if (!['keep', 'offline', 'restricted', 'restore'].includes(decision)) return reject(400, '处理方式无效');
    return this.db.tx(async () => {
      const r = await this.db.one('SELECT * FROM reports WHERE id=$1 FOR UPDATE', [rid]); if (!r) return reject(404, '举报不存在');
      if(r.status==='resolved')return reject(409,'举报已被处理，请刷新');
      const c = await this.db.one('SELECT * FROM contents WHERE id=$1', [r.target]);
      if (decision !== 'keep') {
        requirePermission(u,'content',true);
        if (!c) return reject(400, '该举报目标不适用内容处理');
        if (decision === 'restore' && !await this.db.one('SELECT 1 FROM content_versions WHERE content_id=$1 AND version=$2', [c.id, c.version])) return reject(400, '未审核内容不能直接恢复公开');
        await this.db.q('UPDATE contents SET status=$1,updated=$2 WHERE id=$3', [decision === 'restore' ? 'published' : decision, now(), c.id]);
      }
      await this.db.q("UPDATE reports SET status='resolved',data=data||$1::jsonb,updated=$2 WHERE id=$3", [JSON.stringify({ decision, response: reason }), now(), rid]);
      await this.content.audit(u.id, '举报处理:' + decision, rid, reason, {status:r.status,contentStatus:c?.status}, {status:'resolved',decision});
      await this.content.notify(r.owner, '举报处理完成：' + reason, '/me/cases');
      if (c) await this.content.notify(c.owner, '相关内容投诉已处理：' + reason, '/me/creations');
      return { ok: true };
    });
  }
  async ticket(u: any, b: any) {
    this.limiter.take('ticket:' + u.id, 10, 3600000);
    const attachments = await this.attachments(u, b.files);
    const d = { title: text(b.title, 2, 100), kind: text(b.kind || '平台使用', 1, 40), messages: [{ role: 'user', text: text(b.text, 2, 3000), time: now(), files: attachments }] };
    return this.db.one('INSERT INTO tickets(id,owner,data,created,updated) VALUES($1,$2,$3,$4,$4) RETURNING *', [id('t_'), u.id, d, now()]);
  }
  async ticketReply(u: any, tid: string, b: any) {
    const attachments = await this.attachments(u, b.files);
    return this.db.tx(async () => {
      const staff=can(u,'support',true);
      const t = await this.db.one('SELECT * FROM tickets WHERE id=$1 AND (owner=$2 OR $3) FOR UPDATE', [tid, u.id, staff]);
      if (!t) return reject(404, '工单不存在');
      let status = t.status;
      if (b.status) {
        const allowed = staff ? ['working', 'awaiting', 'resolved', 'closed', 'open'] : ['closed', 'open'];
        if (!allowed.includes(b.status)) return reject(403, '不能设置此工单状态'); status = b.status;
      }
      if(b.updated!==undefined&&b.updated!==t.updated)return reject(409,'工单已被更新，请刷新后回复');
      if (b.text) t.data.messages.push({ role: staff ? 'admin' : 'user', actor:u.id, text: text(b.text, 2, 3000), time: now(), files: attachments });
      else if (!b.status) return reject(400, '回复不能为空');
      await this.db.q('UPDATE tickets SET data=$1,status=$2,updated=$3 WHERE id=$4', [t.data, status, now(), tid]);
      await this.content.audit(u.id, '客服工单更新', tid, b.text ? text(b.text,2,3000) : '更新工单状态', t.status, status);
      if (staff) await this.content.notify(t.owner, '平台已回复工单《' + t.data.title + '》', '/ticket/' + tid);
      return { ok: true };
    });
  }
  async attachments(u: any, value: any) { if (value === undefined) return []; if (!Array.isArray(value) || value.length > 3) return reject(400, '最多3份工单附件'); return Promise.all(value.map((f: any) => this.files.owned(u.id, f))); }
}
