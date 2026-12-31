// Temporary-data cleanup. Only the super administrator sees this page, and the server and the database check that again.
import { useState, type FormEvent } from 'react';
import { ask, useAsk, when } from './staff-kit';
import { Alert, Field, Heading } from './ui';

const KIND: Record<string, [string, string, string]> = {
  request_counters: ['Old request counters', 'Numbers that limit how often a form can be sent.', 'after their counting period ends'],
  email_codes: ['Expired email codes', 'Six-digit codes that no longer work.', 'after they expire'],
  access_sessions: ['Expired access sessions', 'Temporary keys that let a family continue. They already stopped working.', 'after they expire'],
  unconfirmed_contacts: ['Unconfirmed parent contacts', 'Someone typed a name and email address but never confirmed it, and nothing else is linked to it.', 'after they were sent'],
};
const DID: Record<string, string> = { preview: 'Preview', manual: 'Cleanup started by hand', scheduled: 'Daily cleanup', period_changed: 'Waiting period changed', switched_on: 'Switched on', switched_off: 'Switched off' }, ENDED: Record<string, string> = { completed: 'Completed', failed: 'Failed. Nothing was removed', refused_switched_off: 'Not run, because cleanup is off' };
const total = (c: any) => Object.keys(KIND).reduce((n, k) => n + (c?.[k] ?? 0), 0);
const say = (l: any) => l.kind === 'period_changed' ? `${KIND[l.counts.category]?.[0]}: ${l.counts.from_days} to ${l.counts.to_days} days` : l.counts && Object.keys(l.counts).length ? Object.keys(KIND).map(k => `${KIND[k][0]}: ${l.counts[k] ?? 0}`).join(', ') : l.error ? `Error code ${l.error}` : '';

export default function Cleanup() {
  const { d, wait, load } = useAsk('staff_cleanup', {}), [seen, setSeen] = useState<any>(null), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [word, setWord] = useState('');
  if (!d) return wait;
  if (!d.installed) return <><Heading sub="Expired codes and links already stop working without it.">Temporary-data cleanup</Heading><div className="card notice"><h2>Cleanup is not installed</h2><p>Nothing is removed automatically, and nothing can be removed from this page. The cleanup is an optional database script that needs its own approval.</p></div></>;
  const act = async (action: string, body: object, done: (r: any) => string) => { setBusy(true); setErr(''); setMsg(''); try { const r = await ask(action, body, false); setMsg(done(r)); await load(); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  const period = (e: FormEvent<HTMLFormElement>, category: string) => { e.preventDefault(); act('staff_cleanup_period', { category, days: Number(new FormData(e.currentTarget).get('days')) }, () => { setSeen(null); return 'Waiting period saved.'; }); };
  return <><Heading sub="Removes only the four kinds of temporary records below. Learners, consents, assessments, answers, reports, observations, consultations, enrolments, progress and audit records are never touched.">Temporary-data cleanup</Heading>
    <div className={`card ${d.enabled ? '' : 'notice'}`}><h2>Cleanup is {d.enabled ? 'on' : 'off'}</h2><p>{d.enabled ? 'A cleanup can be started below. A daily run at 3:00 a.m. Eastern Time happens only if it has also been scheduled.' : 'Nothing is removed while it is off. You can still look at a preview.'}</p>
      {d.enabled ? <button className="btn" disabled={busy} onClick={() => act('staff_cleanup_switch', { on: false }, () => 'Cleanup is now off.')}>Switch off</button>
        : <details><summary>Switch on</summary><p>Do this only after you have read the test report and looked at a preview.</p><Field label="Type TURN ON to confirm">{a => <input {...a} value={word} onChange={e => setWord(e.target.value)} autoComplete="off" />}</Field><button className="btn alt" disabled={busy || word !== 'TURN ON'} onClick={() => act('staff_cleanup_switch', { on: true, confirm: word }, () => { setWord(''); return 'Cleanup is now on. Nothing has been removed yet.'; })}>Switch on</button></details>}</div>
    <Alert>{err}</Alert><p role="status" className="saved">{msg}</p>
    <h2>Preview</h2><p>Counts what a cleanup would remove now. It removes nothing.</p><div className="acts"><button className="btn" disabled={busy} onClick={() => act('staff_cleanup_preview', {}, r => { setSeen(r.counts); return `Preview ready: ${total(r.counts)} records could be removed. Nothing was removed.`; })}>Preview cleanup</button>
      {d.enabled && <button className="btn alt" disabled={busy || !seen || !total(seen)} onClick={() => act('staff_cleanup_run', {}, r => { setSeen(null); return r.outcome === 'completed' ? `Cleanup completed: ${total(r.counts)} records removed.` : r.outcome === 'busy' ? 'Another cleanup is running. Please try again in a minute.' : ENDED[r.outcome] ?? 'The cleanup did not run.'; })}>Remove these records now</button>}</div>
    <h2>Waiting periods</h2><ul className="items">{d.rules.map((r: any) => <li key={r.category} className="card"><h3>{KIND[r.category][0]}</h3><p>{KIND[r.category][1]}</p>{seen && <p><b>{seen[r.category]}</b> could be removed now.</p>}
      <form className="inline" onSubmit={e => period(e, r.category)}><Field label={`Days to wait ${KIND[r.category][2]}`} note={`At least ${r.minimum} ${r.minimum === 1 ? 'day' : 'days'}, at most 365.`}>{a => <input {...a} key={r.days} name="days" type="number" min={r.minimum} max={365} defaultValue={r.days} required />}</Field><button className="btn alt" disabled={busy} aria-label={`Save the waiting period for ${KIND[r.category][0].toLowerCase()}`}>Save</button></form></li>)}</ul>
    <h2>Activity log</h2>{d.log.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Activity log"><table><thead><tr>{['Date', 'What', 'Outcome', 'Records', 'By'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{d.log.map((l: any) => <tr key={l.id}><td>{when(l.at)}</td><td>{DID[l.kind]}</td><td>{ENDED[l.outcome]}</td><td className="wrap">{say(l)}</td><td>{l.by ?? 'Automatic'}</td></tr>)}</tbody></table></div> : <p className="empty">Nothing has been recorded yet.</p>}
  </>;
}
/** Gives a family more time for an unfinished assessment. Saved answers stay as they are. */
export function MoreTime({ id, session: s, done }: { id: number; session: any; done: () => void }) {
  const [err, setErr] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setErr(''); try { const r = await ask('staff_extend', { id, days: Number(f.get('days')), reason: f.get('reason') }, false); setMsg(`The family can continue until ${when(r.resumeUntil)}.`); done(); } catch (x) { setErr((x as Error).message); } setBusy(false); };
  return <section className="card"><h2>Give more time</h2><p>A family can normally continue for 14 days after the last activity ({when(s.lastActivity)}). You can reopen or extend this assessment. Every saved answer is kept.{s.resumeUntil && ` It is open until ${when(s.resumeUntil)}.`}</p><Alert>{err}</Alert><p role="status" className="saved">{msg}</p>
    <form onSubmit={go}><Field label="Days from today" note="Between 1 and 60.">{a => <input {...a} name="days" type="number" min={1} max={60} defaultValue={14} required />}</Field><Field label="Reason">{a => <input {...a} name="reason" maxLength={500} required />}</Field><button className="btn" disabled={busy}>Reopen or extend</button></form><p className="note">The family confirms their email address again and then chooses to continue.</p></section>;
}
