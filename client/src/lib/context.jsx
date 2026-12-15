import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Check, AlertTriangle } from 'lucide-react';
import { api, tokenStore } from './api.js';

// ── Auth ────────────────────────────────────────────────────
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [inbox, setInbox] = useState(0);

  const refreshInbox = useCallback(async () => {
    try {
      const ex = await api('/exchanges');
      setInbox(ex.filter(e => e.status === 'pending' && e.direction === 'incoming').length);
    } catch {}
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) { setReady(true); return; }
    api('/me').then(u => { setUser(u); refreshInbox(); }).catch(() => tokenStore.set(null)).finally(() => setReady(true));
  }, [refreshInbox]);

  const login = async (email, password) => {
    const { token, user } = await api('/auth/login', { method: 'POST', body: { email, password } });
    tokenStore.set(token); setUser(user); refreshInbox();
    return user;
  };
  const register = async (data) => {
    const { token, user } = await api('/auth/register', { method: 'POST', body: data });
    tokenStore.set(token); setUser(user);
    return user;
  };
  const logout = () => { tokenStore.set(null); setUser(null); setInbox(0); };

  return (
    <AuthCtx.Provider value={{ user, setUser, ready, login, register, logout, inbox, refreshInbox }}>
      {children}
    </AuthCtx.Provider>
  );
}

// ── Toasts ──────────────────────────────────────────────────
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    setItems(i => [...i, { id, msg, type }]);
    setTimeout(() => setItems(i => i.filter(t => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts">
        {items.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span className="ic">{t.type === 'error' ? <AlertTriangle size={12} /> : <Check size={13} strokeWidth={3} />}</span>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

