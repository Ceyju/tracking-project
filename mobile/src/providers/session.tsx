import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { mobileApi } from '@/lib/api';
import { getDevicePayload, getInstallationId } from '../lib/device';
import { clearCachedQueue, clearSession, loadSession, saveSession } from '../lib/storage';
import type { FieldManager, Session } from '@/lib/types';

type SessionContextValue = {
  ready: boolean;
  user: FieldManager | null;
  signIn: (email: string, password: string) => Promise<FieldManager>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<FieldManager | null>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<FieldManager | null>(null);

  const refreshUser = useCallback(async () => {
    const session = await loadSession();
    if (!session) {
      setUser(null);
      return null;
    }
    try {
      const current = await mobileApi.me();
      await saveSession({ ...session, user: current });
      setUser(current);
      return current;
    } catch {
      await clearSession();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    loadSession().then((session) => {
      if (!session) return null;
      return mobileApi.me().then(async (current) => {
        await saveSession({ ...session, user: current });
        setUser(current);
      }).catch(async () => { await clearSession(); });
    }).finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const session: Session = await mobileApi.login({ email, password, ...(await getDevicePayload()) });
    await saveSession(session);
    setUser(session.user);
    return session.user;
  }, []);

  const signOut = useCallback(async () => {
    try { await mobileApi.logout(await getInstallationId()); } catch { /* local sign-out still wins */ }
    if (user) await clearCachedQueue(user.id);
    await clearSession();
    setUser(null);
  }, [user]);

  const value = useMemo(() => ({ ready, user, signIn, signOut, refreshUser }), [ready, user, signIn, signOut, refreshUser]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
