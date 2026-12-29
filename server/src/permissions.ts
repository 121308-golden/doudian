import { reject } from './util';

export const modules = ['users', 'content', 'reports', 'support', 'categories', 'audit', 'analytics'] as const;
export type AdminModule = typeof modules[number];
export function superAdmin(u: any): boolean { return !!u && u.status === 'active' && u.super_admin === true; }
export function canEnter(u: any): boolean { return !!u && u.status === 'active' && (superAdmin(u) || u.admin_access?.enter === true); }
export function can(u: any, module: AdminModule, write = false): boolean {
  if (!canEnter(u) || (write && module === 'audit')) return false;
  if (superAdmin(u)) return true;
  const level = u.admin_access?.modules?.[module];
  return write ? level === 'manage' : level === 'read' || level === 'manage';
}
export function requirePermission(u: any, module: AdminModule, write = false) {
  if (!u) return reject(401, '请先登录', 'AUTH_REQUIRED');
  if (!can(u, module, write)) return reject(403, '没有此管理操作的权限', 'FORBIDDEN');
  return u;
}
export function requireSuper(u: any) {
  if (!superAdmin(u)) return reject(u ? 403 : 401, '只有超级管理员可以分配权限', 'FORBIDDEN');
  return u;
}
