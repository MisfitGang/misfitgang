import { router, useSegments } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { AppState, View } from 'react-native';

import { syncArchive } from '@/features/archive/lib/sync-archive';
import { useAuth } from '@/contexts/auth-context';

/**
 * The archive belongs to an account, so every screen sits behind this. Nobody signed in
 * means the door; signed in means the archive, and the account's photographs are pulled
 * down before anyone starts looking.
 *
 * Redirecting from an effect rather than a button keeps the guard in one place: whatever
 * screen a deep link tried to open, the person ends up where they belong.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();

  const onAccess = segments[0] === 'acceso';

  useEffect(() => {
    if (loading) return;
    if (!user && !onAccess) router.replace('/acceso');
    if (user && onAccess) router.replace('/');
  }, [user, loading, onAccess]);

  useEffect(() => {
    if (!user) return;
    // Offline: the phone's own copy is still the archive, and the next open retries.
    syncArchive().catch(() => undefined);

    // Coming back to the app is the other moment a photograph may have been added on a
    // second phone; the archive is already readable, so this only catches up.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncArchive().catch(() => undefined);
    });
    return () => subscription.remove();
  }, [user]);

  // Until the stored session has been read once, showing either side would flash the
  // wrong screen; the archive's ink is what the app already shows while it starts.
  if (loading) return <View className="flex-1 bg-background" />;

  return <>{children}</>;
}
