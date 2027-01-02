// The parent reads the notice, agrees, and then shows in a second step that an adult gave the consent.
import { useEffect, useState } from 'react';
import { ApiError, call } from './api';
import { usePolicy, Words } from './Policies';
import { CONTACT } from './settings';
import { Alert, Field, Heading, Loading, Shell } from './ui';

export interface Method { code: string; name: string; parent: string }
export interface Consent { reference: string; status: string; method: string; firstName: string; code: string | null; current: boolean; expired: boolean; version: string; givenAt: string; verifiedAt: string | null; withdrawnAt: string | null }
export interface FamilyHome { token: string; consents: Consent[]; learners: { code: string; firstName: string; age: number; grade: number }[]; unfinished: any[]; assigned: any[] }
/** Kept in memory only, never on the device: a parent who has just confirmed can go on without a new code. */
export const passing: { home: FamilyHome | null } = { home: null };
const Read = ({ to, children }: { to: string; children: string }) => <a href={`#/policy/${to}`} target="_blank" rel="noopener">{children}<span className="sr"> (opens in a new tab)</span></a>;

/** Before this step we hold only the parent's name and email address. Here the child's first name is added, so that the consent can name the child. */
export function ConsentStep({ token, who, methods, statements, given }: { token: string; who: { code: string; firstName: string } | null; methods: Method[]; statements: Record<string, string>; given: (r: { reference: string; method: string; next: string; firstName: string }) => void }) {
  const t = usePolicy('consent'), [f, setF] = useState({ firstName: who?.firstName ?? '', signedName: '', relationship: '', method: methods.length === 1 ? methods[0].code : '' }), [ok, setOk] = useState<Record<string, boolean>>({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false); if (!t) return <Loading />;
  const set = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return <><Heading sub="Nothing about your child has been collected yet. Please read this first. You are free to say no.">Your consent</Heading>
    <section className="card"><Words text={t.body} /><p>More detail: <Read to="privacy">Privacy Policy</Read>, <Read to="children">Children’s Privacy and Data Protection Policy</Read>, <Read to="retention">Data Retention and Deletion Policy</Read>, <Read to="terms">Terms of Use</Read>.</p><p className="note">Agreement version {t.version}</p></section>
    <form onSubmit={async e => { e.preventDefault(); if (busy) return; setBusy(true); setErr(''); try { const r = await call('consent_give', { token, learnerCode: who?.code, ...f, consents: ok, version: t.version }); given({ ...r, firstName: f.firstName }); } catch (x) { setErr(x instanceof ApiError ? x.message : 'Something went wrong. Please try again.'); } finally { setBusy(false); } }}>
      <Field label="Your child’s first name">{a => <input {...a} {...set('firstName')} maxLength={60} autoComplete="off" required readOnly={!!who} />}</Field>
      <Field label="Your relationship to the child">{a => <select {...a} {...set('relationship')} required><option value="" disabled>Choose one</option><option value="parent">Parent</option><option value="legal_guardian">Legal guardian</option></select>}</Field>
      <fieldset className="consent"><legend>I agree</legend><p className="note">All five are needed for this service. We do not ask for any other permission, such as photos, advertising or research, and we do not give your child’s information to others for their own use.</p>{Object.entries(statements).map(([k, v]) => <label key={k} className="check"><input type="checkbox" required checked={!!ok[k]} onChange={e => setOk({ ...ok, [k]: e.target.checked })} /><span>{v}</span></label>)}</fieldset>
      <fieldset><legend>How we check that you are the parent</legend>{methods.map(m => <label key={m.code} className="pick"><input type="radio" name="method" required value={m.code} checked={f.method === m.code} onChange={() => setF({ ...f, method: m.code })} /><span><b>{m.name}</b><br /><small>{m.parent}</small></span></label>)}</fieldset>
      <Field label="Type your full name to sign">{a => <input {...a} {...set('signedName')} maxLength={120} autoComplete="name" required />}</Field><Alert>{err}</Alert>
      <button className="btn big" disabled={busy}>{busy ? 'Saving…' : 'I agree'}</button></form></>;
}
export function ConsentWait({ token, reference, method, next, go }: { token: string; reference: string; method: string; next: string; go: (h: FamilyHome) => void }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), mail = method === 'email_plus';
  const look = async () => { setBusy(true); setErr(''); try { const h = await call<FamilyHome>('privacy_home', { token }), c = h.consents.find(x => x.reference === reference); if (c?.current) go({ ...h, token }); else setErr(mail ? 'Your consent is not confirmed yet. Please open the new email from us and confirm it there.' : 'We have not finished this check yet.'); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return <><Heading>{mail ? 'One more step: check your email again' : 'One more step'}</Heading><Alert>{err}</Alert><section className="card"><p>{next}</p><p>Your reference is <b>{reference}</b>.</p>{mail ? <p>The link in the email works for seven days. Your child cannot begin before you confirm.</p> : <p>Please write to <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(`Consent ${reference}`)}`}>{CONTACT}</a> with this reference{method === 'signed_form' ? ' and the signed page' : ' and some times that suit you'}. You can close this page. Come back with the same email address when we have told you that the check is complete.</p>}</section>
    <div className="stack"><button className="btn big" disabled={busy} onClick={look}>{busy ? 'Checking…' : mail ? 'I have confirmed' : 'Check again'}</button>{method === 'signed_form' && <PrintForm />}</div></>;
}
function PrintForm() { const t = usePolicy('consent'); return <button className="btn alt" disabled={!t} onClick={() => saveRecord(`${t!.title}, version ${t!.version}`, [{ title: 'Please complete and sign', rows: [['Child’s first name', ''], ['Parent’s or legal guardian’s full name', ''], ['Relationship to the child', ''], ['Reference', ''], ['Date', ''], ['Signature', '']] }], t!.body)}>Download the form to print</button>; }

/** The link in the second email. Opening it confirms nothing: a person has to press the button. */
export function ConsentConfirm({ token }: { token: string }) {
  const [c, setC] = useState<{ reference: string; givenAt: string; version: string } | null>(null), [err, setErr] = useState(''), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [done, setDone] = useState<{ reference: string } | null>(null);
  useEffect(() => { call('consent_open', { token }, { retry: true }).then(setC, e => setErr(e.message)); }, [token]);
  if (done) return <Shell><Heading>Thank you. Your consent is confirmed.</Heading><p>Reference <b>{done.reference}</b>. You can read, save or print your consent record on our <a href="#/privacy">privacy page</a>, and take your consent back there at any time.</p><p>If the first page is still open, go back to it and choose “I have confirmed”. Otherwise, continue here.</p><a className="btn big" href="#/start">Continue</a></Shell>;
  if (!c) return <Shell>{err ? <><Heading>This link cannot be used</Heading><Alert>{err}</Alert><a className="btn" href="#/start">Start again</a></> : <Loading />}</Shell>;
  return <Shell><Heading>Confirm your consent</Heading><p>On {new Date(c.givenAt).toLocaleDateString(undefined, { dateStyle: 'long' })} someone used your email address to agree to a learning diagnostic for a child. The reference is <b>{c.reference}</b>.</p><Alert>{err}</Alert>
    <section className="card"><label className="check"><input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} /><span>I am an adult and the child’s parent or legal guardian. I gave this consent. I read the agreement, version {c.version}.</span></label><button className="btn big" disabled={!sure || busy} onClick={async () => { setBusy(true); setErr(''); try { const r = await call('consent_confirm', { token, agree: true }); passing.home = { ...await call<FamilyHome>('privacy_home', { token: r.token }), token: r.token }; setDone(r); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } }}>{busy ? 'Saving…' : 'Yes, I confirm'}</button></section>
    <p>If this was not you, close this page. Nothing will be collected, and you can write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></Shell>;
}
export type Section = { title: string; rows: [string, string][] };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Makes a page on the parent's own device. Nothing is sent anywhere. */
export function saveRecord(title: string, sections: Section[], agreement = '') {
  const words = agreement.split('\n').map(l => l.trim()).filter(Boolean).map(l => (l.startsWith('## ') ? `<h2>${esc(l.slice(3))}</h2>` : l.startsWith('- ') ? `<p class="b">• ${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`)).join('');
  const html = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#1E1E1E;max-width:760px;margin:2rem auto;padding:0 1rem}h1,h2{color:#3B1C78}header{border-bottom:4px solid #F2A21B}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #d9cfc2;padding:.5rem}th{width:42%;font-weight:600}.b{margin:.2rem 0 .2rem 1rem}</style><header><p>Avibog Nest Educational Services</p><h1>${esc(title)}</h1></header>${sections.map(s => `<h2>${esc(s.title)}</h2><table>${s.rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(String(v))}</td></tr>`).join('')}</table>`).join('')}${words}<p>${esc(CONTACT)}</p></html>`;
  const u = URL.createObjectURL(new Blob([html], { type: 'text/html' })), a = document.createElement('a'); a.href = u; a.download = `${title.replace(/[^\w-]+/g, '-')}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
