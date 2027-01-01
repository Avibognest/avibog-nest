// Small pieces that every report on screen shares.
import type { ReactNode } from 'react';
import { LETTERHEAD as L } from './letterhead';
import { AREAS, BEHAVIOR_NOTE, behaviors, RESULT, SAMPLE_NOTE, SEEN, SHAPE, type Behavior } from './report-model';
export const Mark = ({ k }: { k: string }) => { const s = SHAPE[k], c = s.color ?? '#3B1C78'; return <svg className="rmark" viewBox="0 0 12 12" width="15" height="15" aria-hidden="true"><path d={s.line} fill="none" stroke={c} strokeWidth="1.3" />{s.fill && <path d={s.fill} fill={c} />}</svg>; };
export const Result = ({ k }: { k: string }) => <span className={`rtag t-${k}`}><Mark k={k} /><span>{RESULT[k]}</span></span>;
export const Bullets = ({ xs }: { xs: string[] }) => <ul>{xs.map((x, i) => <li key={i}>{x}</li>)}</ul>;
export const Sec = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <section className="rsec"><h2><span className="rnum">{n}</span><span>{title}</span></h2>{children}</section>;
export const Sample = ({ on }: { on: boolean }) => (on ? <p className="rsample"><b>{SAMPLE_NOTE}</b></p> : null);
/** The official letterhead. The PDF uses the same words and colors. */
export const Head = ({ title }: { title: string }) => <><header className="rhead"><img src={L.logo} alt="" width="84" height="84" /><div><p className="lname">{L.name}</p><p className="lkind">{L.kind}</p><p className="ltag">{L.tagline}</p></div><p className="lreach">{L.email}<br />{L.phone}</p></header><h1 className="rtitle">{title}</h1></>;
export const Motto = () => <p className="lmotto">{L.motto}</p>;
export function Seen({ xs, name, month }: { xs: Behavior[]; name: string; month?: boolean }) {
  const b = behaviors(xs); return <><p className="note">{BEHAVIOR_NOTE}</p>{b.seen.length > 0 && <dl className="rlist">{b.seen.map(a => <div key={a.name}><dt>{a.name}</dt>{a.notes.map((x, i) => <dd key={i}>{x.text} <small>(Seen {SEEN[x.seen]})</small></dd>)}</div>)}</dl>}
    {b.open.length > 0 && <p>{b.open.length === AREAS.length ? month ? 'No observation was written down for this month, so nothing is reported here. A tutor will look at: ' : `Nobody from Avibog Nest has watched ${name} work yet, so nothing is reported here. A tutor will look at: ` : 'Not observed yet: '}{b.open.join('; ')}.</p>}</>;
}
