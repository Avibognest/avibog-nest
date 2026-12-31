import { useCallback, useEffect, useState } from 'react';
import { GoTrueClient } from '@supabase/auth-js';
import { call } from './api';
import { AUTH_URL, PUBLISHABLE_KEY } from './settings';
import { Alert, Loading } from './ui';
export const auth = AUTH_URL ? new GoTrueClient({ url: AUTH_URL, headers: { apikey: PUBLISHABLE_KEY }, storageKey: 'avibog-staff', storage: sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }) : null;
const LABEL: Record<string, string> = { none: 'No assessment yet', secure: 'Demonstrated (secure)', developing: 'Developing', emerging: 'Beginning to develop', priority_gap: 'Possible gap, to be confirmed', confirmed_gap: 'Confirmed gap', insufficient_evidence: 'Insufficient evidence', not_assessed: 'Not yet assessed', not_yet_taught: 'Not yet taught', error_analysis: 'Finding mistakes', conceptual: 'Understanding ideas', procedural: 'Working out answers', application: 'Using it in a situation', reasoning: 'Reasoning', initial_screening: 'Initial screening', remote: 'At home', tutor_led: 'With a tutor', accepted: 'Accepted by email service', awaiting_configuration: 'Waiting for email setup' };
export const nice = (s: string | null) => (s ? LABEL[s] ?? s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()) : '');
export const when = (s: string | null) => (s ? new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const ask = async (action: string, body: object = {}, retry = true) => { const { data } = await auth!.getSession(); return call(action, body, { bearer: data.session?.access_token, retry }); };
export function useAsk(action: string, body: object) {
  const key = JSON.stringify(body), [d, setD] = useState<any>(null), [err, setErr] = useState('');
  const load = useCallback(() => { setErr(''); return ask(action, JSON.parse(key)).then(setD, e => { setErr(e.message); if (['sign_in', 'second_step'].includes(e.code)) location.reload(); }); }, [action, key]);
  useEffect(() => { load(); }, [load]); return { d, err, load, wait: err ? <Alert>{err}</Alert> : <Loading /> };
}
