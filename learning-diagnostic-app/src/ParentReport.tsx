import type { ReactNode } from 'react';
import { gradeName } from './api';
import { counts, day, evidence, facts, glance, groups, kindName, LEVELS, NONE_VERIFIED, noGap, personal, reached, RESULT, SOURCE, support, words, type Report, type SkillFact } from './report-model';
const Pips = ({ n, of }: { n: number; of: number }) => <span className="pips" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>;
const Bullets = ({ xs }: { xs: string[] }) => <ul>{xs.map((x, i) => <li key={i}>{x}</li>)}</ul>;
const Sec = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <section className="rsec"><h2><span className="rnum">{n}</span><span>{title}</span></h2>{children}</section>;
const Skills = ({ r, xs, title }: { r: Report; xs: (SkillFact & { domain: string })[]; title: string }) => <table className="rskills"><caption>{title}</caption><thead><tr>{['Skill', 'Correct answers', 'Level reached', 'Support', 'Result'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>{xs.map(k => { const w = words(r, k.skillId); return <tbody key={k.skillId}>
  <tr><th scope="row">{k.name}<small>{k.domain}, {gradeName(k.grade)}</small></th><td data-label="Correct answers"><span className="nb">{k.correct} of {k.outOf}</span> <Pips n={k.correct} of={k.outOf} /></td><td data-label="Level reached">{reached(k)}</td><td data-label="Support">{support(r, k)}</td><td data-label="Result"><span className={`rtag t-${k.classification}`}>{RESULT[k.classification]}</span></td></tr>
  <tr className="rmean"><td colSpan={5}><p><b>Evidence.</b> {evidence(k)}</p>{w?.meaning && <p><b>What it means.</b> {w.meaning}</p>}{w?.next && <p><b>Next step.</b> {w.next}</p>}</td></tr></tbody>; })}</table>;
/** The report as a family sees it. The PDF in report-pdf.tsx uses the same sections in the same order. */
export default function ParentReport({ r }: { r: Report }) {
  const t = r.text, f = r.facts, m = r.meta, g = groups(r), note = personal(r);
  return <article className="report" aria-label="Learning Diagnostic Assessment Report">
    <header className="rhead"><img src="./logo.png" alt="" width="84" height="84" /><div><p className="rorg">{m.organization}</p><h1>Learning Diagnostic Assessment Report</h1><p className="rmotto">Understanding first. Confidence always.</p></div></header>
    {!m.approvedAt && <p className="rdraft"><b>Draft.</b> This version has not been approved and must not be shared with a family.</p>}
    <Sec n={1} title="Student information"><dl className="rfacts">{facts(r).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Sec>
    <section className="rglance" aria-label="At a glance"><h2>At a glance</h2><dl>{glance(r).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v.length > 1 ? <Bullets xs={v} /> : v[0]}</dd></div>)}</dl></section>
    <Sec n={2} title="Purpose and scope"><p>{t.purpose}</p></Sec>
    <Sec n={3} title="Overall learning profile"><p>{t.profile}</p>{note && <blockquote><b>{note.title}</b><p>{note.text}</p></blockquote>}</Sec>
    <Sec n={4} title="Academic strengths">{t.secure.length > 0 && <><h3>Secure in this assessment</h3><Bullets xs={t.secure} /></>}{t.strengths.length > 0 && <>{(t.secure.length > 0 || g.verified.concat(g.answers).some(k => k.correct)) && <h3>Relative strengths, not yet secure</h3>}<Bullets xs={t.strengths} /></>}</Sec>
    <Sec n={5} title="Skills in detail"><p className="note">{counts(r)}</p><p className="note">{LEVELS} Each square is one counted question. A filled square is a correct answer.</p>
      <h3>Verified findings</h3>{g.verified.length ? <Skills r={r} xs={g.verified} title="Findings that a tutor watched and rated" /> : <p>{NONE_VERIFIED(r)}</p>}
      {g.answers.length > 0 && <><h3>Findings from the answers, for a tutor to confirm</h3><Skills r={r} xs={g.answers} title="Findings that rest on the saved answers" /></>}
      <h3>Potential misconceptions</h3>{r.patterns.length ? <><p className="note">The reviewer found these in the answers. They are possible explanations to explore, not conclusions.</p><Bullets xs={r.patterns} /></> : <p>The reviewer did not confirm any pattern of mistakes.</p>}
      {g.more.length > 0 && <><h3>Findings that need more evidence</h3><Skills r={r} xs={g.more} title="Skills that need more evidence" /></>}
      {g.later.length > 0 && <><h3>Not taught yet</h3><p className="note">The family told us that these are new. They are not gaps.</p><Bullets xs={g.later.map(k => `${k.name} (${gradeName(k.grade)})`)} /></>}
      {g.none.length > 0 && <><h3>Not assessed this time</h3><p className="note">This report says nothing about these skills.</p><Bullets xs={g.none.map(k => `${k.name} (${gradeName(k.grade)})`)} /></>}
      {f.kinds.length > 1 && <><h3>By kind of question</h3><ul className="rkinds">{f.kinds.map(k => <li key={k.kind}><span>{kindName(r, k.kind)}</span><span><Pips n={k.correct} of={k.outOf} /> {k.correct} of {k.outOf}</span></li>)}</ul></>}
      {f.writing?.filter(w => w.scores).map((w, i) => <div key={i}><h3>Writing sample</h3><p className="note">A reviewer read this {w.words}-word sample and scored each part from 1 (just starting) to 4 (strong for this grade range).{w.assisted ? ' The family told us that an adult helped with it.' : ''} The task was: {w.prompt}</p><ul className="rkinds">{w.scores!.map(c => <li key={c.name}><span><b>{c.name}</b><br />{c.means}</span><span><Pips n={c.score} of={4} /> {c.score ? `${c.score} of 4` : 'Not scored'}</span></li>)}</ul>{w.comment && <p>{w.comment}</p>}</div>)}
      <p className="note"><b>What the results mean.</b> Secure needs several correct answers in more than one kind of question. Developing and Beginning to develop show learning in progress. A learning priority is an earlier skill to support first. Not taught yet is never counted as a gap.</p></Sec>
    <Sec n={6} title="Foundational gaps">{t.gaps.length ? <dl className="rlist">{t.gaps.map((g, i) => <div key={i}><dt>{g.skill}</dt><dd>{g.why}</dd></div>)}</dl> : <p>{noGap(r)}</p>}</Sec>
    <Sec n={7} title="Learning approach">{t.approach.length ? <ul>{t.approach.map((a, i) => <li key={i}><small className="rsrc">{SOURCE[a.source]}</small>{a.text}</li>)}</ul> : <p>No observations were recorded, so none are reported.</p>}</Sec>
    <Sec n={8} title="Recommended learning priorities">{t.priorities.length ? <ol className="rprio">{t.priorities.map((p, i) => <li key={i}><b>{p.title}</b><br />{p.detail}</li>)}</ol> : <p>There is no single priority. Current learning can be extended.</p>}
      {t.maintain.length > 0 && <><h3>Skills to keep strong</h3><Bullets xs={t.maintain} /></>}{t.investigate.length > 0 && <><h3>Skills to look into further</h3><Bullets xs={t.investigate} /></>}{t.later.length > 0 && <><h3>Skills for later</h3><Bullets xs={t.later} /></>}</Sec>
    <Sec n={9} title="Suggested tutoring arrangement"><dl className="rfacts">{([['Setting', t.arrangement.format], ['How often', t.arrangement.frequency], ['Length', t.arrangement.duration]] as [string, string][]).filter(x => x[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {t.objectives.length > 0 && <><h3>First learning objectives</h3><Bullets xs={t.objectives} /></>}{t.strategies.length > 0 && <><h3>How we would teach</h3><Bullets xs={t.strategies} /></>}
      {t.plan.length > 0 && <><h3>First four weeks</h3><ol className="rplan">{t.plan.map((w, i) => <li key={i}><b>Week {i + 1}: {w.focus}</b><p>{w.objective}</p>{w.evidence && <p className="note">We will look for: {w.evidence}</p>}</li>)}</ol></>}{t.monitoring && <><h3>Checking progress</h3><p>{t.monitoring}</p></>}</Sec>
    <Sec n={10} title="Practical home support"><Bullets xs={t.home} /></Sec>
    <Sec n={11} title="Next steps"><Bullets xs={t.next} />{m.consultationLink && <p><a href={m.consultationLink}>Book a time to talk with us</a></p>}<p>Questions? Write to <a href={`mailto:${m.contactEmail}`}>{m.contactEmail}</a>.</p></Sec>
    <Sec n={12} title="Limitations"><Bullets xs={t.limitations} /></Sec>
    <footer className="rfoot"><p><b>{m.founder}</b><br />{m.founderTitle}<br />{m.organization}</p><p>Report version {m.version}{m.approvedAt ? `, approved ${day(m.approvedAt)}` : ', not approved'}</p></footer>
  </article>;
}
