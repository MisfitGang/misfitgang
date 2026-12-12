import { useMemo } from 'react';

import {
  frames as bundledFrames,
  productFrames,
  type Frame,
} from '@/features/archive/data/frames';
import { usePhotoThumbsStore } from '@/features/archive/store/photo-thumbs-store';
import { usePlacementStore } from '@/features/archive/store/placement-store';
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
 * bottom, the way film fills up.
 */
export function useArchiveFrames(): Frame[] {
  const photos = useSharedArchiveStore((s) => s.photos);
  const thumbs = usePhotoThumbsStore((s) => s.thumbs);

  return useMemo(
    () => [
      ...bundledFrames,
      ...photos.map((photo): Frame => {
        // The shelf paints a thumbnail this phone made; the viewer opens the real picture.
        // Until a thumbnail exists the photograph is shown from its own URL, so a new
        // photo is never a blank card.
        const thumb = thumbs[photo.id];
        return {
          // `upload-` keeps a shared id from ever colliding with a bundled one.
          id: `upload-${photo.id}`,
          number: String(photo.number).padStart(2, '0'),
          title: photo.title,
          source: { uri: thumb ?? photo.url },
          full: { uri: photo.url },
          aspect: photo.height > 0 ? photo.width / photo.height : 1,
          caption: `Añadida el ${new Date(photo.createdAt).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'long',
          })}.`,
        };
      }),
    ],
    [photos, thumbs]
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

const addedProductFrame = (photo: ProductPhoto, index: number): Frame => ({
  id: `product-${photo.id}`,
  number: String(productFrames.length + index + 1).padStart(2, '0'),
  title: photo.name,
  source: { uri: photo.uri },
  aspect: photo.height > 0 ? photo.width / photo.height : 1,
  caption: 'Producto.',
  shelf: photo.shelf ?? 'product',
});

const isImagePreset = (file: PresetFile): boolean => file.mime.startsWith('image/');

/**
 * The shelf a frame lives on unless it has been moved: a preset on Presets, a product
 * shot on Product, everything else on Portrait. Keeping this a property of the id means a
 * new upload or a new product shot lands in the right place without anything being stored.
 * A frame that carries its own shelf — a photo added inside a category the owner made —
 * says so and is believed.
 */
export const defaultShelfOf = (frame: Frame): string => {
  if (frame.shelf) return frame.shelf;
  if (frame.id.startsWith('preset-')) return 'presets';
  if (frame.id.startsWith('product-')) return 'product';
  return 'portrait';
};

/** Every frame the app can show, in one list, before shelves are applied. */
export function useAllFrames(): Frame[] {
  const portrait = useArchiveFrames();
  const presets = usePresetsStore((s) => s.files);
  const productPhotos = useProductStore((s) => s.photos);

  return useMemo(
    () => [
      ...portrait,
      ...productFrames,
      ...productPhotos.map(addedProductFrame),
      ...presets.filter(isImagePreset).map((file, index) => presetAsFrame(file, index)),
    ],
    [portrait, productPhotos, presets]
  );
}

/** The shelf a frame is on now: the move, if it was moved, otherwise its default. */
export function useShelfOf(): (frame: Frame) => string {
  const moved = usePlacementStore((s) => s.shelves);
  return (frame) => moved[frame.id] ?? defaultShelfOf(frame);
}

/** The frames of one shelf — what Galería lists and what the viewer swipes through. */
export function useCategoryFrames(category: GalleryCategory): Frame[] {
  const all = useAllFrames();
  const moved = usePlacementStore((s) => s.shelves);

  return useMemo(
    () =>
      all
        .filter((frame) => (moved[frame.id] ?? defaultShelfOf(frame)) === category)
        .map((frame, index) => ({
          // Renumbered per shelf: a shelf is its own contact sheet, so its first print is
          // 01 whatever number it carries elsewhere in the archive.
          ...frame,
          number: String(index + 1).padStart(2, '0'),
        })),
    [all, moved, category]
  );
}

/** True when this frame came from the shared archive rather than the published one. */
export const isUploadedFrame = (frame: Frame): boolean => frame.id.startsWith('upload-');

/** True when this frame is a file the owner added to the Presets shelf. */
export const isPresetFrame = (frame: Frame): boolean => frame.id.startsWith('preset-');

// The two product photographs that ship with the app carry the same `product-` prefix as
// the ones added from this phone, so the prefix alone cannot tell them apart — and their
// viewer offered "Quitar de producto", which removed nothing and left the frame on screen.
const bundledProductIDs = new Set(productFrames.map((frame) => frame.id));

/** True when this frame is a product picture added from this phone, not one of the two
 *  that ship with the app. */
export const isAddedProductFrame = (frame: Frame): boolean =>
  frame.id.startsWith('product-') && !bundledProductIDs.has(frame.id);

/** The shared photo behind a frame id, so a screen can act on it and not just paint it. */
export const sharedPhotoIdOf = (frame: Frame): string => frame.id.replace(/^upload-/, '');

/** The preset file behind a frame id. */
export const presetIdOf = (frame: Frame): string => frame.id.replace(/^preset-/, '');

/** The product photo behind a frame id. */
export const productIdOf = (frame: Frame): string => frame.id.replace(/^product-/, '');
