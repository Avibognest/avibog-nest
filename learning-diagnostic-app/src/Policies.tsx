// The public policy pages. The text in force comes from the server. Until a text is published, the page shows the draft and says so.
import { useEffect, useState } from 'react';
import { call } from './api';
import DRAFTS from './policies.json';
import { API_URL } from './settings';
import { Heading, Loading, Shell } from './ui';

interface Text { code: string; draft: boolean; title: string; body: string; version: string | null; effectiveOn: string | null; updatedOn: string | null; history: { version: string; on: string | null; note: string }[] }
const day = (s: string | null) => (s ? new Date(s.length === 10 ? `${s}T12:00:00` : s).toLocaleDateString(undefined, { dateStyle: 'long' }) : '');
const draftOf = (code: string): Text | null => { const d = DRAFTS.find(x => x.code === code); return d ? { code, draft: true, title: d.title, body: d.body, version: null, effectiveOn: null, updatedOn: d.updated, history: d.history.map(([version, note]) => ({ version, on: null, note })) } : null; };
const linked = (t: string) => t.split(/(https:\/\/\S+[^\s.,]|[\w.]+@[\w.]+\w|\[To add[^\]]*\])/).map((p, i) => (i % 2 ? (p.startsWith('http') ? <a key={i} href={p}>{p}</a> : p.startsWith('[') ? <mark key={i}>{p.slice(1, -1)}</mark> : <a key={i} href={`mailto:${p}`}>{p}</a>) : p));
/** Headings, paragraphs and lists only. The text is never treated as page code. */
export function Words({ text, level = 2 }: { text: string; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3', out: { kind: 'h' | 'p' | 'l'; lines: string[] }[] = [];
  for (const line of text.split('\n')) { const s = line.trim(), last = out.at(-1); if (!s) continue; if (s.startsWith('## ')) out.push({ kind: 'h', lines: [s.slice(3)] }); else if (s.startsWith('- ')) { if (last?.kind === 'l') last.lines.push(s.slice(2)); else out.push({ kind: 'l', lines: [s.slice(2)] }); } else out.push({ kind: 'p', lines: [s] }); }
  return <div className="policy">{out.map((b, i) => (b.kind === 'h' ? <H key={i}>{b.lines[0]}</H> : b.kind === 'l' ? <ul key={i}>{b.lines.map((l, j) => <li key={j}>{linked(l)}</li>)}</ul> : <p key={i}>{linked(b.lines[0])}</p>))}</div>;
}
export function usePolicy(code: string) {
  const [t, set] = useState<Text | null>(null);
  useEffect(() => { let on = true; if (!API_URL) set(draftOf(code)); else call<Text>('policy_open', { code }, { retry: true }).then(r => on && set(r), () => on && set(draftOf(code))); return () => { on = false; }; }, [code]);
  return t;
}
export function PolicyPage({ code }: { code: string }) {
  const t = usePolicy(code); if (!DRAFTS.some(d => d.code === code)) return <PolicyList />; if (!t) return <Shell><Loading /></Shell>;
  return <Shell><Heading>{t.title}</Heading>{t.draft ? <div className="card notice"><p><b>This is a draft. It is not in force yet.</b> Online assessments cannot begin before this text has been checked and published.</p></div> : <p className="note">Version {t.version}. In force from {day(t.effectiveOn)}. Last updated {day(t.updatedOn)}.</p>}
    <Words text={t.body} /><h2>History of this page</h2><ul>{t.history.map(h => <li key={h.version}><b>{t.draft ? h.version : `Version ${h.version}, ${day(h.on)}`}:</b> {h.note}</li>)}</ul><p><a href="#/policies">All our policies</a></p></Shell>;
}
export function PolicyList() {
  return <Shell><Heading sub="Plain words about how we look after your family’s information.">Our policies</Heading><ul className="items">{DRAFTS.map(d => <li key={d.code} className="card"><h2><a href={`#/policy/${d.code}`}>{d.title}</a></h2><p>{d.short}</p></li>)}</ul><section className="card"><h2>Your choices</h2><p>See your child’s information, ask for a copy, a correction or deletion, or take back your consent.</p><a className="btn" href="#/privacy">Open the privacy page for parents</a></section></Shell>;
}
