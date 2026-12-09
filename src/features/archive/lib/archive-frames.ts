import { useMemo } from 'react';

import { frames as bundledFrames, type Frame } from '@/features/archive/data/frames';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';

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

/** True when this frame came from the shared archive rather than the published one. */
export const isUploadedFrame = (frame: Frame): boolean => frame.id.startsWith('upload-');

/** The shared photo behind a frame id, so a screen can act on it and not just paint it. */
export const sharedPhotoIdOf = (frame: Frame): string => frame.id.replace(/^upload-/, '');
