import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try { const { data } = await authApi.me(); setUser(data.data.user); return data.data.user; }
    catch { setUser(null); return null; }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);
  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('nalum:session-expired', expire);
    return () => window.removeEventListener('nalum:session-expired', expire);
  }, []);

  const login = async credentials => {
    const { data } = await authApi.login(credentials);
    setUser(data.data.user);
    return data.data.user;
  };
  const register = async values => (await authApi.register(values)).data.data.user;
  const logout = async () => { await authApi.logout(); setUser(null); };
  const updateProfile = async values => {
    const { data } = await authApi.update(values);
    setUser(data.data.user);
    return data.data.user;
  };

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser, updateProfile }), [user, loading, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
