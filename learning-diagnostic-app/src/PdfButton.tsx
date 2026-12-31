import { useState } from 'react';
import type { Report } from './report-model';
import type { Record as Rec } from './record-model';
export default function PdfButton({ r, alt = true, label = 'Download as PDF', record }: { r: Report; alt?: boolean; label?: string; record?: () => Promise<Rec> }) {
  const [st, set] = useState<'' | 'busy' | 'bad'>('');
  return <><button type="button" className={`btn ${alt ? 'alt' : ''}`} disabled={st === 'busy'} onClick={async () => { set('busy'); try { const pdf = await import('./report-pdf'); await (record ? pdf.downloadRecord(r, await record()) : pdf.downloadPdf(r)); set(''); } catch (e) { console.warn('pdf', e); set('bad'); } }}>{st === 'busy' ? 'Making the PDF…' : label}</button>{st === 'bad' && <span role="alert">The PDF could not be made. Please try again.</span>}</>;
}
