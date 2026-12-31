import { gradeName } from './api';
import { RESULT, SUBJECTS } from './report-model';
export type Now = 'ready' | 'growing' | 'few' | 'none';
export interface Goal { goalId: number; skill: string; grade: number; subject: string; objective: string; start: { result: string; correct: number | null; outOf: number | null; date: string | null; mode: string | null }; tried: number; alone: number; helped: number; days: string[]; now: Now; met: boolean; reassessed: { before: string | null; after: string | null; comparable: boolean; evidence: string | null } | null }
export interface Words { summary: string; goals: { goalId: number; done: string; next: string }[]; wins: string[]; next: string[]; home: string[]; comment: string }
export interface ProgressReport { facts: { firstName: string; code: string; grade: number; month: string; lessons: number; baseline: { date: string; subject: string; mode: string }[]; goals: Goal[] }; text: Words; meta: { version: number; approvedAt: string | null; reviewer: string | null; organization: string; founder: string; founderTitle: string; contactEmail: string; consultationLink: string | null } }
export const NOW: Record<Now, string> = { ready: 'Correct without help on different days', growing: 'Still learning', few: 'Needs more evidence', none: 'Not checked this month' };
/** The same small shapes as the first report, so that a result never depends on color alone. */
export const NOW_SHAPE: Record<Now, string> = { ready: 'secure', growing: 'developing', few: 'insufficient_evidence', none: 'not_assessed' };
export const monthName = (m: string) => new Date(`${m.slice(0, 7)}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const day = (s: string) => new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
export const lessonDays = (g: Goal) => g.days.map(d => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })).join(', ');
export const about = (r: ProgressReport): [string, string][] => [['First name', r.facts.firstName], ['Learner code', r.facts.code], ['Grade', gradeName(r.facts.grade)], ['Month', monthName(r.facts.month)], ['Lessons with a check', String(r.facts.lessons)], ['Starting point', r.facts.baseline.map(b => `${SUBJECTS[b.subject]} assessment, ${day(b.date)}`).join(' and ') || 'Not recorded'], ['Reviewed by', r.meta.approvedAt ? `${r.meta.reviewer}, ${day(r.meta.approvedAt)}` : 'Not approved yet']];
export const begin = (g: Goal) => `${RESULT[g.start.result] ?? 'Not assessed'}${g.start.outOf ? `, ${g.start.correct} of ${g.start.outOf} correct` : ''}`;
export const month = (g: Goal) => (g.tried ? `${g.alone} of ${g.tried} correct without help${g.helped ? `, ${g.helped} more with help` : ''}` : 'No questions were checked');
export const again = (g: Goal) => (g.reassessed ? `${g.reassessed.evidence ?? ''}${g.reassessed.comparable ? '' : ' These two results cannot be compared directly.'}`.trim() : '');
export const HOW = 'Lesson results come from questions that a tutor counted during lessons. They are not a new assessment. A follow-up assessment is needed before a skill can be called secure.';
export const LIMITS = ['This report describes the lessons of one month only. A skill that was not checked is not a gap.', 'Questions in lessons can be easier or harder than those in the first assessment, so the two numbers cannot be compared exactly.', 'This is an informal educational report. It is not a standardized test, a clinical evaluation or a diagnosis.'];
export const footer = (r: ProgressReport) => `Confidential. Prepared for the family of ${r.facts.firstName}.`;
export const approved = (r: ProgressReport) => `Report version ${r.meta.version}${r.meta.approvedAt ? `, approved ${day(r.meta.approvedAt)}` : ', not approved'}`;
