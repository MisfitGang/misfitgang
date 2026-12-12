import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { archive, type Frame } from '@/features/archive/data/frames';
import { mimeOfFile, prepareFrameFile } from '@/features/archive/lib/frame-file';

export type ShareState = 'idle' | 'sharing' | 'unsupported' | 'failed';

/**
 * Sending the photograph itself, not a link to it: the frame is written to disk and handed
 * to the system share sheet, so it lands in Messages, Instagram, AirDrop or wherever the
 * person picks as an actual picture. The archive's address rides along as the message, so
 * whoever receives it knows where the rest came from.
 */
export function useShareFrame(frame: Frame) {
  const [state, setState] = useState<ShareState>('idle');

  const share = async () => {
    if (state === 'sharing') return;
    setState('sharing');

    try {
      if (!(await Sharing.isAvailableAsync())) {
        Presets.System.notificationWarning();
        setState('unsupported');
        return;
      }
      // The share sheet takes a `file://` address on Android, which is what the prepared
      // copy is; the type comes from the file itself so a PNG is not sent as a JPEG.
      const file = await prepareFrameFile(frame);
      const mime = mimeOfFile(file.name);
      await Sharing.shareAsync(file.uri, {
        mimeType: mime,
        dialogTitle: `${frame.title} · ${archive.name}`,
        UTI: mime === 'image/png' ? 'public.png' : 'public.jpeg',
      });
      setState('idle');
    } catch {
      // A dismissed sheet is not a failure, but the two are indistinguishable here and
      // the warning is only a haptic — nothing is lost either way.
      Presets.System.notificationWarning();
      setState('failed');
    }
  };

  // Swiping to another photograph must not carry the previous one's state across.
  const [previous, setPrevious] = useState(frame.id);
  if (previous !== frame.id) {
    setPrevious(frame.id);
    setState('idle');
  }

  return { state, share };
}
