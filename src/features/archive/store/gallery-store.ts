import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { GalleryCategory } from '@/features/archive/types/gallery-category';
import { zustandStorage } from '@/lib/storage';

type GalleryState = {
  category: GalleryCategory;
  setCategory: (category: GalleryCategory) => void;
};

/**
 * Which shelf Galería is showing. It is remembered across visits and relaunches, because
 * someone who works on Product shots opens that shelf every day and should not be put
 * back on Portrait every time they leave the tab.
 */
export const useGalleryStore = create<GalleryState>()(
  persist(
    (set) => ({
      category: 'portrait',
      setCategory: (category) => set({ category }),
    }),
    {
      name: 'gallery-category',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
