import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { isWrongKey, uploadSharedPhoto } from '@/features/archive/lib/archive-api';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';

export type AddState = 'idle' | 'adding' | 'denied' | 'failed' | 'locked';

/**
 * Adding photographs to the shared archive, from the phone's own library.
 *
 * The picker is the permission prompt the system built for this, so there is no custom
 * screen before it. Each chosen picture is sent to the archive's server, which is what
 * makes it appear on every phone — there is no copy kept on this one that only it can
 * see.
 *
 * Uploading needs the archive password. `add` reports `locked` when the phone has none
 * (or the server refuses it), and the screen asks for it before trying again.
 */
export function useAddPhotos() {
  const refresh = useSharedArchiveStore((s) => s.refresh);
  const [state, setState] = useState<AddState>('idle');
  // `state` from the render that closed over this is stale (the sheet can call `add`
  // twice within one render), so the guard reads a ref that is true the instant it runs.
  const busy = useRef(false);

  const add = async () => {
    if (busy.current) return;
    busy.current = true;
    // Read at call time, not at render time: the password can be saved by the unlock
    // sheet a moment before this runs, and the render that closed over `null` is stale.
    const key = useSharedArchiveStore.getState().key;
    if (!key) {
      busy.current = false;
      setState('locked');
      return;
    }
    setState('adding');

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 12,
        quality: 1,
        exif: false,
      });

      if (result.canceled) {
        setState('idle');
        return;
      }

      for (const asset of result.assets) {
        const bare = asset.fileName?.replace(/\.[^.]+$/, '').trim();
        await uploadSharedPhoto({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          title: bare && bare.length > 0 ? bare : 'Sin título',
          key,
        });
      }

      await refresh();
      Presets.System.notificationSuccess();
      setState('idle');
    } catch (error) {
      // A batch that stopped halfway still put its first pictures on the archive: the
      // shelf is refreshed so they are there, instead of appearing only on the next visit.
      await refresh().catch(() => {});
      Presets.System.notificationWarning();
      const refused = isWrongKey(error);
      // A password the server no longer accepts is forgotten, so the next tap asks for
      // it again instead of failing every time from behind a password nobody can change.
      if (refused) useSharedArchiveStore.getState().setKey(null);
      setState(refused ? 'locked' : 'failed');
    } finally {
      // Every way out releases the guard: a picker that never opens, a refused upload,
      // or a finished one. Otherwise the button stays on "Añadiendo…" for good.
      busy.current = false;
    }
  };

  return { state, add };
}
