import { useEffect, useId, useRef, type ReactNode } from 'react';
import { WEBSITE } from './settings';
export function Shell({ children, wide, quiet, right }: { children: ReactNode; wide?: boolean; quiet?: boolean; right?: ReactNode }) {
  return <div className={`shell ${quiet ? 'quiet' : ''}`}>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="top"><div className="topin">
      <a className="brand" href={quiet ? '#main' : WEBSITE} onClick={e => quiet && e.preventDefault()}><img src="./logo.png" alt="" width="52" height="52" /><span><b>Avibog Nest</b>{' '}<small>Educational Services</small></span></a>
      {right}
    </div></header>
    <main id="main" tabIndex={-1} className={wide ? 'wide' : ''}>{children}</main>
    {!quiet && <footer><p><b>Understanding first. Confidence always.</b></p><p>The Learning Behind Learning</p><p className="flinks"><a href="#/policy/privacy">Privacy Policy</a> <a href="#/policy/children">Children’s privacy</a> <a href="#/policy/terms">Terms of Use</a> <a href="#/policies">All policies</a> <a href="#/privacy">Privacy page for parents</a></p><p><a href={WEBSITE}>Back to the Avibog Nest website</a></p></footer>}
  </div>;
}
let moved = false;
export function Heading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  const r = useRef<HTMLHeadingElement>(null);
  // On the first page the reader starts at the top, where the skip link is. After that, a new page is announced by moving to its heading.
  useEffect(() => { if (moved) r.current?.focus(); moved = true; window.scrollTo(0, 0); }, []);
  return <><h1 ref={r} tabIndex={-1}>{children}</h1>{sub && <p className="lede">{sub}</p>}</>;
}
export function Field({ label, note, optional, children }: { label: string; note?: string; optional?: boolean; children: (p: { id: string; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId(); return <div className="field"><label htmlFor={id}>{label}{optional && <span className="opt"> (optional)</span>}</label>{note && <p className="note" id={`${id}n`}>{note}</p>}{children({ id, ...(note ? { 'aria-describedby': `${id}n` } : {}) })}</div>;
}
export function Alert({ children }: { children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null); useEffect(() => { if (children) r.current?.focus(); }, [children]);
  return children ? <div className="alert" role="alert" tabIndex={-1} ref={r}>{children}</div> : null;
}
export const Loading = ({ what = 'Loading' }: { what?: string }) => <p className="loading" role="status">{what}…</p>;
