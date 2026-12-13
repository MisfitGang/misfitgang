import { useState } from 'react';
import * as MediaLibrary from 'expo-media-library';
import { Presets } from 'react-native-pulsar';

import type { Frame } from '@/features/archive/data/frames';
import { prepareFrameFile } from '@/features/archive/lib/frame-file';

export type SaveState = 'idle' | 'saving' | 'saved' | 'denied' | 'failed';

/**
 * Keeping the photograph on the phone's own camera roll. The gallery promises a photo can
 * be "descargada" from here, and the share sheet alone does not keep it: sharing sends the
 * picture somewhere else, this puts it in Fotos.
 *
 * `Asset.create` is the current API. The old `saveToLibraryAsync` still exists in the
 * package but throws in runtime on this version, which is what made every save fail.
 */
export function useSaveFrame(frame: Frame) {
  const [state, setState] = useState<SaveState>('idle');

  const save = async () => {
    if (state === 'saving') return;
    setState('saving');

    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
      if (!permission.granted) {
        Presets.System.notificationWarning();
        setState('denied');
        return;
      }

      const file = await prepareFrameFile(frame);
      await MediaLibrary.Asset.create(file.uri);
      Presets.System.notificationSuccess();
      setState('saved');
    } catch {
      Presets.System.notificationWarning();
      setState('failed');
    }
  };

  // Swiping to another photograph must not keep the last one's "Guardada" label.
  const [previous, setPrevious] = useState(frame.id);
  if (previous !== frame.id) {
    setPrevious(frame.id);
    setState('idle');
  }

  return { state, save };
}
