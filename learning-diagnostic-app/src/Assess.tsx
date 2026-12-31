import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, call } from './api';
import { API_URL } from './settings';
import { Alert, Field, Heading, Loading, Shell } from './ui';
import { MathText, ShapeIcon, Visual } from './visuals';

// Only a temporary random key is kept, in this browser tab. No name or answer is stored on the device.
const KEY = 'avibog-assessment';
export const keepToken = (t: string) => sessionStorage.setItem(KEY, t);
interface Q { firstName: string; grade: number; itemId: number; number: number; section: string; suggestBreak: boolean; question: { prompt: string; format: 'choice' | 'number' | 'order' | 'multi'; choices?: string[]; visual?: any; unit?: string; hint?: string } }
const SHAPES = ['circle', 'square', 'triangle', 'star', 'rectangle', 'hexagon'];

export function Assess() {
  const [token] = useState(() => sessionStorage.getItem(KEY));
  const [q, setQ] = useState<Q | null>(null), [view, setView] = useState<'load' | 'ask' | 'saved' | 'break' | 'end' | 'help' | 'thanks' | 'lost'>('load');
  const [val, setVal] = useState<string | string[]>(''), [helped, setHelped] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [change, setChange] = useState(false), [name, setName] = useState(''), [answered, setAnswered] = useState(0);
  const t0 = useRef(0), offered = useRef(0);
  const fail = (e: unknown) => { if (e instanceof ApiError && e.code === 'session_expired') setView('lost'); setErr(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); };
  const load = useCallback(async () => {
    setBusy(true); setErr('');
    try { const r = await call('next', { token }, { retry: true }); if (r.submitted) { sessionStorage.removeItem(KEY); return setView('thanks'); } setName(r.firstName); if (r.done) return setView('help');
      setQ(r); setAnswered(r.number - 1); setVal(''); setHelped(false); setChange(false); t0.current = Date.now(); if (r.suggestBreak && offered.current !== r.number) { offered.current = r.number; setView('break'); } else setView('ask'); }
    catch (e) { fail(e); } finally { setBusy(false); }
  }, [token]);
  useEffect(() => { if (token && API_URL) load(); else setView('lost'); }, [load, token]);
  const save = async (state: 'answered' | 'skipped' | 'not_taught') => {
    if (busy || !q) return; setBusy(true); setErr('');
    try { if (change) await call('revise', { token, itemId: q.itemId, answer: val }, { retry: true }); else await call('answer', { token, itemId: q.itemId, answer: val, state, assisted: helped, ms: Date.now() - t0.current }, { retry: true }); setAnswered(q.number); if (state !== 'answered') { setBusy(false); return load(); } setView('saved'); }
    catch (e) { fail(e); } finally { setBusy(false); }
  };
  const rest = async () => { setErr(''); try { await call('pause', { token }, { retry: true }); setView('break'); } catch (e) { fail(e); } };
  const young = (q?.grade ?? 3) <= 2;
  const top = view === 'ask' || view === 'saved' ? <button className="btn quietbtn" onClick={rest}>Take a break</button> : undefined;
  if (view === 'lost') return <Shell><Heading>Let’s find your place</Heading><p>{err || 'This page has no assessment open.'}</p><p>Answers already saved are safe. A parent or guardian can confirm their email address to carry on.</p><a className="btn big" href="#/start">Continue</a></Shell>;
  if (view === 'load' || (busy && !q)) return <Shell quiet>{err ? <><Alert>{err}</Alert><button className="btn" onClick={load}>Try again</button></> : <Loading what="Getting your next question" />}</Shell>;
  if (view === 'thanks') return <Shell><Heading>Thank you. The assessment has been received.</Heading><p>All answers are safely saved. An Avibog Nest educator will review them, and a detailed report will follow by email once that review is complete.</p><p><b>Understanding first. Confidence always.</b></p><a className="btn" href="../index.html">Back to the website</a></Shell>;
  if (view === 'help') return <Help name={name} token={token!} done={() => { sessionStorage.removeItem(KEY); setView('thanks'); }} lost={fail} />;
  if (view === 'break') return <Shell quiet><Heading>Time for a rest?</Heading><Alert>{err}</Alert><p>Everything so far is saved. Stretch, have a drink, and come back when you are ready.</p><div className="stack"><button className="btn big" disabled={busy} onClick={load}>I’m ready to carry on</button><button className="btn alt" onClick={() => setView('end')}>Finish for today</button></div></Shell>;
  if (view === 'end') return <Shell quiet><Heading>Finish for today</Heading><p>A parent or guardian can choose what happens next.</p><section className="card"><h2>Come back later</h2><p>Close this page. To carry on, choose Start Assessment on our website and confirm the same email address. The saved answers will be waiting.</p></section>{answered > 0 && <section className="card"><h2>Send what is finished</h2><p>Your answers so far will be reviewed. Some skills will be listed as not assessed.</p><button className="btn alt" onClick={() => setView('help')}>Send now</button></section>}<button className="btn" onClick={load}>Go back to the questions</button></Shell>;
  const it = q!.question, has = Array.isArray(val) ? (it.format === 'order' ? val.length === it.choices!.length : val.length > 0) : !!val.trim();
  return <Shell quiet right={top}><div className={`ask-area ${young ? 'young' : ''}`}>
    <p className="steps">{q!.section} · Question {q!.number}</p><Alert>{err}</Alert>
    {view === 'saved' ? <div className="savedbox"><Heading>Response recorded.</Heading><p>Ready for the next question?</p><div className="stack"><button className="btn big" disabled={busy} onClick={load}>{busy ? 'One moment…' : 'Next question'}</button><button className="btn alt" disabled={busy} onClick={() => { setChange(true); setView('ask'); }}>Change my answer</button></div></div>
      : <form onSubmit={e => { e.preventDefault(); if (has) save('answered'); }}><div className="prompt"><Heading key={q!.itemId}><MathText s={it.prompt} /></Heading><Speak q={it} /></div>
        {it.visual && <Visual v={it.visual} />}
        <Answer key={`${q!.itemId}`} q={it} val={val} set={setVal} />
        <Scratch key={`s${q!.itemId}`} />
        {!change && <label className="check small"><input type="checkbox" checked={helped} onChange={e => setHelped(e.target.checked)} /><span>An adult helped with this one</span></label>}
        <button className="btn big" disabled={!has || busy}>{busy ? 'Saving…' : 'Save my answer'}</button>
        {!change && <div className="links"><button type="button" className="link" disabled={busy} onClick={() => save('skipped')}>I don’t know this one</button><button type="button" className="link" disabled={busy} onClick={() => save('not_taught')}>We have not learned this yet</button></div>}</form>}
  </div></Shell>;
}

/** Uses only voices installed on the device, so no question is sent to a speech company. */
function Speak({ q }: { q: Q['question'] }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null), s = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
  useEffect(() => { if (!s) return; const f = () => setVoice(s.getVoices().find(v => v.localService && v.lang.startsWith('en-US')) ?? s.getVoices().find(v => v.localService && v.lang.startsWith('en')) ?? null); f(); s.addEventListener?.('voiceschanged', f); return () => { s.removeEventListener?.('voiceschanged', f); s.cancel(); }; }, [s]);
  if (!s || !voice) return null;
  const say = (t: string) => t.replace(/\^/g, ' to the power of ').replace(/\u00d7/g, ' times ').replace(/\u00f7/g, ' divided by ').replace(/\u2212/g, ' minus ').replace(/ = \?/g, ' equals what?').replace(/\?(?=\/| |$)(?!$)/g, ' blank ');
  return <button type="button" className="btn alt speak" onClick={() => { s.cancel(); const u = new SpeechSynthesisUtterance([say(q.prompt), ...(q.choices ?? []).map(say)].join('. ')); u.voice = voice; u.rate = 0.9; s.speak(u); }}>Read aloud</button>;
}
function Answer({ q, val, set }: { q: Q['question']; val: string | string[]; set: (v: string | string[]) => void }) {
  if (q.format === 'number') return <Field label="Type your answer" note={q.hint}>{a => <div className="num"><input {...a} value={val as string} onChange={e => set(e.target.value)} inputMode={/fraction|mixed/.test(q.hint ?? '') ? 'text' : 'decimal'} autoComplete="off" maxLength={24} />{q.unit && <span>{q.unit}</span>}{/minus/.test(q.hint ?? '') && <button type="button" className="btn alt key" aria-label="Minus sign" onClick={() => set(String(val).startsWith('\u2212') ? String(val).slice(1) : '\u2212' + val)}>{'\u2212'}</button>}{/fraction|mixed/.test(q.hint ?? '') && <button type="button" className="btn alt key" aria-label="Fraction bar" onClick={() => set(val + '/')}>/</button>}</div>}</Field>;
  const list = Array.isArray(val) ? val : [];
  if (q.format === 'order') return <div className="order"><p id="oh">Choose the items one at a time, in order. Choose an item again to take it out.</p><div className="choices" role="group" aria-labelledby="oh">{q.choices!.map(c => { const i = list.indexOf(c); return <button type="button" key={c} className={`choice ${i >= 0 ? 'on' : ''}`} aria-pressed={i >= 0} onClick={() => set(i >= 0 ? list.filter(x => x !== c) : [...list, c])}><span className="place">{i >= 0 ? i + 1 : ''}</span><span>{c}</span>{i >= 0 && <span className="vh">, number {i + 1} in your order</span>}</button>; })}</div><p aria-live="polite">Your order: <b>{list.length ? list.join(', ') : 'nothing chosen yet'}</b></p></div>;
  const multi = q.format === 'multi';
  return <fieldset className="choices"><legend>{multi ? 'Choose all that are right' : 'Choose one answer'}</legend>{q.choices!.map(c => { const on = multi ? list.includes(c) : val === c; return <label key={c} className={`choice ${on ? 'on' : ''}`}><input type={multi ? 'checkbox' : 'radio'} name="answer" checked={on} onChange={() => set(multi ? (on ? list.filter(x => x !== c) : [...list, c]) : c)} />{SHAPES.includes(c) && q.choices!.every(x => SHAPES.includes(x)) && <ShapeIcon name={c} size={44} />}<span><MathText s={c} /></span></label>; })}</fieldset>;
}
function Scratch() {
  const [open, setOpen] = useState(false), r = useRef<HTMLCanvasElement>(null), pen = useRef(false);
  const at = (e: React.PointerEvent) => { const c = r.current!, b = c.getBoundingClientRect(); return [((e.clientX - b.left) * c.width) / b.width, ((e.clientY - b.top) * c.height) / b.height] as const; };
  return <div className="scratch"><button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close working space' : 'Open working space'}</button>
    {open && <><p className="note">Draw or write here to work it out. This space is not saved or marked. Paper is fine too.</p><canvas ref={r} width={1200} height={480} aria-label="Working space for drawing. You can use paper instead." onPointerDown={e => { pen.current = true; e.currentTarget.setPointerCapture(e.pointerId); const x = r.current!.getContext('2d')!; x.lineWidth = 5; x.lineCap = 'round'; x.strokeStyle = '#3B1C78'; x.beginPath(); x.moveTo(...at(e)); }} onPointerMove={e => { if (!pen.current) return; const x = r.current!.getContext('2d')!; x.lineTo(...at(e)); x.stroke(); }} onPointerUp={() => { pen.current = false; }} /><button type="button" className="link" onClick={() => r.current!.getContext('2d')!.clearRect(0, 0, 1200, 480)}>Clear</button></>}</div>;
}
function Help({ name, token, done, lost }: { name: string; token: string; done: () => void; lost: (e: unknown) => void }) {
  const [d, setD] = useState({ readInstructions: false, enteredAnswers: false, providedHints: false, explainedConcepts: false, other: '', independent: '' as '' | 'yes' | 'no' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const L: [keyof typeof d, string][] = [['readInstructions', 'Read instructions or questions aloud'], ['enteredAnswers', 'Entered answers my child gave'], ['providedHints', 'Gave a hint'], ['explainedConcepts', 'Explained a topic']];
  const go = async () => { if (busy) return; if (!d.independent) return setErr('Please tell us whether your child completed the work independently.'); setBusy(true); setErr('');
    try { await call('finish', { token, declaration: { ...d, independent: d.independent === 'yes' } }, { retry: true }); done(); } catch (e) { if (e instanceof ApiError && e.code === 'session_expired') lost(e); else setErr(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); } finally { setBusy(false); } };
  return <Shell quiet><Heading sub="Please pass the device to your parent or guardian for the last step.">{name ? `Well done for working through that, ${name}.` : 'That is everything for now.'}</Heading><Alert>{err}</Alert>
    <form className="card" onSubmit={e => { e.preventDefault(); go(); }}><h2>For the parent or guardian</h2><fieldset><legend>Did an adult do any of these?</legend>{L.map(([k, t]) => <label className="check" key={k}><input type="checkbox" checked={!!d[k]} onChange={e => setD({ ...d, [k]: e.target.checked })} /><span>{t}</span></label>)}</fieldset>
      <Field label="Any other help" optional>{a => <input {...a} value={d.other} maxLength={1000} onChange={e => setD({ ...d, other: e.target.value })} />}</Field>
      <fieldset><legend>Did your child work out the answers independently?</legend>{(['yes', 'no'] as const).map(x => <label className="check" key={x}><input type="radio" name="ind" checked={d.independent === x} onChange={() => setD({ ...d, independent: x })} /><span>{x === 'yes' ? 'Yes' : 'No, or not always'}</span></label>)}</fieldset>
      <p className="note">Honest answers help us understand what your child needs. There is no wrong choice.</p><button className="btn big" disabled={busy}>{busy ? 'Sending…' : 'Submit the assessment'}</button></form></Shell>;
}
