import { useEffect, useState } from 'react';
import { call } from './api';
import ParentReport from './ParentReport';
import PdfButton from './PdfButton';
import { API_URL, CONTACT } from './settings';
import { day, type Report } from './report-model';
import { Alert, Field, Heading, Loading, Shell } from './ui';
import { Private, ReportDoor, useReport } from './ReportDoor';
export default function FamilyReport({ token }: { token: string }) {
  const { d, err, ask, pass, passed, close } = useReport<{ report: Report; expiresAt: string }>('report', token);
  if (err) return <Shell><Heading>Your report</Heading><div className="card notice"><p>{err}</p><p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></div></Shell>;
  if (ask) return <ReportDoor kind="report" token={token} passed={passed} />;
  if (!d) return <Shell><Loading what="Opening your report" /></Shell>;
  return <Shell><div className="rtools"><PdfButton r={d.report} alt={false} /><Private until={day(d.expiresAt)} close={close} /></div><ParentReport r={d.report} /><Talk token={token} pass={pass} link={d.report.meta.consultationLink} /></Shell>;
}
/** Asking for a time to talk. There is no obligation, and nothing about price is asked here. */
function Talk({ token, pass, link }: { token: string; pass: string; link: string | null }) {
  const [f, setF] = useState({ message: '', availability: '' }), [state, setState] = useState<'' | 'busy' | 'done'>(''), [err, setErr] = useState('');
  if (state === 'done') return <section className="card" role="status"><h2>Thank you</h2><p>We have your request and will write to you to arrange a time to talk.</p></section>;
  return <section className="card"><h2>Talk with us about this report</h2><p>Ask anything you like. There is no obligation.</p>{link && <p><a className="btn" href={link} target="_blank" rel="noopener noreferrer">Choose a time</a></p>}<Alert>{err}</Alert><form onSubmit={async e => { e.preventDefault(); setState('busy'); setErr(''); try { await call('report_talk', { token, pass, ...f }); setState('done'); } catch (x) { setErr((x as Error).message); setState(''); } }}><Field label="Your questions" optional>{a => <textarea {...a} rows={3} maxLength={2000} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} />}</Field><Field label="Days and times that suit you" optional>{a => <input {...a} maxLength={500} value={f.availability} onChange={e => setF({ ...f, availability: e.target.value })} />}</Field><button className={`btn ${link ? 'alt' : ''}`} disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Ask us to contact you'}</button></form></section>;
}
