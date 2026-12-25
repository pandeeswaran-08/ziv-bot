import { createContext, useContext, useState, type ReactNode } from 'react';
import { nativeBridge } from '../services/nativeBridge';

export interface AuthUser {
  email: string;
  name: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  signIn: (user: AuthUser, token?: string) => void;
  signOut: () => void;
}

const AUTH_USER_KEY = 'ziv-auth-user';

const AuthContext = createContext<AuthContextValue>({
  user: null,
  signIn: () => {},
  signOut: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = window.localStorage.getItem(AUTH_USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const signIn = (nextUser: AuthUser, token?: string) => {
    setUser(nextUser);
    try {
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
      if (token) nativeBridge.saveToken('auth_access_token', token);
    } catch {
      // ignore storage errors
    }
  };

  const signOut = () => {
    setUser(null);
    nativeBridge.musicStop();
    nativeBridge.clearToken('auth_access_token');
    try {
      window.localStorage.removeItem(AUTH_USER_KEY);
    } catch {
      // ignore
    }
  };

  return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
