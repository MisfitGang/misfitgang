import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { removeLocalFile } from '@/features/archive/lib/remove-local-file';
import { zustandStorage } from '@/lib/storage';

/** A picture added from this phone to one of the local shelves (Product, or one of the
 *  owner's own). */
export type ProductPhoto = {
  id: string;
  uri: string;
  name: string;
  width: number;
  height: number;
  /** The shelf it was added to; Product when absent, from photos stored before shelves
   *  could be created. */
  shelf?: string;
};

type ProductState = {
  photos: ProductPhoto[];
  add: (photos: ProductPhoto[]) => void;
  remove: (id: string) => void;
};

/**
 * The Product shelf's own additions. The two published product shots ship with the app;
 * anything added from here is copied into the app's documents folder and kept on this
 * phone, because the shared archive is the portrait shelf — a product still going through
 * a shoot should not be broadcast until it is picked for the archive.
 */
export const useProductStore = create<ProductState>()(
  persist(
    (set) => ({
      photos: [],
      add: (photos) => set((state) => ({ photos: [...state.photos, ...photos] })),
      remove: (id) =>
        set((state) => {
          // The copy this phone made is deleted with the row, so removing a picture
          // actually gives the space back instead of leaving the file behind.
          removeLocalFile(state.photos.find((photo) => photo.id === id)?.uri);
          return { photos: state.photos.filter((photo) => photo.id !== id) };
        }),
    }),
    {
      name: 'archive-product-photos',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
