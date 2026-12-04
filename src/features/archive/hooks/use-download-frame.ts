import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { useState } from 'react';
import { Presets } from 'react-native-pulsar';

import type { Frame } from '@/features/archive/data/frames';

/** Where a download lands: the photo library on iOS, a Pictures folder on Android. */
const ALBUM = 'Misfit Gang';

export type DownloadState = 'idle' | 'saving' | 'saved' | 'denied' | 'failed';

/**
 * Copy the bundled photograph out of the app under its own name, so the phone's gallery
 * shows "misfit-gang-09-retrato.jpg" rather than a cache hash. The bundle is read-only,
 * hence the copy into the cache directory before the media library takes it.
 */
async function copyToCache(frame: Frame): Promise<File> {
  const module = frame.source;

  // A published photograph is bundled (a module id) and has to be pulled down onto the
  // disk first; one the person added is already a file in the app's documents folder.
  let source: File;
  if (typeof module === 'number') {
    const bundled = await Asset.fromModule(module).downloadAsync();
    if (!bundled.localUri) throw new Error('No se pudo leer la foto.');
    source = new File(bundled.localUri);
  } else {
    const uri = Array.isArray(module) ? module[0]?.uri : module.uri;
    if (!uri) throw new Error('No se pudo leer la foto.');
    source = new File(uri);
  }

  const target = new File(Paths.cache, `misfit-gang-${frame.number}-${frame.id}.jpg`);
  await source.copy(target, { overwrite: true });
  return target;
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

      const file = await copyToCache(frame);
      const asset = await MediaLibrary.Asset.create(file.uri);

      // Filing the photograph under the archive's album is a nicety: the picture is
      // already in the library at this point, so a refused album must not fail the save
      // (and must not create the asset a second time).
      try {
        const album = await MediaLibrary.Album.get(ALBUM);
        if (album) await album.add(asset);
        else await MediaLibrary.Album.create(ALBUM, [asset], false);
      } catch {
        // Saved without its album.
      }

      Presets.System.notificationSuccess();
      setState('saved');
      setTimeout(() => setState('idle'), 2400);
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
