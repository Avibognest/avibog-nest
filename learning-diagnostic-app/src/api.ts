import { API_URL, PUBLISHABLE_KEY } from './settings';
export class ApiError extends Error { code: string; constructor(code: string, message: string) { super(message); this.code = code; } }
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Saving is safe to repeat: the server keeps the first copy, so a lost connection never creates a duplicate. */
export async function call<T = any>(action: string, body: object = {}, o: { retry?: boolean; bearer?: string } = {}): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(API_URL, { method: 'POST', headers: { 'content-type': 'application/json', ...(PUBLISHABLE_KEY ? { apikey: PUBLISHABLE_KEY } : {}), ...(o.bearer ? { authorization: `Bearer ${o.bearer}` } : {}) }, body: JSON.stringify({ action, ...body }), signal: AbortSignal.timeout(20000) });
      const j = await r.json().catch(() => null);
      if (j?.ok) return j as T;
      if (r.status >= 500 && o.retry && i < 2 && j?.code !== 'closed') { await wait(800 * 2 ** i); continue; }
      throw new ApiError(j?.code ?? 'server_error', j?.message ?? 'Something went wrong on our side. Please try again.');
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if (o.retry && i < 3) { await wait(800 * 2 ** i); continue; }
      throw new ApiError('offline', 'We could not reach Avibog Nest. Please check your internet connection and try again. Answers already saved are safe.');
    }
  }
}
export const gradeName = (g: number) => (g === 0 ? 'Kindergarten' : `Grade ${g}`);
