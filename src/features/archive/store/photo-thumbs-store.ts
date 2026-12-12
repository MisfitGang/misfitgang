import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { makeThumbnail } from '@/features/archive/lib/photo-thumbs';
import type { SharedPhoto } from '@/features/archive/types/shared-photo';
import { zustandStorage } from '@/lib/storage';

type PhotoThumbsState = {
  /** Photo id → the thumbnail this phone made for it. */
  thumbs: Record<string, string>;
  /**
   * Makes the thumbnails this phone is still missing, one photograph at a time, recording
   * each as it lands. Called after the archive's list is refreshed; a second call while
   * the first is still going does nothing.
   */
  ensure: (photos: SharedPhoto[]) => Promise<void>;
  forget: (photoID: string) => void;
};

// Module scope, not state: it is a guard for work in progress, not something a screen paints.
let running = false;

/**
 * Which photographs already have a thumbnail on this phone.
 *
 * The files themselves live in the app's documents folder (see `lib/photo-thumbs`); this
 * only remembers where each one is, so Galería paints the small copy from the first frame
 * after a relaunch instead of starting the shelf on full-size pictures again.
 */
export const usePhotoThumbsStore = create<PhotoThumbsState>()(
  persist(
    (set, get) => ({
      thumbs: {},

      ensure: async (photos) => {
        if (running) return;
        running = true;
        try {
          // One at a time: the point is to stop the shelf from downloading six-megabyte
          // pictures all at once, so the work itself must not do that either.
          for (const photo of photos) {
            if (get().thumbs[photo.id]) continue;
            try {
              const uri = await makeThumbnail(photo.id, photo.url);
              set((state) => ({ thumbs: { ...state.thumbs, [photo.id]: uri } }));
            } catch {
              // A photo whose thumbnail cannot be made is still shown from its own URL.
            }
          }
        } finally {
          running = false;
        }
      },

      forget: (photoID) =>
        set((state) => {
          const { [photoID]: _removed, ...rest } = state.thumbs;
          return { thumbs: rest };
        }),
    }),
    {
      name: 'archive-thumbs',
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({ thumbs: state.thumbs }),
    }
  )
);
