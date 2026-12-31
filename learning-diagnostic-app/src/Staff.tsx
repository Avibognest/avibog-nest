import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, gradeName } from './api';
import { ask, auth, nice, useAsk, when } from './staff-kit';
import Review from './Review';
import Cleanup, { MoreTime } from './Cleanup';
import ReportReview from './ReportReview';
import { Results, RubricForm, ScoreForm } from './Evidence';
import { Passage } from './passage';
import { API_URL } from './settings';
import { Alert, Field, Heading, Loading, Shell } from './ui';
import { MathText, Visual } from './visuals';

const SUBJ: Record<string, string> = { math: 'Mathematics', ela: 'English', combined: 'Combined' };
const Status = ({ s }: { s: string }) => <span className={`status s-${s}`}>{nice(s)}</span>;

export default function Staff({ path }: { path: string[] }) {
  const [state, setState] = useState<'load' | 'signin' | 'second' | 'in'>('load'), [me, setMe] = useState<{ name: string; admin: boolean; roles: string[] } | null>(null), [err, setErr] = useState('');
  const check = useCallback(async () => {
    if (!auth || !API_URL) return; setErr('');
    const { data } = await auth.getSession(); if (!data.session) return setState('signin');
    const { data: a } = await auth.mfa.getAuthenticatorAssuranceLevel(); if (a?.currentLevel !== 'aal2') return setState('second');
    try { setMe(await ask('staff_me')); setState('in'); } catch (e) { setErr(e instanceof ApiError ? e.message : 'Sign-in could not be checked.'); await auth.signOut(); setState('signin'); }
  }, []);
  useEffect(() => { check(); }, [check]);
  if (!auth || !API_URL) return <Shell><Heading>Staff dashboard</Heading><div className="card notice"><h2>Not connected yet</h2><p>The secure staff sign-in has not been connected to this website yet, so no records can be shown here.</p></div></Shell>;
  if (state === 'load') return <Shell><Loading /></Shell>;
  if (state !== 'in' || !me) return <Shell><Alert>{err}</Alert>{state === 'signin' ? <SignIn next={check} /> : <Second next={check} />}</Shell>;
  const out = async () => { await auth!.signOut(); setMe(null); setState('signin'); location.hash = '#/staff'; };
  const [page = 'overview', id] = path, nav = [['overview', 'Overview'], ['learners', 'Learners'], ['questions', 'Question bank'], ...(me.roles.some(r => r === 'super_admin' || r === 'question_reviewer') ? [['review', 'Review questions']] : []), ...(me.roles.includes('super_admin') ? [['cleanup', 'Cleanup']] : [])];
  return <Shell wide right={<div className="who"><span>{me.name}</span><button className="btn quietbtn" onClick={out}>Sign out</button></div>}>
    <nav className="tabs" aria-label="Dashboard">{nav.map(([k, n]) => <a key={k} href={`#/staff/${k}`} aria-current={page === k || (k === 'learners' && ['learner', 'assessment', 'report'].includes(page)) ? 'page' : undefined}>{n}</a>)}</nav>
    {page === 'overview' && <Overview />}{page === 'learners' && <Learners />}{page === 'learner' && id && <Learner key={id} code={id} />}{page === 'assessment' && id && <Session key={id} id={Number(id)} admin={me.admin} />}{page === 'report' && id && <ReportReview key={id} id={Number(id)} />}{page === 'questions' && <Coverage />}{page === 'review' && <Review />}{page === 'cleanup' && <Cleanup />}
  </Shell>;
}
function SignIn({ next }: { next: () => void }) {
  const [err, setErr] = useState(''), [note, setNote] = useState(''), [email, setEmail] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setBusy(true); setErr(''); const password = String(new FormData(e.currentTarget).get('password')); const { error } = await auth!.signInWithPassword({ email, password }); setBusy(false); if (error) setErr('That email address or password is not correct.'); else next(); };
  const forgot = async () => { setErr(''); if (!email) return setErr('Type your email address first.'); const { error } = await auth!.resetPasswordForEmail(email); if (error) setErr('We could not send the reset email just now. Please try again later.'); else setNote('If this address has a staff account, a password reset email is on its way.'); };
  return <form onSubmit={go}><Heading sub="For authorized Avibog Nest staff only.">Staff sign-in</Heading><Alert>{err}</Alert><p role="status" className="saved">{note}</p><Field label="Email address">{a => <input {...a} type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />}</Field><Field label="Password">{a => <input {...a} name="password" type="password" autoComplete="current-password" required />}</Field><button className="btn big" disabled={busy}>{busy ? 'Checking…' : 'Sign in'}</button><p className="links"><button type="button" className="link" onClick={forgot}>I forgot my password</button></p></form>;
}
function Second({ next }: { next: () => void }) {
  const [f, setF] = useState<{ id: string; qr?: string; secret?: string } | null>(null), [err, setErr] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { let on = true; (async () => { const { data } = await auth!.mfa.listFactors(); const v = data?.totp?.[0]; if (v) return on && setF({ id: v.id });
    for (const x of data?.all ?? []) if (x.status !== 'verified') await auth!.mfa.unenroll({ factorId: x.id });
    const { data: e, error } = await auth!.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator app' }); if (!on) return; if (error || !e || e.type !== 'totp') setErr('The second step could not be prepared. Please try again.'); else setF({ id: e.id, qr: e.totp.qr_code, secret: e.totp.secret }); })(); return () => { on = false; }; }, []);
  const go = async (e: FormEvent) => { e.preventDefault(); if (!f) return; setBusy(true); setErr(''); const { error } = await auth!.mfa.challengeAndVerify({ factorId: f.id, code: code.replace(/\s/g, '') }); setBusy(false); if (error) setErr('That code is not correct. Please use the newest code in your app.'); else next(); };
  return <form onSubmit={go}><Heading sub="This second step protects children’s records even if a password is stolen.">Second sign-in step</Heading><Alert>{err}</Alert>{!f && !err ? <Loading /> : null}
    {f?.qr && <section className="card"><h2>Set up once</h2><ol><li>Install an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.</li><li>In the app, choose to add an account and scan this picture.</li><li>Type the six-digit code that the app shows.</li></ol><img className="qr" src={f.qr} alt="Setup picture for your authenticator app" /><p className="note">If you cannot scan it, type this key into the app: <code>{f.secret}</code></p></section>}
    {f && <><Field label="Six-digit code from your authenticator app">{a => <input {...a} className="code" inputMode="numeric" autoComplete="one-time-code" value={code} maxLength={7} onChange={e => setCode(e.target.value)} required />}</Field><button className="btn big" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button></>}</form>;
}
const Table = ({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) => rows.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Table"><table><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div> : <p className="empty">{empty}</p>;

function Overview() {
  const { d, wait, load } = useAsk('staff_overview', {}), [msg, setMsg] = useState(''); if (!d) return wait; const c = d.counts;
  const tiles: [string, number, string][] = [['Prospective learners', c.learners, 'All learner records'], ['Assessments started', c.started, 'Every assessment, in any state'], ['In progress', c.inProgress, 'Active in the last 24 hours'], ['Incomplete', c.incomplete, 'No activity for 24 hours'], ['Submitted', c.submitted, c.started ? `${c.submitted} of ${c.started} started` : 'None started yet'], ['Awaiting review', c.awaitingReview, 'Submitted, not yet reviewed']];
  return <><Heading>Overview</Heading>
    {d.mail && (d.mail.waiting > 0 || d.mail.failed > 0) && <div className="card notice"><h2>Emails need attention</h2><p>{d.mail.waiting > 0 && `${d.mail.waiting} waiting because no email service is connected. `}{d.mail.failed > 0 && `${d.mail.failed} could not be sent. `}Every assessment is safely saved.</p>{d.emailReady && <button className="btn" onClick={async () => { try { const r = await ask('staff_retry_emails'); setMsg(`${r.accepted} accepted, ${r.failed} failed.`); load(); } catch (e) { setMsg((e as Error).message); } }}>Try sending again</button>}</div>}<p role="status" className="saved">{msg}</p>
    <dl className="tiles">{tiles.map(([n, v, note]) => <div key={n}><dt>{n}</dt><dd>{v}<small>{note}</small></dd></div>)}</dl>
    <div className="cols">{d.admin && <section className="card"><h2>Notifications</h2>{d.notifications.length ? <ul className="notes">{d.notifications.map((n: any) => <li key={n.id} className={n.read ? '' : 'new'}><a href={`#/staff/assessment/${n.sessionId}`} onClick={() => !n.read && ask('staff_mark_read', { id: n.id }).catch(() => undefined)}>{!n.read && <b>New. </b>}{n.message}</a><small>{when(n.at)}</small></li>)}</ul> : <p className="empty">New submissions will appear here.</p>}</section>}
      <section className="card"><h2>Recent activity</h2>{d.recent.length ? <ul className="notes">{d.recent.map((r: any) => <li key={r.id}><a href={`#/staff/assessment/${r.id}`}>{r.firstName} ({r.code}), {gradeName(r.grade)} {SUBJ[r.subject]}</a><span><Status s={r.status} /> <small>{when(r.at)}</small></span></li>)}</ul> : <p className="empty">Assessments will appear here once families begin.</p>}</section></div></>;
}
function Learners() {
  const [q, setQ] = useState(''), [f, setF] = useState({ search: '', grade: '', status: '' }), { d, wait } = useAsk('staff_learners', f);
  useEffect(() => { const t = setTimeout(() => setF(x => ({ ...x, search: q })), 300); return () => clearTimeout(t); }, [q]);
  return <><Heading>Learners</Heading><div className="filters"><Field label="Search by code, child or parent">{a => <input {...a} type="search" value={q} onChange={e => setQ(e.target.value)} />}</Field><Field label="Grade">{a => <select {...a} value={f.grade} onChange={e => setF({ ...f, grade: e.target.value })}><option value="">All grades</option>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(g => <option key={g} value={g}>{gradeName(g)}</option>)}</select>}</Field><Field label="Status">{a => <select {...a} value={f.status} onChange={e => setF({ ...f, status: e.target.value })}><option value="">Any status</option>{['started', 'in_progress', 'incomplete', 'submitted'].map(s => <option key={s} value={s}>{nice(s)}</option>)}</select>}</Field></div>
    {!d ? wait : <Table head={['Learner code', 'Child', 'Parent', 'Grade', 'Latest assessment', 'Status', 'Report']} empty="No learners match." rows={d.learners.map((l: any) => [<a href={`#/staff/learner/${l.code}`}>{l.code}</a>, l.firstName, l.parents, gradeName(l.grade), l.sessionId ? <a href={`#/staff/assessment/${l.sessionId}`}>{SUBJ[l.subject]}, {when(l.submittedAt ?? l.startedAt)}</a> : '', <Status s={l.status} />, l.reportStatus && l.reportStatus !== 'not_started' ? <a href={`#/staff/report/${l.sessionId}`}>{nice(l.reportStatus)}</a> : ''])} />}</>;
}
const Facts = ({ xs }: { xs: [string, ReactNode][] }) => { const show = xs.filter(x => x[1] !== null && x[1] !== undefined && x[1] !== ''); return show.length ? <dl className="facts">{show.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <p className="empty">Nothing was entered.</p>; };
function Learner({ code }: { code: string }) {
  const { d, wait } = useAsk('staff_learner', { code }); if (!d) return wait; const l = d.learner;
  return <><Heading sub={`${l.code} · ${gradeName(l.grade)} · Age ${l.age}`}>{l.firstName}</Heading><div className="cols">
    <section className="card"><h2>Parent or guardian</h2>{d.guardians.map((g: any) => <Facts key={g.email} xs={[['Name', g.name], ['Email', g.email], ['Email confirmed', g.verified ? 'Yes' : 'No'], ['Phone', g.phone]]} />)}</section>
    <section className="card"><h2>Learning background</h2><Facts xs={[['Point in school year', nice(l.yearPoint)], ['Curriculum', l.curriculum], ['Location', [l.region, l.country].filter(Boolean).join(', ')], ['Parent’s concerns', l.concerns], ['Topics needing support', l.supportTopics], ['Topics already taught', l.topicsTaught], ['Previous tutoring', l.previousTutoring], ['Support normally used', l.accommodations], ['Child enjoys', l.enjoys], ['Child finds difficult', l.findsHard], ['Child wants help with', l.wantsHelp]]} /></section></div>
    <h2>Assessments</h2><Table head={['Started', 'Subject', 'Type', 'Where', 'Status', 'Answers', 'Report']} empty="No assessments yet." rows={d.sessions.map((s: any) => [when(s.startedAt), SUBJ[s.subject], nice(s.type), nice(s.mode), <Status s={s.status} />, <a href={`#/staff/assessment/${s.id}`}>Open</a>, s.submittedAt && <a href={`#/staff/report/${s.id}`}>{nice(s.reportStatus)}</a>])} />
    <h2>Consent</h2><Table head={['Consent', 'Wording version', 'Given', 'Withdrawn']} empty="No consent recorded." rows={d.consents.map((c: any) => [nice(c.type), c.version, when(c.at), when(c.withdrawnAt) || 'No'])} />
    <h2>Emails</h2><Table head={['Email', 'Status', 'Tries', 'Problem']} empty="No emails recorded." rows={d.emails.map((e: any) => [nice(e.template), nice(e.status), e.attempts, e.error])} />
    <h2>Status history</h2><Table head={['When', 'Area', 'Change']} empty="No changes yet." rows={d.history.map((h: any) => [when(h.at), nice(h.area), `${h.from ? `${nice(h.from)} to ` : ''}${nice(h.to)}`])} /></>;
}
const show = (a: any) => (a === null || a === undefined ? '' : Array.isArray(a) ? a.join(', ') : String(a));
function Session({ id, admin }: { id: number; admin: boolean }) {
  const { d, wait, load } = useAsk('staff_session', { id }); const f = d?.findings;
  const groups = useMemo(() => (f ? [['Secure', f.secure], ['Developing', f.developing], ['Emerging', f.emerging], ['Priority learning gaps', f.priorityGaps], ['Not yet taught', f.notYetTaught], ['Needs more evidence', f.needsMoreEvidence], ['Not assessed', f.notAssessed]] as [string, any[]][] : []), [f]);
  if (!d) return wait; const s = d.session, a = d.assistance;
  return <><Heading sub={<><a href={`#/staff/learner/${s.code}`}>{s.code}</a> · {gradeName(s.grade)} {SUBJ[s.subject]} · {nice(s.type)} · {nice(s.mode)} · <Status s={s.status} /></>}>{s.firstName}’s assessment</Heading>
    {!f ? <><div className="card notice"><p>This assessment has not been submitted yet. Answers saved so far are below.</p></div>{admin && s.mode === 'remote' && <MoreTime id={id} session={s} done={load} />}</> : <section className="card"><h2>Preliminary summary</h2><p className="note">Produced by fixed rules from the answers below. Current report status: {nice(s.reportStatus)}.</p><p><a className="btn" href={`#/staff/report/${id}`}>Open the report</a></p>
      <Facts xs={[['Independent answers correct', `${f.accuracy.correct} of ${f.accuracy.outOf}`], ['Skipped', f.accuracy.skipped], ['Not counted', `${f.excluded.warmUps} warm-up, ${f.excluded.assisted} with help, ${f.excluded.notTaught} not taught`], ['Suggested place to look first', f.suggestedStart && `${f.suggestedStart.skill} (${gradeName(f.suggestedStart.grade)}). ${f.suggestedStart.evidence}.`], ['Help reported by the family', a && ([a.readInstructions && 'read instructions', a.enteredAnswers && 'entered answers', a.providedHints && 'gave hints', a.explainedConcepts && 'explained topics', a.other].filter(Boolean).join(', ') || 'None')], ['Family says work was independent', a && (a.independent ? 'Yes (not verified by a tutor)' : 'No')]]} />
      <div className="cols">{groups.filter(g => g[1].length).map(([n, xs]) => <div key={n}><h3>{n}</h3><ul>{xs.map(x => <li key={x.skillId}>{x.skill} ({gradeName(x.grade)}){x.outOf > 0 && `: ${x.correct} of ${x.outOf}`}<br /><small>{x.nextStep}</small></li>)}</ul></div>)}</div>
      {f.errorPatterns.length > 0 && <><h3>Possible error patterns</h3><ul>{f.errorPatterns.map((e: any, i: number) => <li key={i}>{e.skill}: {e.pattern}. <small>{e.status}</small></li>)}</ul></>}
      <h3>Limits of this evidence</h3><ul>{f.limitations.map((x: string) => <li key={x}>{x}</li>)}</ul></section>}
    {f && d.results.length > 0 && <Results id={id} rows={d.results} done={load} />}
    <h2>Questions and answers</h2><ol className="items">{d.items.map((i: any) => <li key={i.id} className="card"><p className="itemtop"><b>Question {i.position}</b><span>{i.skill} ({gradeName(i.grade)}), level {i.difficulty} of 3</span><span className={`mark ${i.manual ?? i.correct ? 'yes' : 'no'}`}>{i.state === null ? 'Not answered' : i.state === 'skipped' ? 'Skipped' : i.state === 'not_taught' ? 'Reported as not taught' : i.scores ? 'Scored by a reviewer' : (i.manual ?? i.correct) === null ? 'Needs a score' : (i.manual ?? i.correct) ? 'Correct' : 'Incorrect'}</span>{i.assisted && <span className="tag">With help</span>}{i.purpose === 'warm_up' && <span className="tag">Warm-up, not counted</span>}</p>
      <p><MathText s={i.content.prompt} /></p>{i.content.passage && <details><summary>Show the text: {i.content.passage.title}</summary><Passage p={i.content.passage} /></details>}{i.content.visual && <details><summary>Show the picture</summary><Visual v={i.content.visual} /></details>}
      <Facts xs={[[i.criteria ? 'The child’s writing' : 'First answer', i.answer !== null && (i.criteria ? <span className="words">{show(i.answer)}</span> : <MathText s={show(i.answer)} />)], ['Correct answer', !i.criteria && <MathText s={show(i.correctAnswer)} />], ['Later change', i.revisions && i.revisions.map((r: any) => `${show(r.answer)} (${r.correct ? 'correct' : 'incorrect'})`).join('; ')], ['Possible pattern', i.misconception && nice(i.misconception)], ['Why this question', i.reason], ['Reviewer’s score', i.justification && (i.criteria ? i.justification : `${i.manual ? 'Correct' : 'Incorrect'} (first scored ${i.correct === null ? 'by hand' : i.correct ? 'correct' : 'incorrect'}). ${i.justification}`)]]} />{f && i.state === 'answered' && i.criteria && <RubricForm key={`r${i.id}.${i.justification}`} id={id} item={i} done={load} />}{f && i.state === 'answered' && !i.criteria && <ScoreForm key={`${i.id}.${i.justification}`} id={id} item={i} remote={s.mode === 'remote'} done={load} />}</li>)}</ol></>;
}
function Coverage() {
  const { d, wait } = useAsk('staff_coverage', {}); if (!d) return wait; const tot = d.skills.reduce((n: number, s: any) => n + s.total, 0), ok = d.skills.reduce((n: number, s: any) => n + s.approved, 0), live = d.skills.reduce((n: number, s: any) => n + s.active, 0);
  return <><Heading sub={`${tot.toLocaleString()} questions across ${d.skills.length} skills. ${ok.toLocaleString()} approved, of which ${live.toLocaleString()} active. Only active questions are shown to children.`}>Question bank</Heading><div className="card notice"><p>This list shows real coverage. Skills that are not listed have no questions yet.</p></div>
    <Table head={['Grade', 'Subject', 'Area', 'Skill', 'Questions', 'Approved', 'Active', 'To correct', 'Different forms', 'Verified standards']} empty="No questions have been loaded yet." rows={d.skills.map((s: any) => [gradeName(s.grade), SUBJ[s.subject], s.strand, s.name, s.total, s.approved, s.active, s.toCorrect, s.forms, s.standards || 'None yet'])} /></>;
}
