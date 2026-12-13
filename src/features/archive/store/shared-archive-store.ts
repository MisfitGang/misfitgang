import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { checkArchiveKey, listSharedPhotos } from '@/features/archive/lib/archive-api';
import { usePhotoThumbsStore } from '@/features/archive/store/photo-thumbs-store';
import type { SharedPhoto } from '@/features/archive/types/shared-photo';
import { zustandStorage } from '@/lib/storage';

/** What the server says about the password this phone carries. */
export type KeyCheck = 'ok' | 'wrong' | 'offline' | 'missing';

type SharedArchiveState = {
  photos: SharedPhoto[];
  /** The archive password, kept on the phone so uploading doesn't ask every time. */
  key: string | null;
  /** True until the first fetch of the session has settled. */
  loading: boolean;
  /** The last fetch failed — the app says so rather than showing an empty shelf. */
  offline: boolean;
  setKey: (key: string | null) => void;
  /**
   * Asks the server whether the password this phone holds is still the archive's.
   * A kept password is never trusted on its own: the owner can change it on the server,
   * and a phone holding the old one must be sent back to the prompt rather than allowed
   * to put anything into the gallery.
   */
  verifyKey: () => Promise<KeyCheck>;
  refresh: () => Promise<void>;
  setPhotos: (photos: SharedPhoto[]) => void;
};

/**
 * The photographs everyone sees. They live on the archive's server, so a picture added
 * from one phone appears on every phone and on the web editor without anyone copying a
 * file around. The list is cached in MMKV so the archive opens with pictures on screen
 * and refreshes behind them, instead of starting empty on a slow connection.
 */
export const useSharedArchiveStore = create<SharedArchiveState>()(
  persist(
    (set, get) => ({
      photos: [],
      key: null,
      loading: true,
      offline: false,

      setKey: (key) => set({ key }),

      verifyKey: async () => {
        const held = get().key;
        if (!held) return 'missing';
        try {
          const ok = await checkArchiveKey(held);
          // A refused password is dropped here, so the next tap asks for it again instead
          // of failing silently on every upload for the rest of the app's life.
          if (!ok) set({ key: null });
          return ok ? 'ok' : 'wrong';
        } catch {
          return 'offline';
        }
      },

      setPhotos: (photos) => set({ photos, loading: false, offline: false }),

      refresh: async () => {
        // Only the first load shows a loading state; later refreshes happen behind
        // pictures that are already on screen.
        if (get().photos.length === 0) set({ loading: true });
        try {
          const photos = await listSharedPhotos();
          set({ photos, loading: false, offline: false });
          // Behind the list that is already on screen, the small local copies get made and
          // saved; nothing waits on them.
          void usePhotoThumbsStore.getState().ensure(photos);
        } catch {
          set({ loading: false, offline: true });
        }
      },
    }),
    {
      name: 'archive-shared',
      // v1: passwords were once saved without being checked, so a phone from that build
      // can hold one the server never accepted. A new version drops the old state and
      // asks again, instead of leaving the archive locked behind an unusable password.
      version: 1,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<SharedArchiveState>;
        // Photos are safe to keep; only the unchecked password is.
        if (version < 1) return { photos: state.photos ?? [], key: null } as SharedArchiveState;
        return state as SharedArchiveState;
      },
      storage: createJSONStorage(() => zustandStorage),
      // `loading` is per-session, not something to restore from the last run.
      partialize: (state) => ({ photos: state.photos, key: state.key }),
      // The shelf restored from the last run opens with pictures on screen; their small
      // local copies are written right away rather than waiting for a trip to Galería.
      onRehydrateStorage: () => (state) => {
        if (state && state.photos.length > 0) {
          void usePhotoThumbsStore.getState().ensure(state.photos);
        }
      },
    }
  )
);
