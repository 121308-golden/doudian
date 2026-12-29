import 'reflect-metadata';
import { config } from 'dotenv';
config({ path: process.env.ENV_FILE || '.env', quiet: true });
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { Db } from './db';
import { Identity } from './auth';
import { Files } from './files';
import { Content } from './content';
import { Making } from './making';
import { Community } from './community';
import { State } from './state';
import { ApiError, reject, text, Limiter } from './util';
import { can, requirePermission } from './permissions';
import { Management } from './management';
import { randomUUID } from 'node:crypto';
import { Analytics, dateKey } from './analytics';

@Module({ providers: [Db,
  { provide: Identity, useFactory: (d: Db) => new Identity(d), inject: [Db] },
  { provide: Files, useFactory: (d: Db) => new Files(d), inject: [Db] },
  { provide: Content, useFactory: (d: Db, f: Files) => new Content(d, f), inject: [Db, Files] },
  { provide: Making, useFactory: (d: Db, c: Content, f: Files) => new Making(d, c, f), inject: [Db, Content, Files] },
  { provide: Community, useFactory: (d: Db, c: Content, f: Files) => new Community(d, c, f), inject: [Db, Content, Files] },
  { provide: State, useFactory: (d: Db, i: Identity, c: Content, m: Making) => new State(d, i, c, m), inject: [Db, Identity, Content, Making] }
] })
class AppModule {}

export async function start() {
  if (!process.env.DATABASE_URL) throw new Error('请配置DATABASE_URL，不使用演示数据库替代');
  const app = await NestFactory.create(AppModule, { bodyParser: false, logger: ['error', 'warn'] });
  app.enableShutdownHooks();
  const http: express.Express = app.getHttpAdapter().getInstance();
  http.disable('x-powered-by'); http.set('trust proxy', false);
  const db = app.get(Db), auth = app.get(Identity), files = app.get(Files), content = app.get(Content), making = app.get(Making), community = app.get(Community), state = app.get(State);
  const management = new Management(db,content);
  const analytics = new Analytics(db);
  await db.migrate();
  const limits = new Limiter();
  http.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" });
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
    try {
      if (req.path.startsWith('/api/')) limits.take('api:' + req.ip, 300, 60000);
      if (req.path.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        const allowed = new URL(process.env.PUBLIC_ORIGIN || 'http://localhost:3000').origin;
        if (req.get('X-Doudian-Client') !== 'web' || (req.get('Origin') && req.get('Origin') !== allowed)) return reject(403, '请求来源校验失败', 'ORIGIN_REJECTED');
        const fetchSite = req.get('Sec-Fetch-Site'); if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return reject(403, '跨站请求被拒绝');
      }
      next();
    } catch (e) { next(e); }
  });
  http.use(express.json({ limit: '2mb', strict: true }));
  type Handler = (u: any, req: Request, res: Response) => any;
  function visitor(req:Request,res:Response){
    const current=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('doudian_visitor='))?.slice(16)||'';
    const day=dateKey(Date.now());
    if(current.startsWith(day+'.')&&/^\d{4}-\d{2}-\d{2}\.[a-f0-9-]{36}$/.test(current))return current;
    const value=day+'.'+randomUUID();res.cookie('doudian_visitor',value,{httpOnly:true,sameSite:'lax',secure:process.env.COOKIE_SECURE==='true',path:'/',maxAge:86400000});return value;
  }
  async function track(url:string,method:string,u:any,req:Request,v:string,result:any){
    let event='',key:string|undefined,actor=u,includeAdmin=false;
    if(url==='/api/auth/login'||url==='/api/auth/register'){
      actor=await db.one('SELECT * FROM users WHERE id=$1',[result.id]);event=url.endsWith('/login')?'login_success':'register_success';
    }else if(method==='post'&&url==='/api/content/:id/claim'){event='pattern_claim';key='claim:'+result.id;}
    else if(method==='post'&&url==='/api/projects'){event='project_start';key='project:'+result.id;}
    else if(['post','put'].includes(method)&&url.startsWith('/api/drafts')){event='draft_save_success';key='draft:'+result.id+':'+result.revision;}
    else if(['post','put'].includes(method)&&['/api/content/:kind','/api/content/:kind/:id'].includes(url)){event=req.params.kind==='post'?'post_success':'publish_success';key='submit:'+result.id+':'+result.updated;}
    else if(method==='put'&&url==='/api/relations/:kind/:id'&&result.changed&&result.active&&['like','follow','favorite'].includes(String(req.params.kind)))event=String(req.params.kind);
    else if(url==='/api/conversations'){event='conversation_start';key='conversation:'+result.id;}
    else if(url==='/api/conversations/:id/messages')event='message_send_success';
    else if(url==='/api/reports')event='report_submit_success';
    else if(url==='/api/tickets')event='ticket_submit_success';
    else if(url==='/api/admin/content/:id/review'&&['approve','reject'].includes(req.body.decision)){event='review_'+req.body.decision;includeAdmin=true;}
    if(event)await analytics.safe(event,actor,v,key,includeAdmin);
  }
  const route = (method: string, url: string, login: boolean, fn: Handler) => (http as any)[method](url, async (req: Request, res: Response, next: NextFunction) => {
    let u:any,v='';
    try { u = await auth.current(req); if (login) auth.require(u); if(url==='/api/analytics/events')v=visitor(req,res); (req as any).analyticsVisitor=v; const result = await fn(u, req, res);
      try{await track(url,method,u,req,v,result);}catch{console.error('统计事件保存失败');}
      if (!res.headersSent) res.json(result ?? { ok: true });
    } catch (e) { if(u&&['/api/content/:kind','/api/content/:kind/:id','/api/drafts','/api/projects','/api/conversations/:id/messages'].includes(url))await analytics.safe('api_failure',u,v); next(e); }
  });
  const param = (r: Request, k = 'id') => text(r.params[k], 1, 100);
  route('get', '/api/health', false, async () => { await db.q('SELECT 1'); return { ok: true, database: 'ready', paid: false }; });
  route('get', '/api/state', false, (u, r) => state.read(u, String(r.query.q || '').slice(0, 80)));
  route('get','/api/messages',true,u=>state.messages(u));
  route('post','/api/analytics/events',false,(u,r)=>{limits.take('analytics:'+r.ip,60,60000);return analytics.ingest(u,(r as any).analyticsVisitor,r.body);});
  route('get','/api/admin/analytics',true,(u,r)=>analytics.report(u,r.query));
  route('get','/api/admin/analytics/export',true,async(u,r)=>{requirePermission(u,'analytics',true);const report=await analytics.report(u,r.query);await content.audit(u.id,'导出统计汇总',report.start+' 至 '+report.end,'仅导出聚合数据，不包含账号和事件原文');return report;});
  route('post', '/api/auth/register', false, (_, r, s) => auth.register(r, s, r.body));
  route('post', '/api/auth/login', false, (_, r, s) => auth.login(r, s, r.body));
  route('post', '/api/auth/logout', false, (_, r, s) => auth.logout(r, s));
  route('post', '/api/auth/password', true, (u, r, s) => auth.changePassword(u, r, s, r.body));
  route('post', '/api/auth/revoke-others', true, async (u, r) => { const { createHash } = await import('node:crypto'); const current = createHash('sha256').update(auth.token(r)).digest('hex'); await db.q('DELETE FROM sessions WHERE user_id=$1 AND token_hash<>$2', [u.id, current]); return { ok: true }; });
  route('patch', '/api/me/profile', true, (u, r) => state.profile(u, r.body));
  route('patch', '/api/me/preferences', true, (u, r) => state.preferences(u, r.body));
  route('put', '/api/me/private/:key', true, (u, r) => state.privateData(u, param(r, 'key'), r.body.value));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 0 } }).single('file');
  http.post('/api/assets', async (req, res, next) => {
    try { const u = auth.require(await auth.current(req)); limits.take('upload:' + u.id, 30, 60000); upload(req, res, async e => { if (e) return next(e); try { res.status(201).json(await files.upload(u, req.file)); } catch (e) { next(e); } }); } catch (e) { next(e); }
  });
  route('get', '/api/assets/:id', false, async (u, r, s) => { const a = await files.get(param(r), u); s.set({ 'Content-Type': a.mime, 'Content-Disposition': `${a.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename="download${a.mime === 'application/pdf' ? '.pdf' : '.png'}"; filename*=UTF-8''${encodeURIComponent(a.name)}`, 'Cache-Control': 'private, no-store' }); s.send(a.buffer); });
  route('get', '/api/content/:id', false, async (u, r) => { const c = await content.visible(param(r), u); return content.dto(c, c.owner === u?.id || can(u,'content')); });
  route('post', '/api/content/:kind', true, (u, r) => content.submit(u, param(r, 'kind'), r.body));
  route('put', '/api/content/:kind/:id', true, (u, r) => content.submit(u, param(r, 'kind'), r.body, param(r)));
  route('delete', '/api/content/:id', true, (u, r) => content.remove(u, param(r)));
  route('post', '/api/content/:id/offline', true, (u, r) => content.remove(u, param(r), true));
  route('post', '/api/content/:id/claim', true, (u, r) => content.acquire(u, param(r)));
  route('post', '/api/content/:id/comments', true, (u, r) => community.comment(u, param(r), r.body));
  route('delete', '/api/comments/:id', true, async (u, r) => { const rows = await db.q('DELETE FROM comments WHERE id=$1 AND (owner=$2 OR $3) RETURNING id', [param(r), u.id, can(u,'content',true)]); if (!rows.length) return reject(404, '评论不存在'); await content.audit(u.id,'删除评论',param(r),'删除不当评论'); return { ok: true }; });
  route('post', '/api/drafts', true, (u, r) => making.draft(u, r.body));
  route('put', '/api/drafts/:id', true, (u, r) => making.draft(u, r.body, param(r)));
  route('delete', '/api/drafts/:id', true, (u, r) => making.remove('drafts', u, param(r)));
  route('post', '/api/projects', true, (u, r) => making.project(u, r.body));
  route('put', '/api/projects/:id', true, (u, r) => making.progress(u, param(r), r.body));
  route('delete', '/api/projects/:id', true, (u, r) => making.remove('projects', u, param(r)));
  route('put', '/api/relations/:kind/:id', true, (u, r) => community.relation(u, param(r, 'kind'), param(r), r.body.active));
  route('post', '/api/conversations', true, (u, r) => community.conversation(u, text(r.body.peer, 1, 100)));
  route('post', '/api/conversations/:id/messages', true, (u, r) => community.message(u, param(r), r.body));
  route('patch', '/api/conversations/:id', true, (u, r) => { if (typeof r.body.accept !== 'boolean') return reject(400, '会话操作无效'); return community.accept(u, param(r), r.body.accept); });
  route('post', '/api/notifications/read', true, async u => { await db.q('UPDATE notifications SET is_read=true WHERE owner=$1', [u.id]); return { ok: true }; });
  route('post', '/api/reports', true, (u, r) => community.report(u, r.body));
  route('post', '/api/reports/:id/reply', true, async (u, r) => { const row = await db.one('SELECT * FROM reports WHERE id=$1 AND owner=$2', [param(r), u.id]); if (!row) return reject(404, '举报记录不存在'); const appeal = text(r.body.text, 2, 2000); await db.q("UPDATE reports SET data=data||$1::jsonb,status='open',updated=$2 WHERE id=$3", [JSON.stringify({ appeal }), Date.now(), row.id]); await content.audit(u.id, '举报补充', row.id, '用户补充说明'); return { ok: true }; });
  route('post', '/api/tickets', true, (u, r) => community.ticket(u, r.body));
  route('post', '/api/tickets/:id/replies', true, (u, r) => community.ticketReply(u, param(r), r.body));
  route('post', '/api/admin/content/:id/review', true, (u, r) => content.review(auth.admin(u), param(r), r.body));
  route('post', '/api/admin/content/:id/status', true, (u, r) => content.moderate(auth.admin(u), param(r), r.body));
  route('post', '/api/admin/content/:id/reopen', true, (u,r)=>management.reopen(u,param(r),r.body));
  route('post', '/api/admin/reports/:id', true, (u, r) => community.decide(requirePermission(u,'reports',true), param(r), r.body));
  route('get', '/api/admin/users', true, async u => { requirePermission(u,'users'); return (await management.summary(u)).users; });
  route('patch', '/api/admin/users/:id', true, (u,r)=>management.account(u,param(r),r.body));
  route('put', '/api/admin/users/:id/permissions', true, (u,r)=>management.permissions(u,param(r),r.body));
  route('post', '/api/admin/categories', true, (u,r)=>management.category(u,undefined,r.body));
  route('patch', '/api/admin/categories/:id', true, (u,r)=>management.category(u,param(r),r.body));
  http.use('/api', (req, res) => { if (/(paid|pay|order|refund|settle|checkout|verification|sms|email|recover|creator)/i.test(req.path)) res.status(501).json({ code: 'FEATURE_IN_DEVELOPMENT', message: '该功能正在开发' }); else res.status(404).json({ message: '接口不存在' }); });
  if(process.env.SERVE_FRONTEND!=='false'){
  const frontend = path.resolve(__dirname, '../../frontend/dist');
  http.get('/', async (_, res, next) => { try { const html = await readFile(path.join(frontend, 'index.html'), 'utf8'); res.set('Cache-Control', 'no-cache').type('html').send(html); } catch (e) { next(e); } });
  http.get('/runtime.js', (_, res) => res.type('js').set('Cache-Control', 'no-store').send('window.DOUDIAN_LIVE=true;'));
  const allowed = new Set(['styles.css', 'assets.js', 'palettes.js', 'core.js', 'workspace.js', 'views.js', 'app.js', 'community.js', 'materials.js', 'services.js', 'live.js', 'gates.js', 'analytics.js','analytics-live.js','messages-live.js','analytics-dashboard.js', 'admin-preview.css', 'admin-preview-entry.js', 'admin-preview.js', 'admin-live.js', 'studio-tutorial.css', 'studio-tutorial.js']);
  http.get('/:file', (req, res, next) => { const f = String(req.params.file); if (!allowed.has(f)) return next(); res.sendFile(path.join(frontend, f)); });
  http.use('/assets', express.static(path.join(frontend, 'assets'), { dotfiles: 'deny', index: false, fallthrough: false }));
  }
  http.use((_: Request, res: Response) => res.status(404).json({ message: '页面不存在' }));
  http.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err instanceof ApiError ? err.status : err.code === 'LIMIT_FILE_SIZE' || err.type === 'entity.too.large' ? 413 : err instanceof SyntaxError || err instanceof multer.MulterError ? 400 : err.status === 404 ? 404 : 500;
    if (status >= 500 && status !== 501) console.error('接口错误', err.code || err.name, String(err.message).replace(/postgres:\/\/[^\s]+/g, '[连接信息已隐藏]'));
    res.status(status).json({ code: err instanceof ApiError ? err.code : 'REQUEST_FAILED', message: err instanceof ApiError ? err.message : status === 413 ? '上传或请求数据过大' : status === 400 ? '请求数据格式无效' : status === 404 ? '资源不存在' : '服务暂时不可用，请稍后重试' });
  });
  await app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
  console.log('豆点服务已启动，端口 ' + (process.env.PORT || 3000)); return app;
}
if (require.main === module) start().catch(e => { console.error('启动失败：', e.message); process.exitCode = 1; });
