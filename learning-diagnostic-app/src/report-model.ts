import { gradeName } from './api';
export interface SkillFact { skillId: number; name: string; grade: number; correct: number; outOf: number; classification: string; levels: [number, number, number][]; reached: number | null; dependable: number | null; forms: number; withHelp: number; verified: boolean; byReviewer?: boolean; mixed?: boolean; advanced?: boolean; past?: { date: string; correct: number; outOf: number; result: string } | null }
export interface Behavior { area: string; seen: string; text: string }
export interface Domain { subject?: string; domain: string; correct: number; outOf: number; skills: SkillFact[] }
interface Tally { correct: number; outOf: number; skipped: number; warmUps: number; withHelp: number; notTaught: number }
export interface Report {
  facts: { firstName: string; code: string; age: number; grade: number; date: string; subject: string; mode: string; type: string; correct: number; outOf: number; attempted: number; skipped: number; warmUps: number; withHelp: number; notTaught: number; pending: number; minutes: number; sittings: number; quick: number; listened: number; breakdown: Domain[]; unassessed?: { name: string; grade: number; subject?: string }[]; kinds: { kind: string; correct: number; outOf: number; subject?: string }[]; examples?: { skillId: number; skill: string; question: string; answer: string; expected: string; level: number }[]; parts?: (Tally & { subject: string; date: string; mode: string })[]; help: string[]; independent: boolean | null; endedEarly: boolean; writing?: { genre: string; prompt: string; state: string; words: number; assisted: boolean; scores: { name: string; score: number; means: string }[] | null; comment: string | null }[] };
  text: { purpose: string; summary: { shows: string[]; strongest: string[]; needs: string[]; start: string; next: string[] }; profile: string; secure: string[]; strengths: string[]; skills: { skillId: number; meaning: string; next: string }[]; gaps: { skill: string; why: string }[]; gapNote: string; examples: { skillId: number; possible: string; ask: string }[]; approach: { source: string; text: string }[]; behaviors: Behavior[]; priorities: { title: string; detail: string }[]; maintain: string[]; deferred: { skill: string; why: string }[]; later: string[]; investigate: string[]; strategies: string[]; arrangement: { path: string; rate: string; subjects: string; reassessOn: string; format: string; frequency: string; duration: string; why: { format: string; frequency: string; duration: string } }; objectives: string[]; plan: { when: string; focus: string; objective: string; teach: string; independent: string; evidence: string }[]; monitoring: string; reassess: string; home: string[]; next: string[]; limitations: string[]; comment: string };
  patterns: string[];
  meta: { version: number; approvedAt: string | null; reviewer: string | null; fictional: boolean; organization: string; founder: string; founderTitle: string; contactEmail: string; consultationLink: string | null; website: string };
}
export const SUBJECTS: Record<string, string> = { math: 'Mathematics', ela: 'English Language Arts', combined: 'Mathematics and English Language Arts' };
export const RESULT: Record<string, string> = { advanced: 'Demonstrated, with unfamiliar questions too', inconsistent: 'Answers did not agree', secure: 'Demonstrated understanding', so_far: 'Correct so far, not yet confirmed', developing: 'Developing understanding', emerging: 'Beginning to develop', priority_gap: 'Possible gap, to be confirmed', confirmed_gap: 'Confirmed gap', insufficient_evidence: 'Insufficient evidence', not_yet_taught: 'Not taught yet', not_assessed: 'Not yet assessed' };
/** Every answer right, but too few answers to call the skill secure, is shown apart from mixed answers. */
export const result = (k: SkillFact) => {
  const c = k.classification; if (k.byReviewer) return c; if (c === 'secure') return k.advanced ? 'advanced' : c;
  if (!['developing', 'emerging', 'priority_gap'].includes(c)) return c;
  if (k.mixed || (k.past && k.past.correct / k.past.outOf >= 0.75)) return 'inconsistent';
  return c === 'developing' && k.outOf > 0 && k.correct === k.outOf ? 'so_far' : c;
};
/** A shape for each result, so that nobody has to rely on color. The words always stand beside it. Drawn in a box of 12 by 12. */
const RING = 'M6 1a5 5 0 1 0 0 10a5 5 0 1 0 0-10z';
export const SHAPE: Record<string, { line: string; fill?: string; color?: string }> = { advanced: { line: `${RING}M6 3.1v5.8M3.1 6h5.8`, fill: undefined }, inconsistent: { line: `${RING}M3.2 7.4L5 4.8L7 7.2L8.8 4.6` }, secure: { line: RING, fill: RING }, so_far: { line: RING, fill: 'M6 6V1a5 5 0 1 1-5 5z' }, developing: { line: RING, fill: 'M6 1a5 5 0 0 1 0 10z' }, emerging: { line: RING, fill: 'M6 6V1a5 5 0 0 1 5 5z' }, priority_gap: { line: 'M6 1L11 10.6H1z', color: '#8A4B00' }, confirmed_gap: { line: 'M6 1L11 10.6H1z', fill: 'M6 1L11 10.6H1z', color: '#8A4B00' }, insufficient_evidence: { line: `${RING}M3.4 6H8.6` }, not_yet_taught: { line: 'M1.5 1.5H10.5V10.5H1.5z' }, not_assessed: { line: 'M1.5 1.5H10.5V10.5H1.5z' } };
export const MEANS: [string, string][] = [['advanced', 'demonstrated, and also dependable on less familiar questions about this one skill'], ['secure', 'at least four correct answers, at least 80 percent correct, in two or more kinds of question, dependable at the expected level, and unlikely to come from guessing'], ['so_far', 'every answer was correct, but there were too few to be sure'], ['developing', 'at least half of the answers were correct'], ['inconsistent', 'some answers were correct and others, as easy or easier, were not, so the result cannot be trusted yet'], ['emerging', 'fewer than half of the answers were correct'], ['priority_gap', 'few correct answers in a skill that other learning rests on, still to be confirmed by a tutor'], ['confirmed_gap', 'the same, seen in at least four answers and confirmed by a tutor or reviewer'], ['insufficient_evidence', 'too few answers to say anything'], ['not_assessed', 'no question was asked, so nothing is known, and this is not a weakness']];
export const SOURCE: Record<string, string> = { family: 'Told to us by the family', answers: 'Seen in the saved answers', tutor: 'Observed by a tutor' };
export const KIND: Record<string, string> = { conceptual: 'Understanding ideas', procedural: 'Working out answers', application: 'Story and real-life problems', reasoning: 'Explaining and reasoning', error_analysis: 'Finding mistakes' };
const ELA_KIND: Record<string, string> = { conceptual: 'Knowing words and language rules', procedural: 'Reading and spelling words', application: 'Finding information in a text', reasoning: 'Working out meaning from clues', error_analysis: 'Choosing and correcting sentences' };
export const kindName = (subject: string, k: string) => (subject === 'ela' ? ELA_KIND : KIND)[k];
export const day = (s: string) => new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const MODE: Record<string, string> = { remote: 'At home, on a device', mixed: 'One subject at home, one with a tutor' };
export const facts = (r: Report): [string, string][] => [['First name', r.facts.firstName], ['Learner code', r.facts.code], ['Age', String(r.facts.age)], ['Grade', gradeName(r.facts.grade)], ['Assessment date', [...new Set((r.facts.parts ?? [r.facts]).map(p => day(p.date)))].join(' and ')], ['Subject', SUBJECTS[r.facts.subject]], ['How it was taken', MODE[r.facts.mode] ?? 'With a tutor'], ['Working time', `About ${r.facts.minutes} ${r.facts.minutes === 1 ? 'minute' : 'minutes'}, breaks not counted`], ['Reviewed by', r.meta.reviewer ?? 'Not approved yet']];
export const conditions = (r: Report) => [r.facts.mode === 'remote' ? 'The work was done at home, so nobody from Avibog Nest saw how much help was given.' : '', r.facts.help.length ? `The family told us that ${r.facts.help.join(', ')}.` : '', r.facts.listened ? `Answers to ${r.facts.listened} questions about a text that an adult read aloud show listening, not independent reading.` : ''].filter(Boolean).join(' ');
const counts = (t: Tally) => [`${t.correct} of ${t.outOf} counted answers were correct.`, t.skipped ? `${t.skipped} skipped and not counted as wrong.` : '', `Not counted: ${[`${t.warmUps} warm-up`, t.withHelp && `${t.withHelp} given with help`, t.notTaught && `${t.notTaught} on topics not taught yet`].filter(Boolean).join(', ')}.`, 'These numbers are supporting evidence, not standardized scores.'].filter(Boolean).join(' ');
export const LEVELS = 'Level 1 is straightforward, level 2 is what is usually expected, and level 3 uses the skill in a new situation. The dependable level is the highest one with at least two correct answers and at least two thirds correct. The hardest correct answer can be higher, but one answer does not show dependable understanding.';
export const dependable = (k: SkillFact) => (k.dependable ? `Level ${k.dependable} of 3` : 'Not shown yet');
export const hardest = (k: SkillFact) => (k.reached ? `Level ${k.reached}` : 'None yet');
export const support = (mode: string, k: SkillFact) => [mode === 'remote' ? 'At home, not verified' : k.verified ? 'Rated by a tutor' : 'Not rated', k.withHelp ? `${k.withHelp} more with help` : ''].filter(Boolean).join('; ');
export const evidence = (k: SkillFact) => k.levels.map(([d, c, n]) => `level ${d}: ${c} of ${n} correct`).join(', ').replace(/^l/, 'L') + (k.forms > 1 ? `. Correct in ${k.forms} different forms of question.` : '.');
export const words = (r: Report, id: number) => r.text.skills.find(x => x.skillId === id);
type Placed = SkillFact & { domain: string };
/** One block of results for each subject. It keeps what a tutor has verified apart from what the answers only suggest, and from what was never assessed. */
export function subjects(r: Report) {
  const f = r.facts, parts = f.parts ?? [{ ...f, subject: f.subject, mode: f.mode }], mine = (x: { subject?: string }, s: string) => !f.parts || x.subject === s;
  return parts.map(p => {
    const breakdown = f.breakdown.filter(b => mine(b, p.subject)), all: Placed[] = breakdown.flatMap(b => b.skills.map(k => ({ ...k, domain: b.domain }))), firm = all.filter(k => ['secure', 'developing', 'emerging', 'priority_gap', 'confirmed_gap'].includes(k.classification)), is = (c: string) => all.filter(k => k.classification === c);
    return { subject: p.subject, title: SUBJECTS[p.subject], mode: p.mode, counts: counts(p), breakdown, verified: firm.filter(k => k.verified), answers: firm.filter(k => !k.verified), more: is('insufficient_evidence'), later: is('not_yet_taught'), none: [...is('not_assessed'), ...(f.unassessed ?? []).filter(k => mine(k, p.subject))], kinds: f.kinds.filter(k => mine(k, p.subject)), writing: p.subject === 'ela' ? (f.writing ?? []).filter(w => w.scores) : [],
      examples: (f.examples ?? []).filter(e => all.some(k => k.skillId === e.skillId)).map(e => ({ ...e, ...(r.text.examples.find(x => x.skillId === e.skillId) ?? { possible: '', ask: '' }) })),
      none_verified: p.mode === 'remote' ? 'None yet. The assessment was completed at home, so no tutor saw the work.' : 'None yet. A finding is listed here only when a tutor watched and rated every counted answer.' };
  });
}
export type Part = ReturnType<typeof subjects>[number];
/** In a combined report, points that begin with a subject are shown under that subject. */
export function split(r: Report, xs: string[]): [string | null, string[]][] {
  if (!r.facts.parts) return [[null, xs]];
  const out: [string | null, string[]][] = [], rest: string[] = [];
  for (const x of xs) { const p = r.facts.parts.map(y => SUBJECTS[y.subject]).find(t => x.startsWith(`${t}: `)); if (!p) { rest.push(x); continue; } const t = x.slice(p.length + 2), line = t.charAt(0).toUpperCase() + t.slice(1), at = out.find(o => o[0] === p); if (at) at[1].push(line); else out.push([p, [line]]); }
  return rest.length ? [...out, [null, rest]] : out;
}
export const anyCorrect = (r: Report) => r.facts.breakdown.some(b => b.skills.some(k => k.correct && k.classification !== 'secure'));
/** Never says that there is no gap without saying which skills that covers. */
export function noGap(r: Report) {
  if (r.facts.grade === 0) return 'Kindergarten is the first grade that this assessment covers, so there are no earlier skills to check. The skills to support first are listed in section 8.';
  const k = r.facts.breakdown.flatMap(b => b.skills).filter(x => x.grade < r.facts.grade && x.outOf), more = k.filter(x => x.outOf > 1).map(x => x.name), once = k.filter(x => x.outOf === 1).map(x => x.name);
  const few = once.length ? `${once.length > 1 ? 'Only one counted question each' : 'Only one counted question'} was asked about ${once.join('; ')}, which is too little to say whether there is a gap.` : '';
  return more.length ? [`The answers did not show a foundational gap in the earlier skills that were sampled: ${more.join('; ')}.`, few, 'Earlier skills that were not sampled may still need support.'].filter(Boolean).join(' ') : few || 'No skills from earlier grades were sampled, so this report cannot say whether there is a foundational gap.';
}
export const personal = (r: Report) => (r.text.comment.trim() ? { title: `A note from ${r.meta.reviewer ?? 'your reviewer'}`, text: r.text.comment.trim() } : null);
export const glance = (r: Report): [string, string[]][] => ([[`What ${r.facts.firstName} already shows`, r.text.summary.shows], ['Strongest assessed skills', r.text.summary.strongest], ['Priority learning needs', r.text.summary.needs], ['Where to start', [r.text.summary.start]], ['Recommended next steps', r.text.summary.next]] as [string, string[]][]).map(([k, v]) => [k, v.filter(Boolean)] as [string, string[]]).filter(x => x[1].length);

export const confidential = (r: Report) => `Confidential. Prepared for the family of ${r.facts.firstName}.`;
export const paragraphs = (t: string) => t.split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
/** The same words in short blocks. A new block begins where the subject changes. */
export const blocks = (t: string) => paragraphs(t).flatMap(p => { const out: string[] = []; for (const x of p.split(/(?<=[.!?”]) (?=[A-Z“])/)) { if (!out.length || TURN.test(x)) out.push(x); else out[out.length - 1] += ` ${x}`; } return out; });
const TURN = /^(The next step|The learning to support|Two results|\w+ skills? from (an )?earlier|These conclusions|\w+ was more accurate|The answers )/;
export const arrangement = (r: Report): [string, string, string][] => { const a = r.text.arrangement; return ([['Suggestion', PATH[a.path] ?? '', ''], ['Setting', a.format, a.why.format], ['How often', a.frequency, a.why.frequency], ['Length', a.duration, a.why.duration], ['Subjects', a.subjects, ''], ['Check again', a.reassessOn ? `About ${day(`${a.reassessOn}T12:00:00`)}` : '', '']] as [string, string, string][]).filter(x => x[1]); };
export const PATH: Record<string, string> = { more_evidence: 'Collect more evidence first', intervention: 'Focused teaching of earlier skills', consolidation: 'Practice to make current learning dependable', enrichment: 'Enrichment beyond current work', monitoring: 'Watch progress, with a short check later', none: 'No regular tutoring at present' };
/** Changing how often lessons happen also changes how many parts the plan needs. The server checks that the two agree. */
export const RATES: Record<string, { name: string; when: string[] }> = { none: { name: 'No regular sessions', when: [] }, once: { name: 'One session to begin with', when: ['First session'] }, fortnight: { name: 'One session every two weeks', when: ['Weeks 1 and 2', 'Weeks 3 and 4'] }, week1: { name: 'One session each week', when: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] }, week2: { name: 'Two sessions each week for the first four weeks', when: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] }, week3: { name: 'Three sessions each week for the first four weeks', when: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] } };
export const AREAS: [string, string][] = [['independent', 'Independent learning'], ['willingness', 'Confidence and willingness to attempt tasks'], ['mistakes', 'Response to mistakes and self-correction'], ['reasoning', 'Reasoning and explanation'], ['retention', 'Retention'], ['transfer', 'Transfer of understanding'], ['strategies', 'Problem-solving strategies'], ['support', 'Level of adult support']];
export const SEEN: Record<string, string> = { assessment: 'during the assessment', lesson: 'in a lesson', meeting: 'in a meeting' };
/** What was directly seen, by area, and the areas nobody has observed yet. */
export const behaviors = (xs: Behavior[]) => ({ seen: AREAS.map(([k, name]) => ({ name, notes: xs.filter(x => x.area === k) })).filter(x => x.notes.length), open: AREAS.filter(([k]) => !xs.some(x => x.area === k)).map(x => x[1].toLowerCase()) });
export const BEHAVIOR_NOTE = 'Only what a tutor or administrator directly saw is written here. Nothing in this section comes from scores.';
export const SAMPLE = 'FICTIONAL SAMPLE';
export const SAMPLE_NOTE = 'Fictional sample. This child does not exist. The report was made to test the system.';
export const PROGRESS_NOTE = 'Going on to the next step in teaching needs only a short check at the end of a lesson. Calling a skill secure needs more: at least four correct answers without help, at least 80 percent correct, in two or more kinds of question.';
/** The short form for families: what was checked, in one table for each subject. */
const RANK = ['advanced', 'secure', 'so_far', 'developing', 'inconsistent', 'emerging', 'priority_gap', 'confirmed_gap', 'insufficient_evidence', 'not_yet_taught'];
export const brief = (r: Report) => subjects(r).map(p => { const rows = p.breakdown.flatMap(b => b.skills).filter(k => k.outOf || k.classification === 'not_yet_taught').sort((a, b) => RANK.indexOf(result(a)) - RANK.indexOf(result(b)) || b.grade - a.grade);
  return { subject: p.subject, title: p.title, rows, correct: rows.reduce((n, k) => n + k.correct, 0), outOf: rows.reduce((n, k) => n + k.outOf, 0), used: RANK.filter(k => rows.some(x => result(x) === k)), none: p.none.map(k => k.name), writing: p.writing, reasons: r.text.examples.map(e => ({ skill: rows.find(k => k.skillId === e.skillId)?.name, possible: e.possible })).filter((e): e is { skill: string; possible: string } => !!e.skill && !!e.possible && !/does not show why/.test(e.possible)).slice(0, 2) }; });
/** Patterns in the way of working, in neutral words. That nobody watched the work at home is already said at the top. */
export const patternsSeen = (r: Report) => r.text.approach.filter(a => a.source === 'answers' && !/completed at home/.test(a.text)).map(a => a.text);
export const PROVISIONAL = 'This is a first suggestion that rests on the results in this report. The final arrangement and any fees are agreed with you privately.';
export const INSUFFICIENT = 'Insufficient evidence';
/** An answer is quoted inside a sentence, so its own full stop is left out. */
export const quoted = (s: string) => `“${s.replace(/\.(?=, then |$)/g, '')}”`;
export const noPriority = (r: Report) => (r.facts.outOf < 6 ? 'There were too few counted answers to name a priority. A few more questions come first.' : 'There is no single priority. Current learning can be extended.');
