import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export const homeFor = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/dashboard';
};
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('lms_token');
    if (!token) return setLoading(false);
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem('lms_token')).finally(() => setLoading(false));
  }, []);
  const login = (token, account) => {
    localStorage.setItem('lms_token', token);
    setUser(account);
  };
  const logout = () => { localStorage.removeItem('lms_token'); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}
