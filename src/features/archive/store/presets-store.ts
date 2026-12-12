import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PresetFile } from '@/features/archive/types/preset-file';
import { zustandStorage } from '@/lib/storage';

type PresetsState = {
  files: PresetFile[];
  add: (files: PresetFile[]) => void;
  remove: (id: string) => void;
};

/**
 * The Presets shelf: files the owner picks from the phone (a .cube LUT, a .xmp, or an
 * image used as a reference). They are copied into the app's own documents folder when
 * added, so a file that later leaves the downloads folder is still here after a
 * relaunch — the app owns its copy.
 */
export const usePresetsStore = create<PresetsState>()(
  persist(
    (set) => ({
      files: [],
      add: (files) => set((state) => ({ files: [...state.files, ...files] })),
      remove: (id) => set((state) => ({ files: state.files.filter((file) => file.id !== id) })),
    }),
    {
      name: 'archive-presets',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
