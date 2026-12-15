import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './lib/context.jsx';
import Nav from './components/Nav.jsx';
import { SkyDeco } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Discover from './pages/Discover.jsx';
import Matches from './pages/Matches.jsx';
import Exchanges from './pages/Exchanges.jsx';
import ProfileEdit from './pages/ProfileEdit.jsx';
import Profile from './pages/Profile.jsx';
import Messages from './pages/Messages.jsx';
import Studio from './pages/Studio.jsx';
import Passport from './pages/Passport.jsx';
import Analytics from './pages/Analytics.jsx';

function Private({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/auth?mode=login" replace />;
}

export default function App() {
  const { user, ready } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  if (!ready) return <div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}><span className="spinner" /></div>;

  return (
    <>
      <Nav />
      <main>
        {pathname !== '/' && <SkyDeco />}
        <Routes>
          <Route path="/" element={user ? <Navigate to="/discover" replace /> : <Landing />} />
          <Route path="/auth" element={user ? <Navigate to="/discover" replace /> : <Auth />} />
          <Route path="/discover" element={<Private><Discover /></Private>} />
          <Route path="/matches" element={<Private><Matches /></Private>} />
          <Route path="/exchanges" element={<Private><Exchanges /></Private>} />
          <Route path="/messages" element={<Private><Messages /></Private>} />
          <Route path="/studio/:id" element={<Private><Studio /></Private>} />
          <Route path="/passport/:id" element={<Private><Passport /></Private>} />
          <Route path="/analytics" element={<Private><Analytics /></Private>} />
          <Route path="/profile" element={<Private><ProfileEdit /></Private>} />
          <Route path="/u/:id" element={<Private><Profile /></Private>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
