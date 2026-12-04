import { useMemo } from 'react';

import { frames as bundledFrames, type Frame } from '@/features/archive/data/frames';
import { useUploadsStore } from '@/features/archive/store/uploads-store';

/**
 * The archive as it is right now: the published photographs, then the ones the person
 * added from their own phone. Uploads keep their own numbering from 10 onward and stay
 * in the order they arrived, so a photo's number never changes when a new one lands —
 * only the list gets longer at the bottom, the way a roll of film fills up.
 *
 * Every screen that shows or counts photographs reads this, not `frames.ts`, so one
 * upload appears everywhere at once: the strip on Archivo, the Galería list and the
 * viewer's swipe path.
 */
export function useArchiveFrames(): Frame[] {
  const photos = useUploadsStore((s) => s.photos);

  return useMemo(
    () => [
      ...bundledFrames,
      ...photos.map((photo, index): Frame => ({
        // `upload-` keeps an uploaded id from ever colliding with a bundled one.
        id: `upload-${photo.id}`,
        number: String(bundledFrames.length + index + 1).padStart(2, '0'),
        title: photo.title,
        source: { uri: photo.uri },
        aspect: photo.height > 0 ? photo.width / photo.height : 1,
        caption: `Añadida el ${new Date(photo.addedAt).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long',
        })}.`,
      })),
    ],
    [photos],
  );
}

/** True when this frame came from the person's phone rather than the published archive. */
export const isUploadedFrame = (frame: Frame): boolean => frame.id.startsWith('upload-');

/** The upload behind a frame id, so a screen can act on the stored photo and not just paint it. */
export const uploadIdOf = (frame: Frame): string => frame.id.replace(/^upload-/, '');
