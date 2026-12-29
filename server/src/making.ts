import { Injectable } from '@nestjs/common';
import { Db } from './db';
import { id, now, reject, text, object, grid, doneCells } from './util';
import { Content } from './content';
import { Files } from './files';
@Injectable()
export class Making {
  constructor(readonly db: Db, readonly content: Content, readonly files: Files) {}
  dto(r: any) { return { ...r.data, id: r.id, uid: r.owner, revision: r.revision, created: r.created, updated: r.updated }; }
  async draft(u: any, b: any, did?: string) {
    object(b); const d: any = { title: text(b.title, 1, 60), type: b.grid ? 'interactive' : 'image', ...(b.grid ? { grid: grid(b.grid) } : {}) };
    if (b.publish) {
      const p = object(b.publish); if (p.paid || Number(p.price || 0) > 0) return reject(501, '该功能正在开发', 'FEATURE_IN_DEVELOPMENT');
      const saved: any = { step: 1, paid: false, price: '', files: [], cover: '', grid: d.grid || null };
      for (const k of ['title','description','category','source','sourceDetail','license','materialBrand','beadSize','difficulty','updateNote']) saved[k] = text(p[k] || '', 0, k === 'description' ? 3000 : 2000);
      if (!Array.isArray(p.files || []) || (p.files || []).length > 10) return reject(400, '最多10份附件');
      saved.files = await Promise.all((p.files || []).map((f: any) => this.files.owned(u.id, f)));
      saved.cover = (await this.files.owned(u.id, p.cover, true))?.id || '';
      saved.proof = await this.files.owned(u.id, p.proof);
      d.publish = saved;
    } else if (!b.grid) return reject(400, '请提供图纸数据或发布草稿');
    if (did) return this.update('drafts', u.id, did, b.revision, d);
    return this.dto(await this.db.one('INSERT INTO drafts(id,owner,data,created,updated) VALUES($1,$2,$3,$4,$4) RETURNING *', [id('d_'), u.id, d, now()]));
  }
  async project(u: any, b: any) {
    object(b); let data: any;
    if (b.sourceDraftId) {
      const d = await this.db.one('SELECT * FROM drafts WHERE id=$1 AND owner=$2', [b.sourceDraftId, u.id]);
      if (!d) return reject(404, '私人草稿不存在');
      data = { title: d.data.title, grid: d.data.grid, type: 'interactive', source: 'private', sourceDraftId: d.id, version: d.revision };
    } else if (b.cloneId) {
      const j = await this.db.one('SELECT * FROM projects WHERE id=$1 AND owner=$2', [b.cloneId, u.id]);
      if (!j) return reject(404, '制作项目不存在'); data = { ...j.data, title: j.data.title.slice(0, 50) + ' · 新一份' };
    } else {
      const pid=text(b.pid,1,100);
      const status=await this.db.one('SELECT status FROM contents WHERE id=$1',[pid]);
      if(status?.status==='restricted')return reject(403,'图纸已限制访问');
      const g = await this.db.one('SELECT * FROM library WHERE owner=$1 AND pattern_id=$2',[u.id,pid]) || await this.content.acquire(u,pid);
      data = { title: g.snapshot.title, grid: g.snapshot.grid, type: g.snapshot.type, pid: g.pattern_id, version: g.snapshot.version, files: g.snapshot.files || [], cover: g.snapshot.cover || '' };
    }
    data.done = []; data.notes = ''; data.status = 'working';
    return this.dto(await this.db.one('INSERT INTO projects(id,owner,data,created,updated) VALUES($1,$2,$3,$4,$4) RETURNING *', [id('j_'), u.id, data, now()]));
  }
  async progress(u: any, jid: string, b: any) {
    object(b); const r = await this.db.one('SELECT * FROM projects WHERE id=$1 AND owner=$2', [jid, u.id]);
    if (!r) return reject(404, '制作项目不存在');
    const d = { ...r.data, notes: text(b.notes || '', 0, 2000) };
    if (d.grid) {
      d.done = doneCells(b.done, d.grid);
      const total = d.grid.cells.filter((v: number) => v >= 0).length;
      d.status = total && d.done.length === total ? 'completed' : 'working';
    } else d.status = b.status === 'completed' ? 'completed' : 'working';
    return this.update('projects', u.id, jid, b.revision, d);
  }
  async update(table: 'drafts' | 'projects', uid: string, itemId: string, revision: any, data: any) {
    if (!Number.isInteger(revision)) return reject(400, '缺少修订号');
    const r = await this.db.one(`UPDATE ${table} SET data=$1,revision=revision+1,updated=$2 WHERE id=$3 AND owner=$4 AND revision=$5 RETURNING *`, [data, now(), itemId, uid, revision]);
    if (r) return this.dto(r);
    if (!await this.db.one(`SELECT id FROM ${table} WHERE id=$1 AND owner=$2`, [itemId, uid])) return reject(404, '记录不存在');
    return reject(409, '其他窗口已保存更新，已保留本机副本，请刷新后对照', 'REVISION_CONFLICT');
  }
  async remove(table: 'drafts' | 'projects', u: any, itemId: string) { const r = await this.db.q(`DELETE FROM ${table} WHERE id=$1 AND owner=$2 RETURNING id`, [itemId, u.id]); if (!r.length) return reject(404, '记录不存在'); return { ok: true }; }
}
