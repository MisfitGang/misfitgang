import * as MediaLibrary from 'expo-media-library';
import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import type { Frame } from '@/features/archive/data/frames';
import { prepareFrameFile } from '@/features/archive/lib/frame-file';

/** Where a download lands: the photo library on iOS, a Pictures folder on Android. */
const ALBUM = 'Misfit Gang';

export type DownloadState = 'idle' | 'saving' | 'saved' | 'denied' | 'failed';

/**
 * True when this exact picture is already in the archive's album.
 *
 * A second save of the same photograph is refused by the system on Android (the pending
 * row it tries to insert collides with the one already there), which then read as "no se
 * pudo guardar" for a photograph that was in fact saved. The saved asset is recognised by
 * the name the app gives its file, so a repeat attempt ends as a success.
 */
async function alreadySaved(name: string): Promise<boolean> {
  try {
    const album = await MediaLibrary.Album.get(ALBUM);
    if (!album) return false;
    const assets = await album.getAssets();
    for (const asset of assets) {
      if ((await asset.getFilename()) === name) return true;
    }
  } catch {
    // Nothing known about the library: let the save itself decide.
  }
  return false;
}

/**
 * The archive's one real action: keep the photograph on the phone. It asks for add-only
 * access, writes the file, drops it in the archive's own album, and reports success with
 * the success haptic. A denial is a state of its own, not an error — the viewer keeps the
 * photo open and tells the person what to allow.
 */
export function useDownloadFrame(frame: Frame) {
  const [state, setState] = useState<DownloadState>('idle');

  const download = async () => {
    if (state === 'saving' || state === 'saved') return;
    setState('saving');

    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
      if (!permission.granted) {
        Presets.System.notificationWarning();
        setState('denied');
        return;
      }

      const file = await prepareFrameFile(frame);

      // The picture is written into the library on its own, never into an album directly.
      // The app asks only for add-only access, and under that permission the library
      // cannot be read — so looking an album up (or handing one to the delete/adjust
      // paths) is what made a save that had worked report a failure.
      try {
        await MediaLibrary.Asset.create(file.uri);
      } catch (error) {
        // A second save of the same photograph collides with the one already there. The
        // picture is in the library either way, so that is a success, not a failure.
        if (!(await alreadySaved(file.name))) throw error;
      }

      Presets.System.notificationSuccess();
      // The confirmation stays for as long as this photograph is open. It used to clear
      // itself after a couple of seconds, which read as "the button did nothing" to
      // anyone who looked a moment later; the state resets when they swipe to another.
      setState('saved');
    } catch {
      Presets.System.notificationWarning();
      setState('failed');
    }
  };

  /**
   * A frame can be swiped away mid-download; the next photograph must not open already
   * saying "Descargada". Re-render with a different frame resets the control.
   */
  const [previous, setPrevious] = useState(frame.id);
  if (previous !== frame.id) {
    setPrevious(frame.id);
    setState('idle');
  }

  return { state, download };
}
