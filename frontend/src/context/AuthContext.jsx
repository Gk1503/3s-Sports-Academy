import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { queryClient } from '../services/queryClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authenticated | anonymous

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/auth/session');
      setUser(res.data.data);
      setStatus(res.data.data ? 'authenticated' : 'anonymous');
    } catch {
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  useEffect(() => {
    api
      .get('/auth/session')
      .then((res) => {
        setUser(res.data.data);
        setStatus(res.data.data ? 'authenticated' : 'anonymous');
      })
      .catch(() => {
        setUser(null);
        setStatus('anonymous');
      });
    const onExpired = () => {
      setUser(null);
      setStatus('anonymous');
      queryClient.clear();
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    queryClient.clear();
    setUser(res.data.data);
    setStatus('authenticated');
    return res.data.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      queryClient.clear();
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const value = useMemo(() => ({ user, status, login, logout, refresh, setUser }), [user, status, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export const ROLE_LABELS = { admin: 'Administrator', senior_coach: 'Senior Coach', coach: 'Coach', athlete: 'Athlete' };
export const hasRole = (user, ...roles) => Boolean(user && roles.includes(user.role));
