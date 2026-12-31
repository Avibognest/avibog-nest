import { useEffect, useState } from 'react';
import { call } from './api';
import ParentReport from './ParentReport';
import PdfButton from './PdfButton';
import { API_URL, CONTACT } from './settings';
import { day, type Report } from './report-model';
import { Heading, Loading, Shell } from './ui';
export default function FamilyReport({ token }: { token: string }) {
  const [d, setD] = useState<{ report: Report; expiresAt: string } | null>(null), [err, setErr] = useState('');
  useEffect(() => { if (!API_URL) return setErr('Reports are not available on this website yet.'); call('report_open', { token }, { retry: true }).then(setD, e => setErr(e.message)); }, [token]);
  if (err) return <Shell><Heading>Your report</Heading><div className="card notice"><p>{err}</p><p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></div></Shell>;
  if (!d) return <Shell><Loading what="Opening your report" /></Shell>;
  return <Shell><div className="rtools"><PdfButton r={d.report} alt={false} /><p className="note">This private link works until {day(d.expiresAt)}. Please do not share it. Anyone who has it can read the report.</p></div><ParentReport r={d.report} /></Shell>;
}
