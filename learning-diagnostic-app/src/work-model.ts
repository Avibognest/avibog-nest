// What was recorded about one assessment, ready to show to staff on the page and in the internal record. Recorded facts and possible readings stay apart.
import { gradeName } from './api';
import { nice, when } from './staff-kit';
const n = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
/** Minutes and seconds in plain words. */
export const span = (ms: number) => { const s = Math.round(ms / 1000); if (s < 60) return n(s, 'second'); const m = Math.floor(s / 60), h = Math.floor(m / 60); if (h) return `${n(h, 'hour')}${m % 60 ? ` ${n(m % 60, 'minute')}` : ''}`; return `${n(m, 'minute')}${s % 60 && m < 10 ? ` ${n(s % 60, 'second')}` : ''}`; };
export const OUTCOME: Record<string, string> = { correct: 'Correct', incorrect: 'Incorrect', unable: 'Tried, no answer found', skipped: 'Skipped', returned_correct: 'Skipped first, then correct', returned_incorrect: 'Skipped first, then incorrect', skipped_again: 'Skipped, seen again and left', not_taught: 'Not taught yet', not_attempted: 'Not attempted', interrupted: 'Shown, not answered', writing: 'Writing, scored by a person', waiting: 'Waiting for a score' };
export type Look = 'right' | 'wrong' | 'skip' | 'other';
export const look = (o: string): Look => (['correct', 'returned_correct'].includes(o) ? 'right' : ['incorrect', 'returned_incorrect', 'unable'].includes(o) ? 'wrong' : /skipped/.test(o) ? 'skip' : 'other');
export interface StepRow { n: number; area: string; skill: string; grade: number; level: number; outcome: string; look: Look; ms: number | null; expected: number; flag: 'quick' | 'long' | null; format: string; kind: string; why: string; warm: boolean; stage: number | null }
export const FORMAT: Record<string, string> = { choice: 'Choose one', multi: 'Choose all', order: 'Put in order', number: 'Type a number', word: 'Type a word', text: 'Writing' };
export function steps(d: any): StepRow[] {
  const t = new Map((d.work.items as any[]).map(x => [x.itemId, x]));
  return d.items.map((i: any) => { const o = d.work.outcomes[i.id] ?? 'not_attempted', x = t.get(i.id), back = i.revisions?.find((r: any) => r.kind === 'returned'); return { n: i.position, area: i.area, skill: i.skill, grade: i.grade, level: i.difficulty, outcome: OUTCOME[o] ?? o, look: look(o), ms: i.ms === null ? null : i.ms + (back?.ms ?? 0), expected: x?.expectedMs ?? 0, flag: x?.flag ?? null, format: FORMAT[i.format] ?? i.format, kind: nice(i.kind), why: i.reason ?? '', warm: i.purpose === 'warm_up', stage: i.stage ?? null }; });
}
/** For example, screening-35 is the set for Grades 3 to 5. */
export const ruleSet = (code: string) => { const m = /^(.*)-([k\d])(\d)$/.exec(code); return m ? `${nice(m[1].replace(/-/g, '_'))}, ${gradeName(m[2] === 'k' ? 0 : Number(m[2]))} to ${gradeName(Number(m[3]))}` : nice(code.replace(/-/g, '_')); };
export function recorded(d: any): [string, string][] {
  const w = d.work, s = d.session, k = w.skipped, gap = (x: { n: number; ms: number }, one: string, many?: string) => (x.n ? `${n(x.n, one, many)} (${span(x.ms)})` : 'None');
  return ([['Started', when(w.startedAt)], [s.submittedAt ? 'Finished' : 'Last activity', when(w.finishedAt)], ['Working time on questions', span(w.activeMs)], ['Time from start to finish', span(w.elapsedMs)], ['Left out as breaks or interruptions', span(w.excludedMs)], ['Reading results and moving on', span(w.betweenMs)],
    ['Breaks chosen', gap(w.breaks, 'break')], ['Page out of view', gap(w.away, 'time')], ['Connection lost', gap(w.offline, 'time')], ['Silence without a known reason', gap(w.unexplained, 'time')], ['Sittings', String(w.sittings)],
    ['Skipped questions', k.n ? `${k.n}${k.returned ? `. The child came back to ${k.returned}, and ${k.correctLater} ${k.correctLater === 1 ? 'was' : 'were'} then correct` : '. The child did not come back to them'}` : 'None'],
    ['Much quicker than expected', `${w.quick.n} of ${n(w.timed, 'timed answer')}${w.quick.n ? `, ${w.quick.correct} correct` : ''}`], ['Much longer than expected', `${w.long.n} of ${n(w.timed, 'timed answer')}${w.long.n ? `, ${w.long.correct} correct` : ''}`],
    ['Extra time agreed', w.extraTimePercent ? `${w.extraTimePercent} percent` : 'None'], ['Why it ended', s.stopReason ? STOP[s.stopReason] ?? nice(s.stopReason) : 'Not finished'], ['Rules used', `${ruleSet(s.ruleSet)}, version ${s.ruleVersion}`]] as [string, string][]);
}
const STOP: Record<string, string> = { sufficient_evidence: 'Enough evidence in each area', question_limit: 'The most questions allowed were asked', time_limit: 'The time limit set by the administrator was reached', ceiling: 'The highest level was reached', ended_early: 'Sent before the end', complete: 'Every step was finished', questions_used: 'No unused question was left', tutor_ended: 'Ended by the tutor', ended_by_staff: 'Ended by staff, with a reason on record' };
/** Each area: what was asked, and what is not yet assessed. */
export const coverage = (d: any): { area: string; asked: number; correct: number; checked: string; open: string }[] => (d.findings?.coverage ?? []).map((a: any) => { const f = (xs: any[]) => xs.map(k => `${k.name} (${gradeName(k.grade)})`).join('; '); return { area: a.area, asked: a.asked, correct: a.correct, checked: f(a.checked) || 'Nothing', open: f(a.open) || 'Nothing from this grade or the one before' }; });
export const followUp = (d: any): string[] => (d.findings?.followUp ?? []).map((x: any) => x.text);
/** How much evidence stands behind a result. It is about the number of answers, not about the child. */
export const strength = (r: any) => { const k = r.correct + r.incorrect; return k >= 4 ? 'Good: four or more counted answers' : k >= 2 ? 'Limited: two or three counted answers' : 'Too little to judge'; };
