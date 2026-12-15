import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, Sparkles, ArrowLeftRight, MessagesSquare, LineChart, User, LogOut, Settings, Globe, Check, BookMarked } from 'lucide-react';
import { useAuth } from '../lib/context.jsx';
import { LANGS, useT } from '../lib/i18n.jsx';
import { Avatar, Logo } from './ui.jsx';

function useClickAway(ref, cb) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, cb]);
}

export function LangSwitch() {
  const { lang, setLang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useClickAway(ref, () => setOpen(false));
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(o => !o)} aria-label="Language">
        <Globe size={16} /> <span className="hide-sm">{LANGS.find(l => l.code === lang)?.label}</span>
      </button>
      {open && (
        <div className="menu" style={{ minWidth: 170 }}>
          {LANGS.map(l => (
            <button key={l.code} className={lang === l.code ? 'on' : ''} onClick={() => { setLang(l.code); setOpen(false); }}>
              <span style={{ flex: 1 }}>{l.label}</span>{lang === l.code && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Nav() {
  const { user, logout, inbox } = useAuth();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const nav = useNavigate();
  useClickAway(ref, () => setOpen(false));

  const LINKS = [
    { to: '/discover', label: t('nav.market'), icon: Compass },
    { to: '/matches', label: t('nav.matches'), icon: Sparkles },
    { to: '/exchanges', label: t('nav.swaps'), icon: ArrowLeftRight, inbox: true },
    { to: '/messages', label: t('nav.messages'), icon: MessagesSquare },
    { to: '/analytics', label: t('nav.analytics'), icon: LineChart },
  ];

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <Link to={user ? '/discover' : '/'}><Logo /></Link>
          {user ? (
            <nav className="nav-links">
              {LINKS.map(l => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <l.icon size={16} /> {l.label}
                  {l.inbox && inbox > 0 && <span className="nav-pill">{inbox}</span>}
                </NavLink>
              ))}
            </nav>
          ) : (
            <nav className="nav-links">
              <a className="nav-link" href="/#how">{t('nav.how')}</a>
              <a className="nav-link" href="/#features">{t('nav.features')}</a>
              <a className="nav-link" href="/#stories">{t('nav.stories')}</a>
            </nav>
          )}
          <div className="spacer" />
          <LangSwitch />
          {user ? (
            <div ref={ref} style={{ position: 'relative' }}>
              <button onClick={() => setOpen(o => !o)} style={{ border: 0, background: 'none', padding: 0, display: 'flex' }} aria-label="Account menu">
                <Avatar user={user} size={36} />
              </button>
              {open && (
                <div className="menu" onClick={() => setOpen(false)}>
                  <div className="row" style={{ padding: '8px 10px 10px' }}>
                    <Avatar user={user} size={38} />
                    <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{user.name}</div><div className="small faint">{user.email}</div></div>
                  </div>
                  <hr className="divider" style={{ margin: '0 0 6px' }} />
                  <Link to={`/u/${user.id}`}><User size={16} /> {t('nav.profile')}</Link>
                  <Link to={`/passport/${user.id}`}><BookMarked size={16} /> {t('nav.passport')}</Link>
                  <Link to="/profile"><Settings size={16} /> {t('nav.edit')}</Link>
                  <button onClick={() => { logout(); nav('/'); }}><LogOut size={16} /> {t('nav.logout')}</button>
                </div>
              )}
            </div>
          ) : (
            <div className="row" style={{ gap: 6 }}>
              <Link to="/auth?mode=login" className="btn btn-ghost hide-sm">{t('nav.login')}</Link>
              <Link to="/auth?mode=register" className="btn btn-ink">{t('nav.start')}</Link>
            </div>
          )}
        </div>
      </header>

      {user && (
        <nav className="tabbar">
          {LINKS.slice(0, 4).map(l => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <l.icon size={20} /> {l.label}
              {l.inbox && inbox > 0 && <span className="nav-pill">{inbox}</span>}
            </NavLink>
          ))}
          <NavLink to="/analytics" className={({ isActive }) => (isActive ? 'active' : '')}><User size={20} /> {t('nav.me')}</NavLink>
        </nav>
      )}
    </>
  );
}
