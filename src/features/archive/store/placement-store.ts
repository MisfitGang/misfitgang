import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

type PlacementState = {
  /** Where a frame has been put by hand. Anything absent stays on its own default shelf. */
  shelves: Record<string, string>;
  place: (frameID: string, shelfID: string) => void;
  forget: (frameID: string) => void;
};

/**
 * Moving a photograph or a preset from one shelf to another.
 *
 * Only the moves are stored, not a full map of every frame: a new upload appears on
 * Portrait by itself and a new product shot on Product, without anything having to be
 * written for it. The default a frame falls back to is decided by its id
 * (see `defaultShelfOf`), so an entry here means "this one was moved".
 */
export const usePlacementStore = create<PlacementState>()(
  persist(
    (set) => ({
      shelves: {},
      place: (frameID, shelfID) =>
        set((state) => ({ shelves: { ...state.shelves, [frameID]: shelfID } })),
      forget: (frameID) =>
        set((state) => {
          const { [frameID]: _moved, ...rest } = state.shelves;
          return { shelves: rest };
        }),
    }),
    {
      name: 'gallery-placement',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
