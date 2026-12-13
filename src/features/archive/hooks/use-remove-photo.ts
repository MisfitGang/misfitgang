import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { deleteSharedPhoto, isWrongKey } from '@/features/archive/lib/archive-api';
import { usePhotoThumbsStore } from '@/features/archive/store/photo-thumbs-store';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';

export type RemoveState = 'idle' | 'removing' | 'locked' | 'failed';

/**
 * Taking a photograph back out of the shared archive. The server only accepts this from
 * whoever holds the archive password, so a phone without it can look but not delete.
 */
export function useRemovePhoto() {
  const key = useSharedArchiveStore((s) => s.key);
  const refresh = useSharedArchiveStore((s) => s.refresh);
  const [state, setState] = useState<RemoveState>('idle');

  const remove = async (id: string): Promise<boolean> => {
    if (state === 'removing') return false;
    if (!key) {
      setState('locked');
      return false;
    }
    setState('removing');
    try {
      await deleteSharedPhoto(id, key);
      // The small local copy is the app's, not the server's: it goes with the photograph.
      usePhotoThumbsStore.getState().forget(id);
      await refresh();
      Presets.System.notificationSuccess();
      setState('idle');
      return true;
    } catch (error) {
      Presets.System.notificationWarning();
      const refused = isWrongKey(error);
      // Same as adding: a refused password is forgotten so it can be asked for again.
      if (refused) useSharedArchiveStore.getState().setKey(null);
      setState(refused ? 'locked' : 'failed');
      return false;
    }
  };

  return { state, remove };
}
