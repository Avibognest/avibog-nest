import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, call, gradeName } from './api';
import { API_URL, CONTACT } from './settings';
import { Alert, Field, Heading, Loading, Shell } from './ui';
import { keepToken } from './Assess';
import { ConsentStep, ConsentWait, passing, type Consent, type Method } from './Consent';

export interface Config { open: boolean; emailReady: boolean; subjects: string[]; consents: Record<string, string>; methods: Method[]; contactEmail: string; durations: { minGrade: number; maxGrade: number; min: number; max: number }[]; bothDurations?: { minGrade: number; maxGrade: number; min: number; max: number }[]; curricula: { code: string; name: string }[] }
const SUBJECTS: [string, string][] = [['math', 'Mathematics'], ['ela', 'English Language Arts'], ['combined', 'Mathematics and English together']];
function useConfig() {
  const [c, set] = useState<Config | null | 'none'>(null);
  useEffect(() => { if (!API_URL) set('none'); else call<Config>('config', {}, { retry: true }).then(set, () => set('none')); }, []);
  return c;
}
const NotOpen = () => <div className="card notice"><h2>Online assessments are not open yet</h2><p>We are still preparing the online diagnostic. You can ask for a tutor-guided assessment now by emailing <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></div>;

export function Landing() {
  const c = useConfig(), on = c && c !== 'none' && c.open;
  const times = c && c !== 'none' ? c.durations : [{ minGrade: 0, maxGrade: 2, min: 10, max: 15 }, { minGrade: 3, maxGrade: 5, min: 15, max: 20 }, { minGrade: 6, maxGrade: 8, min: 20, max: 25 }];
  return <Shell wide>
    <section className="hero"><img src="./logo.png" width="220" height="220" alt="Avibog Nest. Guiding early growth from heart to home." />
      <div><p className="kicker">Avibog Nest Educational Services</p><Heading>Learning Diagnostic Assessment</Heading>
        <p className="lede">Every child learns differently. Our diagnostic assessment helps us understand what your child knows, identify foundational learning gaps and determine the most appropriate next steps for academic support.</p>
        <p><b>Understanding first. Confidence always.</b></p>
        {c === null ? <Loading what="Checking availability" /> : on && <p><a className="btn big" href="#/start">Start Assessment</a></p>}</div></section>
    {c !== null && !on && <NotOpen />}
    <div className="cols">
      <section className="card"><h2>What it covers</h2><p>Kindergarten to Grade 8. Questions adapt to your child’s answers, one skill at a time.</p>
        <ul className="plain">{SUBJECTS.map(([k, n]) => <li key={k}><b>{n}</b>{on && !c.subjects.includes(k) && <span className="tag">In preparation</span>}</li>)}</ul>
        <h3>Estimated time for one subject</h3><ul className="plain">{times.map(t => <li key={t.minGrade}>{gradeName(t.minGrade)} to Grade {t.maxGrade}: {t.min} to {t.max} minutes</li>)}</ul>{on && !!c.bothDurations?.length && <p>There is also a shorter screening of both subjects together, which takes about 30 minutes.</p>}</section>
      <section className="card"><h2>For parents and guardians</h2><ul>
        <li>Stay nearby and allow plenty of time to think.</li><li>Please do not give answers, teach the topic or show whether an answer is right or wrong.</li><li>You can read questions aloud and type an answer your child says.</li><li>Tell us when you helped, or when a topic has not been taught yet.</li><li>Take a break at any time. You can come back later.</li></ul></section>
      <section className="card"><h2>What happens afterwards</h2><p>We confirm by email that the answers arrived. An Avibog Nest educator then reviews them before a detailed report is sent to you. You will not see automatic scores.</p>
        <p>This is an informal, educational assessment. It is not a standardized test or a clinical evaluation, and it does not produce grade-equivalent scores.</p></section>
      <section className="card"><h2>Your privacy</h2><p>We ask only for what we need: your name and email address, and your child’s first name, age, grade and learning needs. We never ask for your child’s email, home address or school address.</p><p>You read and give your consent first. Then we check that it came from you. Your child cannot begin before that. There is no advertising and no tracking, and you can take back your consent at any time.</p><p><a href="#/policy/children">Children’s Privacy and Data Protection Policy</a><br /><a href="#/privacy">Privacy page for parents</a></p></section>
    </div></Shell>;
}

type Learner = { code: string; firstName: string; age: number; grade: number };
interface Assigned { id: number; firstName: string; kind: string; subject: string; closesOn: string; minutes: [number, number]; accommodations: string | null }
type Unfinished = { id: number; firstName: string; subject: string; answered: number; startedAt: string };
export function Start() {
  const c = useConfig();
  const [step, setStep] = useState<'parent' | 'code' | 'who' | 'consent' | 'wait' | 'child' | 'ready'>(passing.home ? 'who' : 'parent');
  const [p, setP] = useState({ name: '', email: '', confirmEmail: '', phone: '', website: '' }), [code, setCode] = useState('');
  const [v, setV] = useState<{ token: string; learners: Learner[]; unfinished: Unfinished[]; assigned: Assigned[]; consents: Consent[] } | null>(() => passing.home), [asked, setAsked] = useState({ reference: '', method: '', next: '', firstName: '' }), [fresh, setFresh] = useState(''), [who, setWho] = useState<Learner | null>(null);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [ready, setReady] = useState({ firstName: '', resumed: false });
  const run = async (f: () => Promise<void>) => { if (busy) return; setBusy(true); setErr(''); setNote(''); try { await f(); } catch (e) { setErr(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); if (e instanceof ApiError && e.code === 'session_expired') setStep('parent'); } finally { setBusy(false); } };
  if (c === null) return <Shell><Loading /></Shell>;
  if (c === 'none' || !c.open) return <Shell><Heading>Learning Diagnostic</Heading><NotOpen /></Shell>;
  const n = { parent: 1, code: 2, who: 3, consent: 3, wait: 3, child: 4, ready: 5 }[step];
  // A child goes on only with a consent that is verified and up to date. The server checks this again.
  const choose = (l: Learner | null, home = v!) => { setErr(''); setWho(l); setFresh(''); setStep(l && home.consents.some(x => x.code === l.code && x.current) ? 'child' : 'consent'); }, waiting = (v?.consents ?? []).filter(x => x.current && !x.code);
  const set = (k: keyof typeof p) => ({ value: p[k], onChange: (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value }) });
  const send = () => run(async () => { await call('start_verification', p); setStep('code'); setCode(''); });
  return <Shell><p className="steps">Step {n} of 5</p><Alert>{err}</Alert><p role="status" className="saved">{note}</p>
    {step === 'parent' && <form key="p" onSubmit={e => { e.preventDefault(); send(); }} noValidate><Heading sub="Please give your own details first. We send a code to your email so that only you receive your child’s report.">About you</Heading>
      <Field label="Your full name">{a => <input {...a} {...set('name')} autoComplete="name" maxLength={120} required />}</Field>
      <Field label="Your email address">{a => <input {...a} {...set('email')} type="email" autoComplete="email" maxLength={254} required />}</Field>
      <Field label="Type your email address again">{a => <input {...a} {...set('confirmEmail')} type="email" autoComplete="off" maxLength={254} required />}</Field>
      <Field label="Phone number" optional>{a => <input {...a} {...set('phone')} type="tel" autoComplete="tel" maxLength={40} />}</Field>
      <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" {...set('website')} /></label></div>
      <button className="btn big" disabled={busy}>{busy ? 'Sending…' : 'Send my code'}</button></form>}
    {step === 'code' && <form key="c" onSubmit={e => { e.preventDefault(); run(async () => { const r = await call('verify_code', { ...p, code }); setV(r); setStep(r.learners.length || r.unfinished.length || r.assigned?.length || r.consents.some((x: Consent) => x.current) ? 'who' : 'consent'); }); }}><Heading sub={<>We sent a six-digit code to <b>{p.email}</b>. It can take a minute to arrive, and it may be in your spam folder.</>}>Check your email</Heading>
      <Field label="Six-digit code">{a => <input {...a} className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={e => setCode(e.target.value)} required />}</Field>
      <button className="btn big" disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</button>
      <p className="links"><button type="button" className="link" disabled={busy} onClick={() => run(async () => { await call('start_verification', p); setCode(''); setNote('We sent a new code.'); })}>Send a new code</button><button type="button" className="link" onClick={() => { setErr(''); setStep('parent'); }}>Change my email address</button></p></form>}
    {step === 'who' && v && <div key="w"><Heading>Who is taking the assessment?</Heading>
      {v.assigned?.length > 0 && <section className="card"><h2>Prepared for your child</h2>{v.assigned.map(a => <div key={a.id}><p><b>{a.firstName}</b>, {a.subject}. {a.kind === 'monthly_independent' ? 'This monthly assessment shows what your child can do alone.' : 'This short follow-up helps us understand the first results better.'} About {a.minutes[0]} to {a.minutes[1]} minutes. It is open until {new Date(`${a.closesOn}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'long' })}.</p>{a.accommodations && <p>Agreed support: {a.accommodations}</p>}<button className="btn" disabled={busy} onClick={() => run(async () => { const r = await call('start_assigned', { token: v.token, id: a.id }); keepToken(r.token); setReady({ firstName: r.firstName, resumed: false }); setStep('ready'); })}>Begin with {a.firstName}</button></div>)}</section>}
      {v.unfinished.length > 0 && <section className="card"><h2>Continue an unfinished assessment</h2>{v.unfinished.map(u => <p key={u.id} className="rowline"><span><b>{u.firstName}</b>, {u.subject}. {u.answered} answered.</span><button className="btn" disabled={busy} onClick={() => run(async () => { const r = await call('resume', { token: v.token, sessionId: u.id }); keepToken(r.token); setReady({ firstName: r.firstName, resumed: true }); setStep('ready'); })}>Continue</button></p>)}</section>}
      <section className="card"><h2>Start a new assessment</h2><div className="stack">{v.learners.map(l => <button key={l.code} className="btn alt" onClick={() => choose(l)}>{l.firstName}, {gradeName(l.grade)}</button>)}{waiting.map(x => <button key={x.reference} className="btn" onClick={() => { setWho(null); setFresh(x.firstName); setStep('child'); }}>Go on with {x.firstName}</button>)}<button className="btn alt" onClick={() => choose(null)}>Add a child</button></div></section></div>}
    {step === 'consent' && v && <ConsentStep key={who?.code ?? 'new'} token={v.token} who={who} methods={c.methods} statements={c.consents} given={r => { setAsked(r); setStep('wait'); }} />}
    {step === 'wait' && v && <ConsentWait token={v.token} {...asked} go={h => { setV(h); setFresh(asked.firstName); setStep('child'); }} />}
    {step === 'child' && v && <ChildForm key={who?.code ?? 'new'} c={c} who={who} name={fresh} busy={busy} submit={b => run(async () => { const r = await call('start_assessment', { token: v.token, learnerCode: who?.code, ...b }); keepToken(r.token); setReady({ firstName: r.firstName, resumed: r.resumed }); setStep('ready'); })} />}
    {step === 'ready' && <div key="r"><Heading>{ready.resumed ? `Welcome back. ${ready.firstName} can carry on.` : `${ready.firstName} is ready to begin`}</Heading>
      <section className="card"><h2>Before you hand over</h2><ul><li>Find a quiet place, with paper and a pencil if your child likes to use them.</li><li>You may read questions aloud and type what your child says.</li><li>Please do not give answers, hints or signs that an answer is right or wrong.</li><li>If you do help, tick “An adult gave a hint or explained this one”.</li><li>If something has not been taught yet, choose “We have not learned this yet”. It is not counted as a mistake.</li><li>Choose “Take a break” at any time.</li></ul></section>
      <a className="btn big" href="#/assessment" onClick={() => { passing.home = null; }}>{ready.resumed ? 'Continue' : `Hand over to ${ready.firstName}`}</a></div>}
  </Shell>;
}

function ChildForm({ c, who, name, busy, submit }: { c: Config; who: Learner | null; name: string; busy: boolean; submit: (b: object) => void }) {
  const go = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; const { subject, ...learner } = f; submit({ learner, subject }); };
  const area = (name: string, label: string, max: number, note?: string) => <Field label={label} optional note={note}>{a => <textarea {...a} name={name} maxLength={max} rows={2} />}</Field>;
  return <form onSubmit={go}><Heading>About your child</Heading>
    <div className="pair"><Field label="First name">{a => <input {...a} name="firstName" defaultValue={who?.firstName || name} maxLength={60} autoComplete="off" required readOnly={!!(who || name)} />}</Field>
      <Field label="Age">{a => <input {...a} name="age" type="number" min={3} max={18} defaultValue={who?.age} required />}</Field></div>
    <div className="pair"><Field label="Current grade">{a => <select {...a} name="grade" defaultValue={who?.grade ?? ''} required><option value="" disabled>Choose a grade</option>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(g => <option key={g} value={g}>{gradeName(g)}</option>)}</select>}</Field>
      <Field label="Point in the school year">{a => <select {...a} name="yearPoint" defaultValue="" required><option value="" disabled>Choose one</option><option value="beginning">Beginning</option><option value="middle">Middle</option><option value="end">End</option></select>}</Field></div>
    <fieldset><legend>Subject</legend>{SUBJECTS.map(([k, n], i) => { const open = c.subjects.includes(k); return <label key={k} className={`pick ${open ? '' : 'off'}`}><input type="radio" name="subject" value={k} disabled={!open} defaultChecked={open && i === SUBJECTS.findIndex(s => c.subjects.includes(s[0]))} required /><span>{n}{!open && <span className="tag">In preparation</span>}</span></label>; })}{!!c.bothDurations?.length && <label className="pick"><input type="radio" name="subject" value="both" required /><span>Both subjects, shorter<br /><small>About 30 minutes, with a rest between the two halves. Fewer skills are checked in each subject, and there is no writing task.</small></span></label>}</fieldset>
    {area('concerns', 'What concerns you about your child’s learning?', 2000)}
    {area('supportTopics', 'Topics your child needs help with', 2000)}
    <details><summary>Add more details (optional)</summary>
      <Field label="Curriculum" optional>{a => <select {...a} name="curriculum" defaultValue=""><option value="">I am not sure</option>{c.curricula.map(x => <option key={x.code} value={x.name}>{x.name}</option>)}</select>}</Field>
      <div className="pair"><Field label="Country" optional>{a => <input {...a} name="country" maxLength={80} autoComplete="off" />}</Field><Field label="State or region" optional>{a => <input {...a} name="region" maxLength={80} autoComplete="off" />}</Field></div>
      {area('topicsTaught', 'Topics already taught this year', 2000)}{area('previousTutoring', 'Previous tutoring', 1000)}{area('accommodations', 'Support your child normally uses', 1000, 'For example, extra time or questions read aloud. Please do not include medical details.')}
      <h2 className="ask">Questions for your child</h2>{area('enjoys', 'Which subjects do you enjoy?', 500)}{area('findsHard', 'Which subjects are difficult?', 500)}{area('wantsHelp', 'What would you like help with?', 500)}</details>
    <p className="note">You gave your consent for this. Only the fields without “optional” are needed. <a href="#/policy/privacy" target="_blank" rel="noopener">Privacy Policy<span className="sr"> (opens in a new tab)</span></a></p>
    <button className="btn big" disabled={busy}>{busy ? 'Saving…' : 'Continue'}</button></form>;
}
