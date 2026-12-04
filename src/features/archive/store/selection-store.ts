import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { frames } from '@/features/archive/data/frames';
import type { SelectionState } from '@/features/archive/types/selection-state';
import { zustandStorage } from '@/lib/storage';

export const useSelectionStore = create<SelectionState>()(
  persist(
    (set) => ({
      saved: [],
      celebrated: false,
      toggle: (id) =>
        set((s) => ({
          saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id],
        })),
      celebrate: () => set({ celebrated: true }),
    }),
    {
      name: 'archive-selection',
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

/** Frames kept, in archive order, with the kept ones' numbers. */
export const savedCount = () => useSelectionStore.getState().saved.length;

export const isComplete = (saved: string[]): boolean => saved.length >= frames.length;
