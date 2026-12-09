import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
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

  const add = async () => {
    if (state === 'adding') return;
    // Read at call time, not at render time: the password can be saved by the unlock
    // sheet a moment before this runs, and the render that closed over `null` is stale.
    const key = useSharedArchiveStore.getState().key;
    if (!key) {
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
      Presets.System.notificationWarning();
      setState(isWrongKey(error) ? 'locked' : 'failed');
    }
  };

  return { state, add };
}
