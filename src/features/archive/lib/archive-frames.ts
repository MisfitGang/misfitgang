import { useMemo } from 'react';

import {
  frames as bundledFrames,
  productFrames,
  type Frame,
} from '@/features/archive/data/frames';
import { usePresetsStore } from '@/features/archive/store/presets-store';
import { useProductStore, type ProductPhoto } from '@/features/archive/store/product-store';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';
import type { GalleryCategory } from '@/features/archive/types/gallery-category';
import type { PresetFile } from '@/features/archive/types/preset-file';

/**
 * The archive as it is right now: the published photographs, then the ones added to the
 * shared archive from any phone or from the web editor.
 *
 * Uploaded frames keep the number the server gave them and stay in that order, so a
 * photo's number never changes when a new one lands — only the roll gets longer at the
 * bottom, the way film fills up. Every screen that shows or counts photographs reads
 * this, not `frames.ts`, so one upload appears everywhere at once: the strip on Archivo,
 * the Galería list and the viewer's swipe path.
 */
export function useArchiveFrames(): Frame[] {
  const photos = useSharedArchiveStore((s) => s.photos);

  return useMemo(
    () => [
      ...bundledFrames,
      ...photos.map(
        (photo): Frame => ({
          // `upload-` keeps a shared id from ever colliding with a bundled one.
          id: `upload-${photo.id}`,
          number: String(photo.number).padStart(2, '0'),
          title: photo.title,
          source: { uri: photo.url },
          aspect: photo.height > 0 ? photo.width / photo.height : 1,
          caption: `Añadida el ${new Date(photo.createdAt).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'long',
          })}.`,
        })
      ),
    ],
    [photos]
  );
}

/**
 * A preset file as a frame, so an image preset can be looked at exactly like a
 * photograph. Only images become frames; a .cube or .xmp stays a row in the list, since
 * there is nothing to show.
 */
const presetAsFrame = (file: PresetFile, index: number): Frame => ({
  id: `preset-${file.id}`,
  number: String(index + 1).padStart(2, '0'),
  title: file.name,
  source: { uri: file.uri },
  aspect: file.width && file.height ? file.width / file.height : 1,
  caption: file.mime,
});

const isImagePreset = (file: PresetFile): boolean => file.mime.startsWith('image/');

const addedProductFrame = (photo: ProductPhoto, index: number): Frame => ({
  id: `product-${photo.id}`,
  number: String(productFrames.length + index + 1).padStart(2, '0'),
  title: photo.name,
  source: { uri: photo.uri },
  aspect: photo.height > 0 ? photo.width / photo.height : 1,
  caption: 'Producto.',
});

/** The frames of one shelf — what Galería lists and what the viewer swipes through. */
export function useCategoryFrames(category: GalleryCategory): Frame[] {
  const portrait = useArchiveFrames();
  const presets = usePresetsStore((s) => s.files);
  const productPhotos = useProductStore((s) => s.photos);

  return useMemo(() => {
    if (category === 'product')
      return [...productFrames, ...productPhotos.map(addedProductFrame)];
    if (category === 'presets')
      return presets.filter(isImagePreset).map((file, index) => presetAsFrame(file, index));
    return portrait;
  }, [category, portrait, presets, productPhotos]);
}

/** True when this frame came from the shared archive rather than the published one. */
export const isUploadedFrame = (frame: Frame): boolean => frame.id.startsWith('upload-');

/** True when this frame is a file the owner added to the Presets shelf. */
export const isPresetFrame = (frame: Frame): boolean => frame.id.startsWith('preset-');

/** The shared photo behind a frame id, so a screen can act on it and not just paint it. */
export const sharedPhotoIdOf = (frame: Frame): string => frame.id.replace(/^upload-/, '');

/** The preset file behind a frame id. */
export const presetIdOf = (frame: Frame): string => frame.id.replace(/^preset-/, '');

/** True when this frame is a product picture added from this phone, not one of the two
 *  that ship with the app. */
export const isAddedProductFrame = (frame: Frame): boolean => frame.id.startsWith('product-');

/** The product photo behind a frame id. */
export const productIdOf = (frame: Frame): string => frame.id.replace(/^product-/, '');
