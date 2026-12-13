import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  deleteThumbnail,
  existingThumbnail,
  makeThumbnail,
} from '@/features/archive/lib/photo-thumbs';
import type { SharedPhoto } from '@/features/archive/types/shared-photo';
import { zustandStorage } from '@/lib/storage';

type PhotoThumbsState = {
  /** Photo id → the address of its small local copy. */
  uris: Record<string, string>;
  /** True while at least one small copy is still being written. */
  working: boolean;
  /**
   * Writes a small copy for every photo that has none yet, one at a time so a long roll
   * does not download six photographs at once over the same connection. Photos already
   * covered are skipped, so calling this on every refresh costs nothing.
   */
  ensure: (photos: SharedPhoto[]) => Promise<void>;
  forget: (photoID: string) => void;
  forgetAll: () => void;
};

/**
 * The shelf's pictures at thumbnail size. Kept apart from the archive store on purpose:
 * the photographs come from the server, these copies are this phone's own cache, and a
 * cleared or missing copy simply means one gets made again.
 */
export const usePhotoThumbsStore = create<PhotoThumbsState>()(
  persist(
    (set, get) => ({
      uris: {},
      working: false,

      ensure: async (photos) => {
        if (get().working) return;
        set({ working: true });
        try {
          for (const photo of photos) {
            const known = get().uris[photo.id];
            if (known && existingThumbnail(photo.id)) continue;
            try {
              const uri = await makeThumbnail(photo.id, photo.url);
              set((state) => ({ uris: { ...state.uris, [photo.id]: uri } }));
            } catch {
              // One photograph that fails to copy must not stop the rest of the roll; it
              // simply keeps showing from the server as it did before.
            }
          }
        } finally {
          set({ working: false });
        }
      },

      forget: (photoID) => {
        deleteThumbnail(photoID);
        set((state) => {
          const rest = { ...state.uris };
          delete rest[photoID];
          return { uris: rest };
        });
      },

      forgetAll: () => {
        for (const id of Object.keys(get().uris)) deleteThumbnail(id);
        set({ uris: {} });
      },
    }),
    {
      name: 'archive-photo-thumbs',
      storage: createJSONStorage(() => zustandStorage),
      // Only the addresses are worth keeping; `working` is per-session.
      partialize: (state) => ({ uris: state.uris }),
    }
  )
);
