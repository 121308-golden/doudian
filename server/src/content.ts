import { Injectable } from '@nestjs/common';
import { Db } from './db';
import { Files } from './files';
import { id, now, reject, text, object, grid, Limiter } from './util';
import { can, requirePermission } from './permissions';

@Injectable()
export class Content {
  limiter = new Limiter();
  constructor(readonly db: Db, readonly files: Files) {}
  async notify(owner: string, message: string, route: string, interaction = false) { await this.db.q('INSERT INTO notifications(id,owner,text,route,created,interaction) VALUES($1,$2,$3,$4,$5,$6)', [id('n_'), owner, message, route, now(), interaction]); }
  async audit(actor: string, type: string, target: string, detail: string, before: any = null, after: any = null) { await this.db.q('INSERT INTO audit(id,actor,type,target,detail,created,before_value,after_value) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [id('a_'), actor, type, target, detail, now(),JSON.stringify(before),JSON.stringify(after)]); }
  dto(r: any, privileged = false) { const d = { ...r.data }; if (!privileged) delete d.proof; return { ...d, id: r.id, owner: r.owner, status: r.status === 'changes' ? 'published' : r.status, created: r.created, updated: r.updated, version: r.version, ...(privileged && r.pending_data ? { pendingRevision: { ...r.pending_data, id: r.id, owner: r.owner, version: r.version + 1, status: 'pending' } } : {}) }; }
  async visible(cid: string, u: any, published = false) {
    const r = await this.db.one('SELECT * FROM contents WHERE id=$1', [cid]);
    if (!r || r.status === 'deleted' || (!['published', 'changes'].includes(r.status) && (published || (u?.id !== r.owner && !can(u,'content'))))) return reject(404, '内容不存在或尚未公开');
    return r;
  }
  async input(u: any, kind: string, b: any) {
    object(b);
    if (b.paid || Number(b.price || 0) !== 0) return reject(501, '该功能正在开发', 'FEATURE_IN_DEVELOPMENT');
    const category = text(b.category, 1, 40, '分类');
    if (!await this.db.one('SELECT name FROM categories WHERE name=$1 AND enabled=true', [category])) return reject(400, '请选择有效且启用的分类');
    const d: any = { title: text(b.title, 1, 60, '标题'), category, art: 'heart', bg: '#EEE5E1' };
    if (kind === 'post') {
      d.body = text(b.body, 1, 5000, '分享正文');
      if (!Array.isArray(b.photos) || b.photos.length < 1 || b.photos.length > 9) return reject(400, '成品分享请上传1至9张实物照片');
      d.photos = await Promise.all(b.photos.map((f: any) => this.files.owned(u.id, f, true)));
      d.cover = d.photos[0].id;
      d.pid = b.pid ? (await this.visible(text(b.pid, 1, 100), u, true)).id : '';
      for (const k of ['materials', 'duration', 'tags', 'sourceNote']) d[k] = text(b[k] || '', 0, 500);
    } else {
      d.description = text(b.description, 1, 3000, '图纸介绍');
      d.price = 0; d.grid = b.grid ? grid(b.grid) : null; d.type = d.grid ? 'interactive' : 'image';
      if (!Array.isArray(b.files || []) || (b.files || []).length > 10) return reject(400, '最多10份图纸附件');
      d.files = await Promise.all((b.files || []).map((f: any) => this.files.owned(u.id, f)));
      d.cover = (await this.files.owned(u.id, b.cover, true))?.id || '';
      if (!d.grid && (!d.files.length || !d.cover)) return reject(400, '请上传图纸文件和图片封面，或提供结构化图纸');
      d.source = text(b.source, 1, 100, '权利来源');
      if (!['本人创作', '原创绘制', '已获授权', '原创', '已获授权的改编'].includes(d.source)) return reject(400, '仅允许发布原创或已获授权图纸，来源不明请存私人草稿');
      d.sourceDetail = text(b.sourceDetail, 5, 2000, '创作或授权说明');
      d.proof = await this.files.owned(u.id, b.proof);
      if (d.source === '已获授权' && !d.proof) return reject(400, '请补充授权证明');
      d.license = text(b.license, 1, 1000, '使用许可');
      for (const k of ['materialBrand', 'beadSize', 'difficulty', 'updateNote']) d[k] = text(b[k] || '', 0, 500);
    }
    return d;
  }
  async submit(u: any, kind: string, b: any, cid?: string) {
    if (!['post', 'pattern'].includes(kind)) return reject(400, '内容类型错误');
    this.limiter.take('publish:' + u.id, 20, 3600000);
    const d = await this.input(u, kind, b), t = now();
    return this.db.tx(async () => {
      let r;
      if (cid) {
        const old = await this.db.one('SELECT * FROM contents WHERE id=$1 FOR UPDATE', [cid]);
        if (!old || old.owner !== u.id || old.kind !== kind || old.status === 'deleted') return reject(404, '找不到你的内容');
        if (Number(b.version) !== old.version || Number(b.updated) !== old.updated) return reject(409, '内容已更新，请刷新后重试', 'REVISION_CONFLICT');
        if (['published', 'changes'].includes(old.status)) r = await this.db.one("UPDATE contents SET pending_data=$1,status='changes',updated=$2 WHERE id=$3 RETURNING *", [d, t, cid]);
        else r = await this.db.one("UPDATE contents SET data=$1,pending_data=NULL,status='pending',updated=$2 WHERE id=$3 RETURNING *", [d, t, cid]);
      } else r = await this.db.one("INSERT INTO contents(id,owner,kind,status,title,category,data,created,updated) VALUES($1,$2,$3,'pending',$4,$5,$6,$7,$7) RETURNING *", [id(kind === 'post' ? 's_' : 'p_'), u.id, kind, d.title, d.category, d, t]);
      await this.audit(u.id, '内容提交', r.id, '等待人工审核');
      await this.notify(u.id, '《' + d.title + '》已提交审核', '/me/creations');
      return this.dto(r, true);
    });
  }
  async review(admin: any, cid: string, b: any) {
    requirePermission(admin,'content',true);
    const decision = text(b.decision, 1, 20), reason = text(b.reason, 2, 1000, '审核说明');
    if (!['approve', 'reject', 'restrict'].includes(decision)) return reject(400, '无效审核操作');
    return this.db.tx(async () => {
      const r = await this.db.one('SELECT * FROM contents WHERE id=$1 FOR UPDATE', [cid]);
      if (!r) return reject(404, '内容不存在');
      if (Number(b.updated) !== r.updated) return reject(409, '内容已更新，请重新审核', 'REVISION_CONFLICT');
      if (decision === 'restrict') await this.db.q("UPDATE contents SET status='restricted',updated=$1 WHERE id=$2", [now(), cid]);
      else {
        if (!['pending', 'changes'].includes(r.status)) return reject(409, '此内容不在待审状态');
        const revision = r.pending_data, d = revision || r.data;
        if (decision === 'approve') {
          const version = r.version + (revision ? 1 : 0);
          await this.db.q("UPDATE contents SET data=$1,pending_data=NULL,title=$2,category=$3,version=$4,status='published',updated=$5 WHERE id=$6", [d, d.title, d.category, version, now(), cid]);
          const snap = { ...d, id: r.id, owner: r.owner, version, status: 'published', created: r.created };
          delete snap.proof;
          await this.db.q('INSERT INTO content_versions(content_id,version,snapshot,created) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING', [cid, version, snap, now()]);
        } else await this.db.q('UPDATE contents SET pending_data=NULL,status=$1,updated=$2 WHERE id=$3', [revision ? 'published' : 'rejected', now(), cid]);
      }
      await this.audit(admin.id, '审核:' + decision, cid, reason, {status:r.status,version:r.version}, {decision});
      await this.notify(r.owner, '《' + r.title + '》审核结果：' + ({ approve: '通过', reject: '未通过', restrict: '已限制展示' } as any)[decision] + '。' + reason, '/me/creations');
      return { ok: true };
    });
  }
  async acquire(u: any, cid: string) {
    const r = await this.visible(cid, u, true);
    if (r.kind !== 'pattern') return reject(400, '只能领取图纸');
    const snapshot = this.dto(r);
    return this.db.one('INSERT INTO library(id,owner,pattern_id,snapshot,created) VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner,pattern_id) DO UPDATE SET owner=EXCLUDED.owner RETURNING *', [id('g_'), u.id, cid, snapshot, now()]);
  }
  async remove(u: any, cid: string, offline = false) {
    const r = await this.db.one('SELECT * FROM contents WHERE id=$1 AND owner=$2', [cid, u.id]);
    if (!r) return reject(404, '找不到你的内容');
    await this.db.q('UPDATE contents SET status=$1,pending_data=NULL,updated=$2 WHERE id=$3', [offline ? 'offline' : 'deleted', now(), cid]);
    await this.audit(u.id, offline ? '内容下架' : '内容删除', cid, '作者操作'); return { ok: true };
  }
  async moderate(u:any,cid:string,b:any){
    requirePermission(u,'content',true);
    const reason=text(b.reason,2,1000),status=text(b.status,1,30);
    if(!['offline','restricted','published'].includes(status))return reject(400,'状态无效');
    return this.db.tx(async()=>{
      const r=await this.db.one('SELECT * FROM contents WHERE id=$1 FOR UPDATE',[cid]);
      if(!r||r.status==='deleted')return reject(404,'内容不存在');
      if(r.updated!==b.updated)return reject(409,'内容已更新，请刷新后重试');
      if(status==='published'&&!await this.db.one('SELECT 1 FROM content_versions WHERE content_id=$1 AND version=$2',[cid,r.version]))return reject(400,'未审核内容不能直接恢复公开');
      await this.db.q('UPDATE contents SET status=$1,updated=$2 WHERE id=$3',[status==='published'&&r.pending_data?'changes':status,now(),cid]);
      await this.audit(u.id,'内容管理:'+status,cid,reason,r.status,status);await this.notify(r.owner,'内容状态已更新：'+reason,'/me/creations');return{ok:true};
    });
  }
}
