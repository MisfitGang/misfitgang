import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { UploadedPhoto, UploadsState } from '@/features/archive/types/uploaded-photo';
import { zustandStorage } from '@/lib/storage';

/**
 * The photographs the person added, kept as real files in the app's documents folder so
 * the archive still opens with no signal; the list itself is in MMKV so it survives a
 * relaunch. The account's copy on the server is the truth across phones, and
 * `sync-archive.ts` reconciles the two.
 */
const uploadsFolder = () => new Directory(Paths.document, 'uploads');

export const ensureUploadsFolder = (): Directory => {
  const folder = uploadsFolder();
  if (!folder.exists) folder.create({ idempotent: true, intermediates: true });
  return folder;
};

export const storedPhotoFile = (name: string): File => new File(ensureUploadsFolder(), name);

/**
 * Take the temporary file a picker handed over and keep a real copy of it. The copy is
 * what the list remembers and what gets uploaded, because a picked file is a cache entry
 * the system may purge.
 */
export async function storePickedPhoto(input: {
  uri: string;
  width: number;
  height: number;
  fileName: string | null;
}): Promise<UploadedPhoto> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const target = storedPhotoFile(`${id}.jpg`);

  await new File(input.uri).copy(target, { overwrite: true });

  const bare = input.fileName?.replace(/\.[^.]+$/, '').trim();

  return {
    id,
    remoteId: null,
    title: bare && bare.length > 0 ? bare : 'Sin título',
    uri: target.uri,
    width: input.width,
    height: input.height,
    addedAt: Date.now(),
  };
}

function deleteStoredFile(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Nothing left to delete.
  }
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
          // The file is the photo; a list entry without it is a broken card.
          if (photo) deleteStoredFile(photo.uri);
          return { photos: state.photos.filter((item) => item.id !== id) };
        }),
      replaceAll: (photos) =>
        set((state) => {
          // Files the server no longer has are dropped from the phone too, so a photo
          // removed on another device does not linger as a stray file here.
          const kept = new Set(photos.map((photo) => photo.uri));
          for (const photo of state.photos) {
            if (!kept.has(photo.uri)) deleteStoredFile(photo.uri);
          }
          return { photos };
        }),
      markSynced: (localId, remoteId) =>
        set((state) => ({
          photos: state.photos.map((photo) =>
            photo.id === localId ? { ...photo, remoteId } : photo,
          ),
        })),
    }),
    {
      name: 'archive-uploads',
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
