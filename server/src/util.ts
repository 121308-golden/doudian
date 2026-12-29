import { randomUUID } from 'node:crypto';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'INVALID_REQUEST') { super(message); }
}
export const reject = (status: number, message: string, code?: string): never => { throw new ApiError(status, message, code); };
export const id = (prefix = '') => prefix + randomUUID();
export const now = () => Date.now();
export const text = (v: unknown, min = 0, max = 3000, label = '内容'): string => {
  if (typeof v !== 'string') return reject(400, `请填写${label}`);
  const s = v.trim();
  if ([...s].length < min || [...s].length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) return reject(400, `${label}长度或格式不正确`);
  return s;
};
export const object = (v: unknown): Record<string, any> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return reject(400, '数据格式不正确');
  return v as Record<string, any>;
};
export const clone = <T>(v: T): T => structuredClone(v);
export function grid(v: any) {
  object(v);
  if (!Number.isInteger(v.w) || !Number.isInteger(v.h) || v.w < 1 || v.h < 1 || v.w > 200 || v.h > 200 || !Array.isArray(v.palette) || !v.palette.length || v.palette.length > 1000 || !v.palette.every((x: unknown) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) || !Array.isArray(v.cells) || v.cells.length !== v.w * v.h || !v.cells.every((x: unknown) => Number.isInteger(x) && Number(x) >= -1 && Number(x) < v.palette.length)) return reject(400, '图纸数据无效：每边1至200格，颜色和格子必须对应');
  const out: any = { w: v.w, h: v.h, cells: [...v.cells], palette: [...v.palette] };
  if (v.colorMeta) {
    if (!Array.isArray(v.colorMeta) || v.colorMeta.length !== v.palette.length) return reject(400, '色号记录与色板不一致');
    out.colorMeta = v.colorMeta.map((c: any, i: number) => {
      object(c);
      if (!['standard', 'transparent', 'pearl', 'fluorescent', 'glow', 'unknown'].includes(c.material)) return reject(400, '色号材质无效');
      return { code: text(c.code, 1, 40, '色号'), hex: v.palette[i], material: c.material, displayNameZh: text(c.displayNameZh || c.code, 0, 100), series: text(c.series || '', 0, 40), sourceRef: text(c.sourceRef || '', 0, 1000) };
    });
  }
  if (v.materialInfo) {
    const m = object(v.materialInfo);
    out.materialInfo = { id: text(m.id, 1, 100), brand: text(m.brand, 1, 80), name: text(m.name, 1, 160), version: text(m.version || '文件参考', 0, 160), spec: text(m.spec || '未提供', 0, 80), reference: true };
  }
  return out;
}
export function doneCells(v: any, g: any): number[] {
  if (!Array.isArray(v) || v.length > g.cells.length || !v.every(x => Number.isInteger(x) && x >= 0 && x < g.cells.length && g.cells[x] >= 0)) return reject(400, '制作进度包含无效格子');
  return [...new Set<number>(v)];
}
export class Limiter {
  private buckets = new Map<string, { n: number; until: number }>();
  take(key: string, max = 30, ms = 60_000) {
    if (this.buckets.size > 10000) for (const [k, b] of this.buckets) if (b.until < now()) this.buckets.delete(k);
    const b = this.buckets.get(key);
    if (!b || b.until < now()) { this.buckets.set(key, { n: 1, until: now() + ms }); return; }
    if (b.n >= max) return reject(429, '操作过于频繁，请稍后再试', 'RATE_LIMITED');
    b.n++;
  }
}
