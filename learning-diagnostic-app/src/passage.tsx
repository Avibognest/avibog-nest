import { useId } from 'react';
import { PICTURES } from './pictures';
export interface PassageText { title: string; genre: string; body: string }
const line = (s: string) => s.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));
/** A story, poem, play or information text. Line breaks inside a verse are kept. */
export const Passage = ({ p, note, label }: { p: PassageText; note?: string; label?: string }) => <section className="passage" aria-label={label ?? p.title}>{note && <p className="note">{note}</p>}<h2>{p.title}</h2>{p.body.split(/\n{2,}/).map((v, i) => <p key={i}>{v.split('\n').map((l, j) => <span key={j}>{j > 0 && <br />}{line(l)}</span>)}</p>)}</section>;
/** Drawings share names for their colors inside, so each copy gets its own. */
export function Picture({ name, size = 96, alt }: { name: string; size?: number; alt?: string }) {
  const id = useId().replace(/[^\w]/g, ''), body = (PICTURES[name] ?? '').replace(/(id="|url\(#|href="#)/g, `$1${id}`);
  return <svg viewBox="0 0 32 32" width={size} height={size} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} dangerouslySetInnerHTML={{ __html: body }} />;
}
export const spoken = (p: PassageText) => `${p.title}. ${p.body.replace(/\*\*/g, '')}`;
