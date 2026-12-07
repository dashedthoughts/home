import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Project from './pages/Project.jsx';
import Play from './pages/Play.jsx';
import System from './pages/System.jsx';
const Chill = lazy(() => import('./pages/Chill.jsx'));
const Arcade = lazy(() => import('./pages/Arcade.jsx'));
const GameHost = lazy(() => import('./pages/GameHost.jsx'));
const Chhat = lazy(() => import('./pages/Chhat.jsx'));
import { InkDefs } from './components/Comic.jsx';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    // instant: a smooth reset would race the scroll to a #section on the new page
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return (
    <>
    <InkDefs />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/p/:slug" element={<Project />} />
      <Route path="/play" element={<Play />} />
      <Route path="/system" element={<System />} />
      <Route path="/chill" element={<Suspense fallback={<main id="content" className="chill" />}><Chill /></Suspense>} />
      <Route path="/arcade" element={<Suspense fallback={<main id="content" className="arcade" />}><Arcade /></Suspense>} />
      <Route path="/chhat" element={<Suspense fallback={<main id="content" className="chhat" />}><Chhat /></Suspense>} />
      <Route path="/arcade/:id" element={<Suspense fallback={<main id="content" className="gamehost" />}><GameHost /></Suspense>} />
      {/* bare #work, #memes... (middle-click, copied links) mean a section of home */}
      {['work', 'memes', 'photos', 'contact', 'content'].map((id) => (
        <Route key={id} path={`/${id}`} element={<Navigate to={{ pathname: '/', hash: `#${id}` }} replace />} />
      ))}
      <Route path="*" element={<Project />} />
    </Routes>
    </>
  );
}
