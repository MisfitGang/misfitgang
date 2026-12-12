import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { useProductStore, type ProductPhoto } from '@/features/archive/store/product-store';

export type ProductAddState = 'idle' | 'adding' | 'denied' | 'failed';

const extensionOf = (asset: ImagePicker.ImagePickerAsset): string => {
  const fromName = asset.fileName?.match(/\.[^.]+$/)?.[0];
  if (fromName) return fromName;
  const fromUri = asset.uri.match(/\.[^.]+$/)?.[0];
  return fromUri ?? '.jpg';
};

/**
 * Adding a picture to a shelf from the phone's own library.
 *
 * Each picture is copied into the app's documents folder and recorded locally: Product —
 * and any shelf the owner makes — is work still being chosen, so what is added here stays
 * on this phone rather than going to the shared portrait archive.
 */
export function useAddProductPhotos(shelf: string = 'product') {
  const add = useProductStore((s) => s.add);
  const [state, setState] = useState<ProductAddState>('idle');
  const busy = useRef(false);

  const pick = async () => {
    if (busy.current) return;
    busy.current = true;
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

      const folder = new Directory(Paths.document, 'product');
      if (!folder.exists) folder.create({ intermediates: true });

      const saved: ProductPhoto[] = [];
      for (const asset of result.assets) {
        const source = new File(asset.uri);
        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const target = new File(folder, `${stamp}${extensionOf(asset)}`);
        await source.copy(target);

        const bare = asset.fileName?.replace(/\.[^.]+$/, '').trim();
        saved.push({
          id: stamp,
          uri: target.uri,
          name: bare && bare.length > 0 ? bare : 'Sin título',
          width: asset.width,
          height: asset.height,
          shelf,
        });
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

  return { state, pick };
}
