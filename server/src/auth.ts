import { Injectable } from '@nestjs/common';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { Db } from './db';
import { id, now, reject, text, Limiter } from './util';
import { requirePermission, superAdmin } from './permissions';

const derive = (password: string, salt: string, length: number, options: any): Promise<Buffer> => new Promise((resolve, reject) => scrypt(password, salt, length, options, (e, key) => e ? reject(e) : resolve(key)));
const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }) as Buffer;
  return `scrypt$16384$${salt}$${hash.toString('hex')}`;
}
export async function verifyPassword(password: string, encoded: string) {
  const [method, cost, salt, hash] = String(encoded || '').split('$');
  if (method !== 'scrypt' || cost !== '16384' || !/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
  const actual = await derive(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }) as Buffer;
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}
const common = new Set(['123456789012345', '1234567890123456', 'passwordpassword', 'qwertyuiopasdfgh', '111111111111111', 'aaaaaaaaaaaaaaa']);
function passwordValue(v: any) {
  if (typeof v !== 'string' || [...v].length < 15 || [...v].length > 64 || common.has(v.toLowerCase()) || /^(.)(\1)+$/u.test(v)) return reject(400, '密码需15至64个字符，请勿使用常见弱密码');
  return v;
}
@Injectable()
export class Identity {
  limiter = new Limiter();
  constructor(readonly db: Db) {}
  publicUser(u: any, self = false): any { return { id: u.id, name: u.name, bio: u.bio, initial: u.initial, color: u.color, creator: false, ...(self ? { username: u.username, role: u.role, status: u.status, superAdmin: superAdmin(u), adminAccess: u.admin_access || {} } : {}) }; }
  token(req: Request) { const m = req.headers.cookie?.split(';').map(x => x.trim()).find(x => x.startsWith('doudian_session=')); return m?.slice('doudian_session='.length) || ''; }
  async current(req: Request) {
    const token = this.token(req); if (!/^[a-f0-9]{64}$/.test(token)) return null;
    return this.db.one('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires>$2 AND u.status=\'active\'', [digest(token), now()]);
  }
  require(u: any) { if (!u) return reject(401, '请先登录', 'AUTH_REQUIRED'); return u; }
  admin(u: any) { return requirePermission(u, 'content', true); }
  async session(u: any, res: Response) {
    const token = randomBytes(32).toString('hex'), maxAge = Math.min(30, Math.max(1, Number(process.env.SESSION_DAYS || 7))) * 86400000;
    await this.db.q('DELETE FROM sessions WHERE expires<$1', [now()]);
    await this.db.q('INSERT INTO sessions(token_hash,user_id,expires,created) VALUES($1,$2,$3,$4)', [digest(token), u.id, now() + maxAge, now()]);
    res.cookie('doudian_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === 'true', path: '/', maxAge });
    return this.publicUser(u, true);
  }
  async register(req: Request, res: Response, body: any) {
    this.limiter.take('register:' + req.ip, 10, 3600000);
    const username = text(body.username, 4, 24, '账号').toLowerCase();
    if (!/^[a-z][a-z0-9_]{3,23}$/.test(username) || ['admin', 'root', 'official', 'support', 'system', 'administrator'].includes(username)) return reject(400, '账号需4至24位，以字母开头，仅含字母、数字、下划线；不能使用保留名称');
    const name = text(body.name || username, 2, 30, '昵称'), password = passwordValue(body.password);
    if (body.confirmPassword !== undefined && body.confirmPassword !== password) return reject(400, '两次密码不一致');
    const t = now(), u = { id: id('u_'), username, name, initial: [...name][0], bio: '', color: '#D7E2C6', role: 'user', status: 'active' };
    try { await this.db.q('INSERT INTO users(id,username,password_hash,name,initial,created,updated) VALUES($1,$2,$3,$4,$5,$6,$6)', [u.id, username, await hashPassword(password), name, u.initial, t]); }
    catch (e: any) { if (e.code === '23505') return reject(409, '该账号已被使用', 'USERNAME_TAKEN'); throw e; }
    return this.session(u, res);
  }
  async login(req: Request, res: Response, b: any) {
    this.limiter.take('login:' + req.ip, 20, 900000);
    const username = text(b.username, 1, 100).toLowerCase();
    this.limiter.take('login-user:' + req.ip + ':' + username, 8, 900000);
    const u = await this.db.one('SELECT * FROM users WHERE username=$1', [username]);
    const password = typeof b.password === 'string' && b.password.length <= 256 ? b.password : '';
    const dummy = 'scrypt$16384$' + '0'.repeat(32) + '$' + '0'.repeat(128);
    const verified = await verifyPassword(password, u?.password_hash || dummy);
    if (!u || !verified || u.status !== 'active') return reject(401, '账号或密码错误', 'INVALID_LOGIN');
    return this.session(u, res);
  }
  async logout(req: Request, res: Response) {
    await this.db.q('DELETE FROM sessions WHERE token_hash=$1', [digest(this.token(req))]);
    res.clearCookie('doudian_session', { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === 'true' });
    return { ok: true };
  }
  async changePassword(u: any, req: Request, res: Response, b: any) {
    this.require(u); this.limiter.take('password:' + u.id, 5, 900000);
    if (!await verifyPassword(String(b.oldPassword || ''), u.password_hash)) return reject(400, '原密码不正确');
    const password = passwordValue(b.password);
    if (password !== b.confirmPassword) return reject(400, '两次密码不一致');
    await this.db.q('UPDATE users SET password_hash=$1,updated=$2 WHERE id=$3', [await hashPassword(password), now(), u.id]);
    await this.db.q('DELETE FROM sessions WHERE user_id=$1', [u.id]);
    return this.session(u, res);
  }
  async createAdmin(username: string, password: string) {
    username = text(username, 4, 24).toLowerCase(); passwordValue(password);
    if (!/^[a-z][a-z0-9_]{3,23}$/.test(username)) return reject(400, '管理员账号格式无效');
    if (await this.db.one('SELECT id FROM users WHERE username=$1', [username])) return reject(409, '账号已经存在；不自动提权');
    return this.db.tx(async () => {
      await this.db.q('SELECT pg_advisory_xact_lock(71290862)');
      if (await this.db.one('SELECT id FROM users WHERE super_admin=true')) return reject(409, '超级管理员已存在，请在管理平台给注册账号分配权限');
      const uid = id('u_');
      await this.db.q('INSERT INTO users(id,username,password_hash,name,initial,role,super_admin,created,updated) VALUES($1,$2,$3,$4,$5,\'admin\',true,$6,$6)', [uid, username, await hashPassword(password), '平台管理员', '管', now()]);
      return { id: uid, username };
    });
  }
}
