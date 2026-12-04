import * as Linking from 'expo-linking';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { authClient, clearAuthTokens } from '@/lib/auth';

export type SignedInUser = { id: string; email: string; name?: string };

type AuthContextValue = {
  user: SignedInUser | null;
  /** True until the stored session has been read once; the gate waits for it. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Delete the account itself. Both app stores require this to be reachable in-app. */
  deleteAccount: (password: string) => Promise<void>;
  refresh: () => Promise<SignedInUser | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Who is signed in. The archive belongs to an account, so every screen that shows or
 * changes photographs waits for this: while it loads the app shows nothing rather than
 * someone else's (or nobody's) roll.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async (): Promise<SignedInUser | null> => {
    try {
      // Reading the session is what brings back a fresh `set-auth-jwt` header, which the
      // client stores as the bearer the api-service verifies.
      const session = await authClient.getSession();
      if (session?.data?.user) {
        const next = session.data.user as SignedInUser;
        setUser(next);
        return next;
      }
      // Only a 401 means signed out for real; a 5xx or a network hiccup says nothing.
      if (!session?.error || session.error.status === 401 || session?.data === null) {
        setUser(null);
        await clearAuthTokens();
      }
      return null;
    } catch {
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    refresh().finally(() => setLoading(false));

    // Apple/Google hand the session back through the app's own link.
    const subscription = Linking.addEventListener('url', () => {
      refresh();
    });
    return () => subscription.remove();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await authClient.signIn.email({ email, password });
    if (error) throw new Error(error.message || 'No se pudo entrar');
    await refresh();
  };

  const signUp = async (email: string, password: string, name: string) => {
    const { error } = await authClient.signUp.email({ email, password, name });
    if (error) throw new Error(error.message || 'No se pudo crear la cuenta');
    await refresh();
  };

  const signOut = async () => {
    try {
      await authClient.signOut();
    } catch {
      // Signing out locally is what matters; a failed server call must not trap anyone.
    }
    setUser(null);
    await clearAuthTokens();
  };

  const deleteAccount = async (password: string) => {
    const { error } = await authClient.deleteUser({ password });
    if (error) throw new Error(error.message || 'No se pudo borrar la cuenta');
    setUser(null);
    await clearAuthTokens();
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signOut, deleteAccount, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
