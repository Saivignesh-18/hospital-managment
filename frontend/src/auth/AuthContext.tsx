import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { api, tokenStore } from '../lib/api';
import { AuthUser, AuthResponse, Role } from '../lib/types';
import { connectSocket, disconnectSocket } from '../lib/socket';

interface LoginArgs {
  tenantSlug: string;
  email: string;
  password: string;
}
interface RegisterArgs {
  tenantSlug: string;
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
  role?: Role;
  licenseId?: string;
  department?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (args: LoginArgs) => Promise<void>;
  register: (args: RegisterArgs) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    if (!tokenStore.access) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data);
      connectSocket();
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const applyAuth = (res: AuthResponse) => {
    tokenStore.set(res.accessToken, res.refreshToken);
    setUser(res.user);
    connectSocket();
  };

  const login = async (args: LoginArgs) => {
    const { data } = await api.post('/auth/login', args);
    applyAuth(data.data);
  };

  const register = async (args: RegisterArgs) => {
    const { data } = await api.post('/auth/register', args);
    applyAuth(data.data);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    tokenStore.clear();
    disconnectSocket();
    setUser(null);
  };

  const hasPermission = (perm: string) => !!user?.permissions.includes(perm);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
