import { useEffect, useState } from 'react';
import { call, gradeName } from './api';
import { Bullets, Head, Mark, Motto, Sample, Sec, Seen } from './parts';
import { ALONE, NO_ALONE, aloneLine, aloneParts, gapNote, LEVEL_MEANS, aloneRows, aloneSays, about, approved, footer, HOW, LIMITS, monthName, NOW, NOW_SHAPE, rows, type ProgressReport } from './progress-model';
import { day, paragraphs } from './report-model';
import { API_URL, CONTACT } from './settings';
import { Heading, Loading, Shell } from './ui';
/** The monthly report as a family sees it. The PDF uses the same sections in the same order. */
export function ProgressView({ r }: { r: ProgressReport }) {
  const t = r.text, f = r.facts, m = r.meta;
  return <article className={`report ${m.fictional ? 'sample' : ''}`} aria-label="Monthly Progress Report"><Head title="Monthly Progress Report" /><Sample on={m.fictional} />
    {!m.approvedAt && <p className="rdraft"><b>Draft.</b> This version has not been approved and must not be shared with a family.</p>}
    <Sec n={1} title={`${f.firstName} in ${monthName(f.month)}`}><dl className="rfacts">{about(r).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Sec>
    <Sec n={2} title="This month">{paragraphs(t.summary).map((x, i) => <p key={i}>{x}</p>)}{t.wins.length > 0 && <><h3>What went well</h3><Bullets xs={t.wins} /></>}{t.comment && <blockquote><b>{m.reviewer ? `A note from ${m.reviewer}` : 'A note from the reviewer'}</b>{paragraphs(t.comment).map((x, i) => <p key={i}>{x}</p>)}</blockquote>}</Sec>
    <Sec n={3} title="Monthly independent assessment">{!f.alone?.length ? <p>{NO_ALONE}</p> : <><p className="note">{ALONE}</p>{f.alone.map(a => <div key={a.on}><p><b>{aloneLine(a)}</b></p>{gapNote(a) && <p className="card notice">{gapNote(a)}</p>}<dl className="rfacts">{aloneParts(a).map(([x, y]) => <div key={x}><dt>{x}</dt><dd>{y}</dd></div>)}</dl><p className="note">{LEVEL_MEANS}</p>{a.skills.map(k => <div className="pgoal" key={k.skillId}><h3>{k.skill} <small>{gradeName(k.grade)}</small></h3><p>{aloneSays(k)}</p><dl>{aloneRows(k).map(([x, y]) => <div key={x}><dt>{x}</dt><dd>{y}</dd></div>)}</dl></div>)}</div>)}</>}</Sec>
    <Sec n={4} title="Learning goals in lessons"><p className="note">{HOW}</p>
      {f.goals.map(g => { const w = t.goals.find(x => x.goalId === g.goalId); return <div className="pgoal" key={g.goalId}><h3>{g.skill} <small>{gradeName(g.grade)}</small></h3><p>{g.objective}</p><dl>
        <div><dt>Where it stands</dt><dd><span className="rtag"><Mark k={NOW_SHAPE[g.now]} /><span>{NOW[g.now]}</span></span>{g.met && <><br /><small>The tutor marked this goal as reached.</small></>}</dd></div>
        {rows(g).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}{w?.done && <div><dt>What we saw</dt><dd>{w.done}</dd></div>}{w?.next && <div><dt>Next step</dt><dd>{w.next}</dd></div>}</dl></div>; })}</Sec>
    <Sec n={5} title="Learning behaviors and observations"><Seen xs={t.behaviors} name={f.firstName} month /></Sec>
    <Sec n={6} title="Next month"><Bullets xs={t.next} />{t.home.length > 0 && <><h3>How you can help at home</h3><Bullets xs={t.home} /></>}</Sec>
    <Sec n={7} title="Limitations"><Bullets xs={LIMITS} /><p>Questions? Write to <a href={`mailto:${m.contactEmail}`}>{m.contactEmail}</a>.</p></Sec>
    <footer className="rfoot"><p><b>{m.founder}</b><br />{m.founderTitle}<br />{m.organization}</p><p>{footer(r)}<br />{approved(r)}</p><Motto /></footer></article>;
}
export function ProgressPdf({ r, alt = true }: { r: ProgressReport; alt?: boolean }) {
  const [st, set] = useState<'' | 'busy' | 'bad'>('');
  return <><button type="button" className={`btn ${alt ? 'alt' : ''}`} disabled={st === 'busy'} onClick={async () => { set('busy'); try { await (await import('./report-pdf')).downloadProgress(r); set(''); } catch (e) { console.warn('pdf', e); set('bad'); } }}>{st === 'busy' ? 'Making the PDF…' : 'Download as PDF'}</button>{st === 'bad' && <span role="alert">The PDF could not be made. Please try again.</span>}</>;
}
export default function FamilyProgress({ token }: { token: string }) {
  const [d, setD] = useState<{ report: ProgressReport; expiresAt: string } | null>(null), [err, setErr] = useState('');
  useEffect(() => { if (!API_URL) return setErr('Reports are not available on this website yet.'); call('progress_open', { token }, { retry: true }).then(setD, e => setErr(e.message)); }, [token]);
  if (err) return <Shell><Heading>Your progress report</Heading><div className="card notice"><p>{err}</p><p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></div></Shell>;
  if (!d) return <Shell><Loading what="Opening your report" /></Shell>;
  return <Shell><div className="rtools"><ProgressPdf r={d.report} alt={false} /><p className="note">This private link works until {day(d.expiresAt)}. Please do not share it. Anyone who has it can read the report.</p></div><ProgressView r={d.report} /></Shell>;
}
