import type { ReactNode } from 'react';
import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';
import { gradeName } from './api';
import { counts, day, evidence, facts, glance, groups, kindName, LEVELS, NONE_VERIFIED, noGap, personal, reached, RESULT, SOURCE, support, words, type Report, type SkillFact } from './report-model';
import body from './fonts/figtree-400.ttf?url';
import bold from './fonts/figtree-700.ttf?url';
import display from './fonts/fraunces-600.ttf?url';
import ext from './fonts/noto-ext-400.ttf?url';
import extBold from './fonts/noto-ext-700.ttf?url';
Font.register({ family: 'Body', fonts: [{ src: body, fontWeight: 400 }, { src: bold, fontWeight: 700 }] });
Font.register({ family: 'Display', fonts: [{ src: display, fontWeight: 400 }, { src: display, fontWeight: 700 }] });
Font.register({ family: 'Ext', fonts: [{ src: ext, fontWeight: 400 }, { src: extBold, fontWeight: 700 }] }); // letters used in Igbo, Yoruba and other names
Font.registerHyphenationCallback(w => [w]);
const C = { purple: '#3B1C78', orange: '#F2A21B', cream: '#F8F1E7', ink: '#1E1E1E', muted: '#4B4553', line: '#d9cfc2', green: '#4E8B3A' };
const s = StyleSheet.create({
  page: { fontFamily: ['Body', 'Ext'], fontSize: 10.5, color: C.ink, paddingTop: 44, paddingBottom: 62, paddingHorizontal: 48 }, head: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 3, borderBottomColor: C.orange, paddingBottom: 14, marginBottom: 16 }, logo: { width: 70, height: 70, borderRadius: 10 }, org: { fontSize: 11, color: C.muted, fontWeight: 700 }, title: { fontFamily: ['Display', 'Ext'], fontSize: 21, lineHeight: 1.2, color: C.purple, marginVertical: 3 },
  sec: { marginBottom: 14 }, h2: { fontFamily: ['Display', 'Ext'], fontSize: 14, lineHeight: 1.25, color: C.purple, marginBottom: 6 }, h3: { fontWeight: 700, color: C.purple, marginTop: 8, marginBottom: 3 }, p: { marginBottom: 5 }, note: { fontSize: 9.2, color: C.muted, marginBottom: 5 }, b: { fontWeight: 700 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' }, cell: { width: '50%', flexDirection: 'row', marginBottom: 3, paddingRight: 8 }, k: { width: 92, color: C.muted }, v: { flex: 1, fontWeight: 700 }, li: { flexDirection: 'row', marginBottom: 3 }, dot: { width: 14, color: C.purple, fontWeight: 700 }, fill: { flex: 1 },
  tr: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: C.line, paddingVertical: 4, alignItems: 'center' }, th: { fontSize: 8.8, color: C.muted, fontWeight: 700 }, c1: { flex: 1, paddingRight: 8 }, c2: { width: 150, flexDirection: 'row', alignItems: 'center', gap: 6 }, c3: { width: 108 }, pips: { flexDirection: 'row', gap: 2 }, pip: { width: 8, height: 8, borderWidth: 1, borderColor: C.purple, borderRadius: 1.5 },
  glance: { backgroundColor: C.cream, borderLeftWidth: 4, borderLeftColor: C.orange, borderRadius: 4, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 14 }, gk: { width: 128, color: C.purple, fontWeight: 700, paddingRight: 8 }, skill: { borderBottomWidth: 0.75, borderBottomColor: C.line, paddingVertical: 6 }, cells: { flexDirection: 'row', marginTop: 3, marginBottom: 3 }, small: { fontSize: 8.6, color: C.muted },
  quote: { borderLeftWidth: 3, borderLeftColor: C.orange, paddingLeft: 10, marginTop: 4 }, week: { borderLeftWidth: 2, borderLeftColor: C.purple, paddingLeft: 9, marginBottom: 7 }, foot: { position: 'absolute', bottom: 26, left: 48, right: 48, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.75, borderTopColor: C.line, paddingTop: 6, fontSize: 8.6, color: C.muted }, draft: { backgroundColor: '#FFF4DC', borderWidth: 1, borderColor: '#B7770A', padding: 7, marginBottom: 12, borderRadius: 4 },
});
const Pips = ({ n, of }: { n: number; of: number }) => <View style={s.pips}>{Array.from({ length: of }, (_, i) => <View key={i} style={[s.pip, ...(i < n ? [{ backgroundColor: C.purple }] : [])]} />)}</View>;
const Bullets = ({ xs, mark }: { xs: ReactNode[]; mark?: (i: number) => string }) => <>{xs.map((x, i) => <View key={i} style={s.li} wrap={false}><Text style={s.dot}>{mark ? mark(i) : '•'}</Text><Text style={s.fill}>{x}</Text></View>)}</>;
const H2 = ({ n, t }: { n: number; t: string }) => <Text style={s.h2} minPresenceAhead={60}>{n}. {t}</Text>;
/** Keeps a heading together with its first point. */
const Lead = ({ n, t, xs }: { n: number; t: string; xs: string[] }) => <><View wrap={false}><H2 n={n} t={t} /><Bullets xs={xs.slice(0, 1)} /></View><Bullets xs={xs.slice(1)} /></>;
const H3 = ({ children }: { children: ReactNode }) => <Text style={s.h3} minPresenceAhead={34}>{children}</Text>;
const Grid = ({ xs, wide }: { xs: [string, string][]; wide?: boolean }) => <View style={s.grid}>{xs.map(([k, v]) => <View key={k} style={[s.cell, ...(wide ? [{ width: '100%' as const }] : [])]}><Text style={s.k}>{k}</Text><Text style={s.v}>{v}</Text></View>)}</View>;

const Cell = ({ t, w, children }: { t: string; w: number | string; children: ReactNode }) => <View style={{ width: w }}><Text style={s.small}>{t}</Text>{children}</View>;
const Skills = ({ r, xs }: { r: Report; xs: (SkillFact & { domain: string })[] }) => <>{xs.map(k => { const w = words(r, k.skillId); return <View key={k.skillId} style={s.skill} wrap={false}>
  <Text><Text style={s.b}>{k.name}</Text><Text style={s.small}>  {k.domain}, {gradeName(k.grade)}</Text></Text>
  <View style={s.cells}><Cell t="Correct answers" w="26%"><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text>{k.correct} of {k.outOf}</Text><Pips n={k.correct} of={k.outOf} /></View></Cell><Cell t="Level reached" w="20%"><Text>{reached(k)}</Text></Cell><Cell t="Support" w="29%"><Text>{support(r, k)}</Text></Cell><Cell t="Result" w="25%"><Text style={s.b}>{RESULT[k.classification]}</Text></Cell></View>
  <Text><Text style={s.b}>Evidence. </Text>{evidence(k)}</Text>{w?.meaning ? <Text><Text style={s.b}>What it means. </Text>{w.meaning}</Text> : null}{w?.next ? <Text><Text style={s.b}>Next step. </Text>{w.next}</Text> : null}</View>; })}</>;

function Pdf({ r, logo }: { r: Report; logo: string }) {
  const t = r.text, f = r.facts, m = r.meta, ok = !!m.approvedAt, g = groups(r), note = personal(r);
  return <Document title={`Learning Diagnostic Assessment Report ${f.code}`} author={m.organization} creator={m.organization} producer={m.organization} language="en-US">
    <Page size="LETTER" style={s.page}>
      <View style={s.foot} fixed><Text>{f.code}   Report version {m.version}{ok ? `, approved ${day(m.approvedAt!)}` : ', DRAFT, not approved'}</Text><Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} /></View>
      <View style={{ fontSize: 10.5, lineHeight: 1.45 }}>{/* not on the page itself: that hides the page numbers */}
      <View style={s.head}><Image src={logo} style={s.logo} /><View style={s.fill}><Text style={s.org}>{m.organization}</Text><Text style={s.title}>Learning Diagnostic Assessment Report</Text><Text style={{ color: C.muted }}>Understanding first. Confidence always.</Text></View></View>
      {!ok && <Text style={s.draft}>Draft. This version has not been approved and must not be shared with a family.</Text>}
      <View style={s.sec}><H2 n={1} t="Student information" /><Grid xs={facts(r)} /></View>
      <View style={s.glance} wrap={false}><Text style={s.h2}>At a glance</Text>{glance(r).map(([k, v]) => <View key={k} style={{ flexDirection: 'row', marginBottom: 4 }}><Text style={s.gk}>{k}</Text><View style={s.fill}>{v.length > 1 ? <Bullets xs={v} /> : <Text>{v[0]}</Text>}</View></View>)}</View>
      <View style={s.sec} wrap={false}><H2 n={2} t="Purpose and scope" /><Text>{t.purpose}</Text></View>
      <View style={s.sec} wrap={false}><H2 n={3} t="Overall learning profile" /><Text>{t.profile}</Text>{note ? <View style={s.quote}><Text style={s.b}>{note.title}</Text><Text>{note.text}</Text></View> : null}</View>
      <View style={s.sec}><H2 n={4} t="Academic strengths" />{t.secure.length > 0 && <><H3>Secure in this assessment</H3><Bullets xs={t.secure} /></>}{t.strengths.length > 0 && <>{(t.secure.length > 0 || g.verified.concat(g.answers).some(k => k.correct)) && <H3>Relative strengths, not yet secure</H3>}<Bullets xs={t.strengths} /></>}</View>
      <View style={s.sec}><H2 n={5} t="Skills in detail" /><Text style={s.note}>{counts(r)}</Text><Text style={s.note}>{LEVELS} Each square is one counted question. A filled square is a correct answer.</Text>
        <H3>Verified findings</H3>{g.verified.length ? <Skills r={r} xs={g.verified} /> : <Text>{NONE_VERIFIED(r)}</Text>}
        {g.answers.length > 0 && <><H3>Findings from the answers, for a tutor to confirm</H3><Skills r={r} xs={g.answers} /></>}
        <H3>Potential misconceptions</H3>{r.patterns.length ? <><Text style={s.note}>The reviewer found these in the answers. They are possible explanations to explore, not conclusions.</Text><Bullets xs={r.patterns} /></> : <Text>The reviewer did not confirm any pattern of mistakes.</Text>}
        {g.more.length > 0 && <><H3>Findings that need more evidence</H3><Skills r={r} xs={g.more} /></>}
        {g.later.length > 0 && <><H3>Not taught yet</H3><Text style={s.note}>The family told us that these are new. They are not gaps.</Text><Bullets xs={g.later.map(k => `${k.name} (${gradeName(k.grade)})`)} /></>}
        {g.none.length > 0 && <><H3>Not assessed this time</H3><Text style={s.note}>This report says nothing about these skills.</Text><Bullets xs={g.none.map(k => `${k.name} (${gradeName(k.grade)})`)} /></>}
        {f.kinds.length > 1 && <View wrap={false}><H3>By kind of question</H3>{f.kinds.map(k => <View key={k.kind} style={s.tr}><Text style={s.c1}>{kindName(r, k.kind)}</Text><View style={[s.c2, { width: 258 }]}><Pips n={k.correct} of={k.outOf} /><Text>{k.correct} of {k.outOf}</Text></View></View>)}</View>}
        {f.writing?.filter(w => w.scores).map((w, i) => <View key={i}><H3>Writing sample</H3><Text style={s.note}>A reviewer read this {w.words}-word sample and scored each part from 1 (just starting) to 4 (strong for this grade range).{w.assisted ? ' The family told us that an adult helped with it.' : ''} The task was: {w.prompt}</Text>{w.scores!.map(c => <View key={c.name} style={s.tr} wrap={false}><Text style={s.c1}><Text style={s.b}>{c.name}. </Text>{c.means}</Text><View style={[s.c2, { width: 130 }]}><Pips n={c.score} of={4} /><Text>{c.score ? `${c.score} of 4` : 'Not scored'}</Text></View></View>)}{w.comment ? <Text style={{ marginTop: 4 }}>{w.comment}</Text> : null}</View>)}
        <Text style={[s.note, { marginTop: 6 }]}>Secure needs several correct answers in more than one kind of question. Developing and Beginning to develop show learning in progress. A learning priority is an earlier skill to support first. Not taught yet is never counted as a gap.</Text></View>
      <View style={s.sec}><H2 n={6} t="Foundational gaps" />{t.gaps.length ? t.gaps.map((g, i) => <View key={i} style={s.p} wrap={false}><Text style={s.b}>{g.skill}</Text><Text>{g.why}</Text></View>) : <Text>{noGap(r)}</Text>}</View>
      <View style={s.sec}><H2 n={7} t="Learning approach" />{t.approach.length ? <Bullets xs={t.approach.map(a => <><Text style={{ color: C.muted }}>{SOURCE[a.source]}. </Text>{a.text}</>)} /> : <Text>No observations were recorded, so none are reported.</Text>}</View>
      <View style={s.sec}><H2 n={8} t="Recommended learning priorities" />{t.priorities.length ? <Bullets mark={i => `${i + 1}.`} xs={t.priorities.map(p => <><Text style={s.b}>{p.title}. </Text>{p.detail}</>)} /> : <Text>There is no single priority. Current learning can be extended.</Text>}
        {t.maintain.length > 0 && <><H3>Skills to keep strong</H3><Bullets xs={t.maintain} /></>}{t.investigate.length > 0 && <><H3>Skills to look into further</H3><Bullets xs={t.investigate} /></>}{t.later.length > 0 && <><H3>Skills for later</H3><Bullets xs={t.later} /></>}</View>
      <View style={s.sec}><H2 n={9} t="Suggested tutoring arrangement" /><Grid wide xs={([['Setting', t.arrangement.format], ['How often', t.arrangement.frequency], ['Length', t.arrangement.duration]] as [string, string][]).filter(x => x[1])} />
        {t.objectives.length > 0 && <><H3>First learning objectives</H3><Bullets xs={t.objectives} /></>}{t.strategies.length > 0 && <><H3>How we would teach</H3><Bullets xs={t.strategies} /></>}
        {t.plan.length > 0 && <><H3>First four weeks</H3>{t.plan.map((w, i) => <View key={i} style={s.week} wrap={false}><Text style={s.b}>Week {i + 1}: {w.focus}</Text><Text>{w.objective}</Text>{w.evidence ? <Text style={{ color: C.muted }}>We will look for: {w.evidence}</Text> : null}</View>)}</>}{t.monitoring ? <><H3>Checking progress</H3><Text>{t.monitoring}</Text></> : null}</View>
      <View style={s.sec}><Lead n={10} t="Practical home support" xs={t.home} /></View>
      <View style={s.sec}><Lead n={11} t="Next steps" xs={t.next} /><Text style={{ marginTop: 4 }}>{m.consultationLink ? `Book a time to talk with us: ${m.consultationLink}  ` : ''}Questions? Write to {m.contactEmail}.</Text></View>
      <View style={s.sec}><Lead n={12} t="Limitations" xs={t.limitations} /></View>
      <View wrap={false}><Text style={s.b}>{m.founder}</Text><Text>{m.founderTitle}</Text><Text>{m.organization}</Text></View></View>
    </Page></Document>;
}
/** Makes a real PDF file on this device. Nothing is sent anywhere. The file name never holds the child's name. */
export async function downloadPdf(r: Report) {
  const logo = await fetch('./logo.png').then(x => x.blob()).then(b => new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = no; f.readAsDataURL(b); }));
  const url = URL.createObjectURL(await pdf(<Pdf r={r} logo={logo} />).toBlob()), a = document.createElement('a');
  a.href = url; a.download = `Avibog-Nest-Report-${r.facts.code}-v${r.meta.version}${r.meta.approvedAt ? '' : '-DRAFT'}.pdf`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
