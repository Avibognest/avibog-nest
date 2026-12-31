// Measures the time spent on the open question, on this device. The clock stands still during breaks, while the page is out of view and while the connection is lost.
// Only the kind and the length of an interruption are kept. Nothing about other pages, keys, movements, sound or pictures is recorded.
const KEY = 'avibog-clock';
interface Saved { item: number; ms: number; gap: { kind: 'away' | 'offline'; from: number } | null; events: { kind: string; from: number; to: number }[] }
let s: Saved = { item: 0, ms: 0, gap: null, events: [] }, since = 0;
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* the clock still works in memory */ } };
const now = () => Date.now();
const bank = () => { if (since) { s.ms += now() - since; since = 0; } };
/** An interruption begins. Only an open question has one, because a break is chosen. */
const gapStarts = (kind: 'away' | 'offline') => { if (!since) return; bank(); s.gap = { kind, from: now() }; keep(); };
const gapEnds = () => { if (!s.gap || document.hidden || !navigator.onLine) return; if (now() - s.gap.from >= 3000) s.events.push({ ...s.gap, to: now() }); s.gap = null; since = now(); keep(); };
export const clock = {
  /** Opens a question. The same question after a refresh goes on from the time already spent. */
  open(item: number) { if (s.item !== item) s = { item, ms: 0, gap: null, events: s.events }; else if (s.gap) { gapEnds(); if (since) return; } if (document.hidden) s.gap ??= { kind: 'away', from: now() }; else if (!since) since = now(); keep(); },
  stop() { bank(); s.gap = null; keep(); },
  read: () => Math.round(s.ms + (since ? now() - since : 0)),
  /** The interruptions since the last request, as lengths and how long ago they ended. */
  events: () => s.events.map(e => ({ kind: e.kind, ms: e.to - e.from, ago: now() - e.to })),
  sent(n: number) { s.events = s.events.slice(n); keep(); },
  clear() { s = { item: 0, ms: 0, gap: null, events: [] }; since = 0; sessionStorage.removeItem(KEY); },
  watch() {
    try { const old = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); if (old?.item) { s = old; if (s.gap && now() - s.gap.from >= 3000) { s.events.push({ ...s.gap, to: now() }); } s.gap = null; } } catch { /* start again */ }
    const seen = () => (document.hidden ? gapStarts('away') : gapEnds()), off = () => gapStarts('offline'), tick = setInterval(() => { if (since) { bank(); since = now(); keep(); } }, 2000);
    document.addEventListener('visibilitychange', seen); addEventListener('offline', off); addEventListener('online', gapEnds);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', seen); removeEventListener('offline', off); removeEventListener('online', gapEnds); };
  },
};
