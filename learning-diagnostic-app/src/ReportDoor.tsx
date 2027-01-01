import { useCallback, useEffect, useState } from 'react';
import { ApiError, call } from './api';
import { API_URL, CONTACT } from './settings';
import { Alert, Field, Heading, Shell } from './ui';

// The pass is kept in this browser tab only, and it works for an hour. It opens this one report and nothing else.
const key = (token: string) => `avibog-pass-${token.slice(0, 8)}`;
export type Kind = 'report' | 'progress';
/** Opens a report. The private link alone is not enough: the page asks for a code that goes to the confirmed email address. */
export function useReport<T>(kind: Kind, token: string) {
  const [d, setD] = useState<T | null>(null), [err, setErr] = useState(''), [ask, setAsk] = useState(false), [pass, setPass] = useState(() => sessionStorage.getItem(key(token)) ?? '');
  const open = useCallback(async (p: string) => {
    if (!API_URL) return setErr('Reports are not available on this website yet.');
    try { setD(await call<T>(kind === 'report' ? 'report_open' : 'progress_open', { token, pass: p }, { retry: true })); setAsk(false); }
    catch (e) { if (e instanceof ApiError && e.code === 'confirm_needed') { sessionStorage.removeItem(key(token)); setD(null); setAsk(true); } else setErr((e as Error).message); }
  }, [kind, token]);
  useEffect(() => { open(sessionStorage.getItem(key(token)) ?? ''); }, [open, token]);
  const passed = (p: string) => { sessionStorage.setItem(key(token), p); setPass(p); open(p); };
  const close = () => { sessionStorage.removeItem(key(token)); setPass(''); setD(null); setAsk(true); };
  return { d, err, ask, pass, passed, close };
}
export function ReportDoor({ kind, token, passed }: { kind: Kind; token: string; passed: (pass: string) => void }) {
  const [sent, setSent] = useState(false), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('');
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); setNote(''); try { await f(); } catch (e) { setErr(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); } finally { setBusy(false); } };
  const send = () => run(async () => { await call('report_code', { token, kind }); setSent(true); setCode(''); setNote('We sent a code. It works for 15 minutes.'); });
  return <Shell><Heading>Is it you?</Heading><p>This report is private. Before it opens, we send a six-digit code to the email address that the parent or guardian confirmed with us.</p><Alert>{err}</Alert><p role="status" className="saved">{note}</p>
    {!sent ? <section className="card"><p>Nobody else can open the report, even with this link.</p><button className="btn big" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Email me a code'}</button></section>
      : <form className="card" noValidate onSubmit={e => { e.preventDefault(); run(async () => { const r = await call<{ pass: string }>('report_confirm', { token, kind, code }); passed(r.pass); }); }}><Field label="Six-digit code" note="Look in your email, also in the spam folder.">{a => <input {...a} value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={9} />}</Field><button className="btn big" disabled={busy || code.replace(/\s/g, '').length !== 6}>{busy ? 'Checking…' : 'Open my report'}</button><p><button type="button" className="link" disabled={busy} onClick={send}>Send a new code</button></p></form>}
    <p className="note">Changed your email address, or no code arrived? Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></Shell>;
}
/** A downloaded file cannot be taken back, so the family is told before the download. */
export const Private = ({ until, close }: { until: string; close: () => void }) => <p className="note">This link works until {until}, and only together with a code from your email. A downloaded file stays on your device and has no code, so keep it in a safe place. <button type="button" className="link" onClick={close}>Close the report</button></p>;
