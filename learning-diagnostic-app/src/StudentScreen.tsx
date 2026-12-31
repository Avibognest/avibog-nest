import { useEffect, useRef, useState } from 'react';
import { ApiError, call } from './api';
import { API_URL } from './settings';
import { Passage, Picture } from './passage';
import { MathText, ShapeIcon, Visual } from './visuals';
import { Alert, Shell } from './ui';
const SHAPES = ['circle', 'square', 'triangle', 'star', 'rectangle', 'hexagon'];
/** The screen a tutor shares with a child. It is read-only: the tutor records the answer, and nothing about results is ever sent here. */
export function StudentScreen({ token }: { token: string }) {
  const [v, setV] = useState<any>(null), [err, setErr] = useState(''), closed = useRef(false);
  useEffect(() => {
    if (!API_URL) return setErr('This screen is not connected yet.');
    let on = true, timer = 0; const tick = async () => { try { const r = await call('student_view', { token }); if (on) { setV(r); setErr(''); } } catch (e) { if (on && e instanceof ApiError) { if (e.code === 'session_expired') { closed.current = true; setV(null); } setErr(e.message); } } if (on && !closed.current) timer = window.setTimeout(tick, document.hidden ? 5000 : 1500); };
    tick(); return () => { on = false; clearTimeout(timer); };
  }, [token]);
  const q = v?.question;
  return <Shell quiet><div className={`ask-area ${(v?.grade ?? 3) <= 2 ? 'young' : ''}`} aria-live="polite">
    <Alert>{!v || closed.current ? err : ''}</Alert>{v && err && <p className="note" role="status">Reconnecting…</p>}{!v && !err && <p className="loading" role="status">Opening your screen…</p>}
    {v?.show === 'ready' && <><h1>Hello, {v.firstName}!</h1><p>Your tutor will start soon. There is no rush today, and it is fine not to know something.</p></>}
    {v?.show === 'rest' && <><h1>Time for a rest</h1><p>Stretch, have a drink, and come back when you are ready.</p></>}
    {v?.show === 'thanks' && <><h1>Thank you, {v.firstName}.</h1><p>That is everything for now. You can close this page.</p></>}
    {v?.show === 'passage' && <Passage p={v.passage} />}
    {v?.show === 'question' && q && <div key={v.itemId}><p className="steps">{v.section} · Question {v.number}</p>{q.passage && <Passage p={q.passage} />}<h1><MathText s={q.prompt} /></h1>{q.visual && <Visual v={q.visual} />}
      {q.choices && <ul className={`choices see ${q.pictures ? 'pics' : ''}`} aria-label="Answers to choose from">{q.choices.map((c: string) => <li key={c} className="choice">{q.pictures ? <><Picture name={c} />{q.pictures === 'named' && <span>{c}</span>}</> : <>{SHAPES.includes(c) && q.choices.every((x: string) => SHAPES.includes(x)) && <ShapeIcon name={c} size={44} />}<span><MathText s={c} /></span></>}</li>)}</ul>}
      {q.format === 'multi' && <p className="note">More than one answer may be right.</p>}{q.format === 'order' && <p className="note">Say them in order.</p>}{q.unit && <p className="note">Answer in {q.unit}.</p>}</div>}
  </div></Shell>;
}
