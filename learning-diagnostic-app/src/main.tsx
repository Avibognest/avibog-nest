import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import './styles.css';
import { Landing, Start } from './Family';
import { Assess } from './Assess';
import { StudentScreen } from './StudentScreen';
import { Loading, Shell } from './ui';
const FamilyReport = lazy(() => import('./FamilyReport'));
const FamilyProgress = lazy(() => import('./ProgressView'));
const Staff = lazy(() => import('./Staff'));
const route = () => location.hash.replace(/^#\/?/, '') || 'home';
function App() {
  const [r, set] = useState(route); useEffect(() => { const f = () => set(route()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (r.startsWith('staff')) return <Suspense fallback={<Shell><Loading /></Shell>}><Staff path={r.split('/').slice(1).map(decodeURIComponent)} /></Suspense>;
  if (r.startsWith('report/')) return <Suspense fallback={<Shell><Loading /></Shell>}><FamilyReport key={r} token={r.slice(7)} /></Suspense>;
  if (r.startsWith('progress/')) return <Suspense fallback={<Shell><Loading /></Shell>}><FamilyProgress key={r} token={r.slice(9)} /></Suspense>;
  if (r.startsWith('screen/')) return <StudentScreen key={r} token={r.slice(7)} />;
  if (r === 'start') return <Start />;
  if (r === 'assessment') return <Assess />;
  return <Landing />;
}
createRoot(document.getElementById('root')!).render(<App />);
