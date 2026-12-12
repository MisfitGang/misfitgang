import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_SHELVES, type GalleryShelf } from '@/features/archive/types/gallery-category';
import { zustandStorage } from '@/lib/storage';

type ShelvesState = {
  shelves: GalleryShelf[];
  /** The shelf Galería is showing. */
  category: string;
  setCategory: (id: string) => void;
  /** Creates a shelf and opens it; returns the id so a caller can select it. */
  addShelf: (label: string) => string;
  renameShelf: (id: string, label: string) => void;
  removeShelf: (id: string) => void;
  moveShelf: (id: string, direction: -1 | 1) => void;
};

/**
 * The shelves of Galería. Portrait, Product and Presets are the archive's own structure
 * and cannot be renamed or deleted; the owner can add as many of their own as they need
 * ("Bodas", "Conciertos"), rename them, and put them in the order they work in.
 *
 * The order is remembered along with the open shelf, because someone who works on Product
 * shots opens that shelf every day and should not be put back on Portrait each time.
 */
export const useShelvesStore = create<ShelvesState>()(
  persist(
    (set) => ({
      shelves: DEFAULT_SHELVES,
      category: DEFAULT_SHELVES[0].id,
      setCategory: (id) => set({ category: id }),

      addShelf: (label) => {
        const id = `shelf-${Date.now().toString(36)}`;
        set((state) => ({
          shelves: [...state.shelves, { id, label: label.trim(), builtIn: false }],
        }));
        return id;
      },

      renameShelf: (id, label) =>
        set((state) => ({
          shelves: state.shelves.map((shelf) =>
            shelf.id === id && !shelf.builtIn ? { ...shelf, label: label.trim() } : shelf
          ),
        })),

      removeShelf: (id) =>
        set((state) => {
          const shelves = state.shelves.filter((shelf) => !(shelf.id === id && !shelf.builtIn));
          return {
            shelves,
            // Deleting the shelf that was open has to land somewhere: the first one.
            category: shelves.some((shelf) => shelf.id === state.category)
              ? state.category
              : shelves[0].id,
          };
        }),

      moveShelf: (id, direction) =>
        set((state) => {
          const from = state.shelves.findIndex((shelf) => shelf.id === id);
          const to = from + direction;
          if (from < 0 || to < 0 || to >= state.shelves.length) return state;
          const shelves = [...state.shelves];
          const [moved] = shelves.splice(from, 1);
          shelves.splice(to, 0, moved);
          return { shelves };
        }),
    }),
    {
      name: 'gallery-shelves',
      storage: createJSONStorage(() => zustandStorage),
      // A shelf list saved before a version that renamed the built-in ones still has to
      // offer all three, so the built-ins are read from the app and only their order and
      // the owner's own shelves come from storage.
      merge: (persisted, current) => {
        const saved = persisted as Partial<ShelvesState> | undefined;
        const mine = (saved?.shelves ?? []).filter((shelf) => !shelf.builtIn);
        const known = new Set(saved?.shelves?.map((shelf) => shelf.id));
        const builtIns = DEFAULT_SHELVES.filter((shelf) => known.has(shelf.id));
        const shelves = [...(builtIns.length > 0 ? builtIns : DEFAULT_SHELVES), ...mine];
        const category = shelves.some((shelf) => shelf.id === saved?.category)
          ? (saved?.category as string)
          : shelves[0].id;
        return { ...current, ...saved, shelves, category };
      },
    }
  )
);
