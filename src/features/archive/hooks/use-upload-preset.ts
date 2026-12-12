import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';
import { useRef, useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { usePresetsStore } from '@/features/archive/store/presets-store';
import type { PresetFile } from '@/features/archive/types/preset-file';

export type PresetUploadState = 'idle' | 'picking' | 'denied' | 'failed';

/** A file's own size, read off the image header rather than guessed. */
const measure = (uri: string): Promise<{ width: number; height: number } | null> =>
  new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null)
    );
  });

const folder = (): Directory => {
  const presets = new Directory(Paths.document, 'presets');
  if (!presets.exists) presets.create({ intermediates: true });
  return presets;
};

const record = async (
  uri: string,
  name: string,
  mime: string
): Promise<PresetFile> => {
  const target = new File(folder(), `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${name}`);
  await new File(uri).copy(target);
  const size = mime.startsWith('image/') ? await measure(target.uri) : null;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    uri: target.uri,
    name,
    mime,
    width: size?.width ?? null,
    height: size?.height ?? null,
  };
};

/**
 * Adding a file to the Presets shelf, two ways in.
 *
 * `upload` opens the system file picker — not the photo library, because a preset is
 * usually a .cube, .xmp or .dng, and those never appear in Photos. `pickPhotos` opens the
 * library for a reference image. Either way the chosen file is copied into the app's
 * documents folder before it is recorded: the picker hands back a temporary location the
 * system may clean up, so keeping that path would leave a row pointing at nothing after a
 * relaunch.
 */
export function useUploadPreset() {
  const add = usePresetsStore((s) => s.add);
  const [state, setState] = useState<PresetUploadState>('idle');
  // Guards a double tap that would otherwise open two pickers on top of each other.
  const busy = useRef(false);

  const upload = async () => {
    if (busy.current) return;
    busy.current = true;
    setState('picking');

    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled) {
        setState('idle');
        return;
      }

      const saved: PresetFile[] = [];
      for (const asset of result.assets) {
        saved.push(await record(asset.uri, asset.name, asset.mimeType ?? ''));
      }

      add(saved);
      Presets.System.notificationSuccess();
      setState('idle');
    } catch {
      Presets.System.notificationWarning();
      setState('failed');
    } finally {
      busy.current = false;
    }
  };

  const pickPhotos = async () => {
    if (busy.current) return;
    busy.current = true;
    setState('picking');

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

      const saved: PresetFile[] = [];
      for (const asset of result.assets) {
        const name = asset.fileName ?? `imagen-${Date.now()}.jpg`;
        const mime = asset.mimeType ?? 'image/jpeg';
        saved.push(await record(asset.uri, name, mime));
      }

      add(saved);
      Presets.System.notificationSuccess();
      setState('idle');
    } catch {
      Presets.System.notificationWarning();
      setState('failed');
    } finally {
      busy.current = false;
    }
  };

  return { state, upload, pickPhotos };
}
