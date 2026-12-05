import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { UploadedPhoto, UploadsState } from '@/features/archive/types/uploaded-photo';
import { zustandStorage } from '@/lib/storage';

/**
 * The photographs the person added themselves. They are copied out of the picker's
 * temporary location into the app's documents folder first, because a picked file is a
 * cache entry the system may purge; only the copy is worth remembering. The list itself
 * is in MMKV, so it survives a relaunch.
 */
const uploadsFolder = () => new Directory(Paths.document, 'uploads');

const ensureFolder = (): Directory => {
  const folder = uploadsFolder();
  if (!folder.exists) folder.create({ idempotent: true, intermediates: true });
  return folder;
};

/**
 * Take the temporary file a picker handed over and keep a real copy of it. Returns the
 * stored photo, ready for the list.
 */
export async function storePickedPhoto(input: {
  uri: string;
  width: number;
  height: number;
  fileName: string | null;
}): Promise<UploadedPhoto> {
  const folder = ensureFolder();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const target = new File(folder, `${id}.jpg`);

  const source = new File(input.uri);
  await source.copy(target, { overwrite: true });

  const bare = input.fileName?.replace(/\.[^.]+$/, '').trim();

  return {
    id,
    title: bare && bare.length > 0 ? bare : 'Sin título',
    uri: target.uri,
    width: input.width,
    height: input.height,
    addedAt: Date.now(),
  };
}

export const useUploadsStore = create<UploadsState>()(
  persist(
    (set) => ({
      photos: [],
      // Appended, never prepended: an upload's number is its place in the roll, so a
      // photograph keeps "11" after a twelfth arrives.
      addPhotos: (photos) => set((state) => ({ photos: [...state.photos, ...photos] })),
      removePhoto: (id) =>
        set((state) => {
          const photo = state.photos.find((item) => item.id === id);
          if (photo) {
            // The file is the photo; a list entry without it is a broken card. Deleting
            // a file that is already gone is fine.
            try {
              const file = new File(photo.uri);
              if (file.exists) file.delete();
            } catch {
              // Nothing left to delete.
            }
          }
          return { photos: state.photos.filter((item) => item.id !== id) };
        }),
    }),
    {
      name: 'archive-uploads',
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
