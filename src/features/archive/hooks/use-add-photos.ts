import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { syncArchive } from '@/features/archive/lib/sync-archive';
import { storePickedPhoto, useUploadsStore } from '@/features/archive/store/uploads-store';

export type AddState = 'idle' | 'adding' | 'denied' | 'failed';

/**
 * Adding photographs, from the phone's own library. The system picker is the permission
 * prompt it built for this, so there is no custom screen before it: the person chooses
 * pictures, and each one is copied into the app before it joins the archive.
 */
export function useAddPhotos() {
  const addPhotos = useUploadsStore((s) => s.addPhotos);
  const [state, setState] = useState<AddState>('idle');

  const add = async () => {
    if (state === 'adding') return;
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

      const stored = await Promise.all(
        result.assets.map((asset) =>
          storePickedPhoto({
            uri: asset.uri,
            width: asset.width,
            height: asset.height,
            fileName: asset.fileName ?? null,
          }),
        ),
      );

      addPhotos(stored);
      Presets.System.notificationSuccess();
      setState('idle');

      // The photographs are on the phone already; sending them to the account is what
      // puts them on the person's other phones. A failed sync must not undo the add:
      // the next open retries it.
      syncArchive().catch(() => undefined);
    } catch {
      Presets.System.notificationWarning();
      setState('failed');
    }
  };

  return { state, add };
}
