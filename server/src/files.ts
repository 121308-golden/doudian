import { Injectable } from '@nestjs/common';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { Db } from './db';
import { id, now, reject, text } from './util';
import { can } from './permissions';

@Injectable()
export class Files {
  readonly directory = path.resolve(process.env.UPLOAD_DIR || './data/uploads');
  constructor(readonly db: Db) {}
  async upload(u: any, file?: Express.Multer.File) {
    if (!file?.buffer.length || file.size > 20 * 1024 * 1024) return reject(400, '请选择不超过20兆的图片或PDF文件');
    // 总量配额避免个人演示服务器被无限上传填满。
    const quota = await this.db.one('SELECT COALESCE(sum(size),0)::bigint total FROM assets WHERE owner=$1', [u.id]);
    if (quota.total + file.size > 200 * 1024 * 1024) return reject(413, '此账号的200兆上传配额已满');
    let buffer: Buffer, mime: string, extension: string;
    if (file.mimetype === 'application/pdf') {
      if (file.buffer.subarray(0, 5).toString() !== '%PDF-' || !file.buffer.subarray(-2048).includes(Buffer.from('%%EOF'))) return reject(400, 'PDF文件格式无效');
      buffer = file.buffer; mime = 'application/pdf'; extension = '.pdf';
    } else {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)) return reject(400, '仅支持PNG、JPEG、WebP图片及PDF');
      try {
        const image = sharp(file.buffer, { limitInputPixels: 10_000_000, animated: false });
        const meta = await image.metadata();
        if (!['png', 'jpeg', 'webp'].includes(meta.format || '')) return reject(400, '图片格式无效');
        buffer = await image.rotate().png().toBuffer(); mime = 'image/png'; extension = '.png';
      } catch { return reject(400, '图片无法解码或超过1000万像素'); }
    }
    const aid = id('f_'), storage = aid + extension;
    const decoded = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const original = /[^\u0000-\u00ff]/.test(file.originalname) || decoded.includes('\ufffd') ? file.originalname : decoded;
    const name = text(path.basename(original).replace(/[\\/\r\n"<>]/g, '_'), 1, 180, '文件名称').replace(/\.[^.]+$/, '') + extension;
    await mkdir(this.directory, { recursive: true });
    await writeFile(path.join(this.directory, storage), buffer, { flag: 'wx', mode: 0o600 });
    await this.db.q('INSERT INTO assets(id,owner,storage_name,name,mime,size,created) VALUES($1,$2,$3,$4,$5,$6,$7)', [aid, u.id, storage, name, mime, buffer.length, now()]);
    return { id: aid, name, type: mime, size: buffer.length };
  }
  async owned(uid: string, value: any, image = false) {
    if (!value) return null;
    const aid = typeof value === 'string' ? value : value.id;
    const a = await this.db.one('SELECT * FROM assets WHERE id=$1 AND owner=$2', [aid, uid]);
    if (!a || (image && !a.mime.startsWith('image/'))) return reject(400, '附件不存在、不属于你或类型不匹配');
    return { id: a.id, name: a.name, type: a.mime, size: a.size };
  }
  publicRefs(d: any): string[] { return [d.cover, ...(d.files || []).map((f: any) => f.id), ...(d.photos || []).map((f: any) => f.id)].filter(Boolean); }
  async get(aid: string, u: any) {
    const a = await this.db.one('SELECT * FROM assets WHERE id=$1', [aid]);
    if (!a) return reject(404, '文件不存在');
    let permitted = a.owner === u?.id;
    if (!permitted) {
      const rows = await this.db.q("SELECT owner,status,data,pending_data FROM contents WHERE status<>'deleted'");
      permitted = rows.some(r => ((['published', 'changes'].includes(r.status) && this.publicRefs(r.data).includes(aid)) || (can(u,'content') && [...this.publicRefs(r.data),...this.publicRefs(r.pending_data || r.data),r.data.proof?.id, (r.pending_data || r.data).proof?.id].includes(aid))));
      if (!permitted && u) {
        const grants = await this.db.q("SELECT l.snapshot FROM library l JOIN contents c ON c.id=l.pattern_id WHERE l.owner=$1 AND c.status<>'restricted'", [u.id]);
        permitted = grants.some(g => this.publicRefs(g.snapshot).includes(aid));
        if (!permitted) {
          const tickets = await this.db.q('SELECT data FROM tickets WHERE owner=$1 OR $2', [u.id, can(u,'support')]);
          permitted = tickets.some(t => t.data.messages.some((m: any) => m.files?.some((f: any) => f.id === aid)));
        }
        if (!permitted && can(u,'reports')) { const reports = await this.db.q('SELECT data FROM reports'); permitted = reports.some(r => r.data.proof?.id === aid); }
      }
    }
    if (!permitted) return reject(403, '你没有此文件的访问权限');
    return { ...a, buffer: await readFile(path.join(this.directory, a.storage_name)) };
  }
}
