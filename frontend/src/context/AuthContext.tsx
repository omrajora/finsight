import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../api/client';

interface User {
  id: string;
  name: string;
  email: string;
  monthlyIncome?: number;
  currency?: string;
  emailVerified?: boolean;
  twofaEnabled?: boolean;
  avatarUrl?: string;
}

interface LoginResult {
  requires2fa?: boolean;
  pendingToken?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  verify2fa: (pendingToken: string, code: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  register: (name: string, email: string, password: string, monthlyIncome?: number) => Promise<{ emailDelivered: boolean; devVerifyLink?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('finsight_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => localStorage.removeItem('finsight_token'))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string): Promise<LoginResult> {
    const res = await api.post('/auth/login', { email, password });
    if (res.requires2fa) return { requires2fa: true, pendingToken: res.pendingToken };
    localStorage.setItem('finsight_token', res.token);
    setUser(res.user);
    return {};
  }

  async function verify2fa(pendingToken: string, code: string) {
    const res = await api.post('/auth/2fa/verify-login', { pendingToken, code });
    localStorage.setItem('finsight_token', res.token);
    setUser(res.user);
  }

  async function loginWithGoogle(idToken: string) {
    const res = await api.post('/auth/google', { idToken });
    localStorage.setItem('finsight_token', res.token);
    setUser(res.user);
  }

  async function register(name: string, email: string, password: string, monthlyIncome?: number) {
    const res = await api.post('/auth/register', { name, email, password, monthlyIncome });
    localStorage.setItem('finsight_token', res.token);
    setUser(res.user);
    return { emailDelivered: res.emailDelivered, devVerifyLink: res.devVerifyLink };
  }

  function logout() {
    localStorage.removeItem('finsight_token');
    setUser(null);
  }

  async function refreshUser() {
    const res = await api.get('/auth/me');
    setUser(res.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, verify2fa, loginWithGoogle, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
