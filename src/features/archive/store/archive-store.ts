import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { archive } from '@/features/archive/data/frames';
import type { ArchiveState } from '@/features/archive/types/archive-identity';
import { zustandStorage } from '@/lib/storage';

/**
 * The archive's editable identity. `data/frames.ts` holds the archive as it was published;
 * this store holds what the person changed it to, and the screens read from here so a
 * rename survives a relaunch without touching code.
 *
 * An empty field falls back to the published wording rather than showing a blank
 * masthead — the archive must always have a name to carry.
 */
export const useArchiveStore = create<ArchiveState>()(
  persist(
    (set) => ({
      name: archive.name,
      label: archive.archiveLabel,
      setName: (name) => set({ name: name.trim() || archive.name }),
      setLabel: (label) => set({ label: label.trim() || archive.archiveLabel }),
    }),
    {
      name: 'archive-identity',
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
