import { File, UploadType } from 'expo-file-system';

import { ensureUploadsFolder, storedPhotoFile, useUploadsStore } from '@/features/archive/store/uploads-store';
import type { UploadedPhoto } from '@/features/archive/types/uploaded-photo';
import { apiJson, authHeaders, photoFileUrl } from '@/lib/api';
import { API_URL } from '@/lib/auth';

type RemotePhoto = {
  id: string;
  title: string;
  width: number;
  height: number;
  added_at: string;
};

const localFileName = (remoteId: string): string => `remote-${remoteId}.jpg`;

/**
 * The archive across the person's own phones.
 *
 * The account's copy is the truth: on every open, this uploads whatever exists only here,
 * then reads the account's list and downloads anything this phone has not seen. It is
 * one-way per photo in each direction and idempotent, so running it twice changes
 * nothing and an interrupted run simply finishes next time.
 */
export async function syncArchive(): Promise<void> {
  const store = useUploadsStore.getState();
  const headers = await authHeaders();
  if (!headers.Authorization) return;

  // 1. Photos that only exist on this phone go up first, so the list read afterwards
  //    already contains them.
  for (const photo of store.photos) {
    if (photo.remoteId) continue;
    try {
      const file = new File(photo.uri);
      if (!file.exists) continue;
      const result = await file.upload(`${API_URL}/photos`, {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: 'file',
        mimeType: 'image/jpeg',
        headers,
        parameters: {
          title: photo.title,
          width: String(photo.width),
          height: String(photo.height),
        },
      });
      if (result.status >= 200 && result.status < 300) {
        const parsed = JSON.parse(result.body) as { photo: RemotePhoto };
        useUploadsStore.getState().markSynced(photo.id, parsed.photo.id);
      }
    } catch {
      // One failed upload must not stop the rest; the next sync retries it.
    }
  }

  // 2. The account's list, in the order the photographs were added.
  const { photos: remote } = await apiJson<{ photos: RemotePhoto[] }>('/photos', { headers });
  ensureUploadsFolder();

  const synced: UploadedPhoto[] = [];
  for (const item of remote) {
    // A photograph this phone uploaded already has its file under its local name; keep
    // it instead of downloading the same bytes back.
    const alreadyHere = useUploadsStore
      .getState()
      .photos.find((photo) => photo.remoteId === item.id);

    const target = alreadyHere ? new File(alreadyHere.uri) : storedPhotoFile(localFileName(item.id));
    if (!target.exists) {
      try {
        await File.downloadFileAsync(photoFileUrl(item.id), target, {
          headers,
          idempotent: true,
        });
      } catch {
        // Not downloaded this time; it still belongs to the archive, and the card shows
        // empty until a later sync brings the bytes.
      }
    }

    synced.push({
      id: alreadyHere?.id ?? `remote-${item.id}`,
      remoteId: item.id,
      title: item.title,
      uri: target.uri,
      width: item.width,
      height: item.height,
      addedAt: new Date(item.added_at).getTime(),
    });
  }

  useUploadsStore.getState().replaceAll(synced);
}

/** Remove a photograph everywhere: the account first, then this phone. */
export async function deletePhotoEverywhere(photo: UploadedPhoto): Promise<void> {
  if (photo.remoteId) {
    await apiJson(`/photos/${photo.remoteId}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
  }
  useUploadsStore.getState().removePhoto(photo.id);
}

/**
 * The stored photo behind a frame's id, for the viewer's remove action. A just-added
 * photograph has not synced yet, so its frame id is the local one; a synced one carries
 * its server id. Both are looked up rather than assumed.
 */
export function photoForFrame(frameId: string): UploadedPhoto | undefined {
  const id = frameId.replace(/^upload-/, '');
  return useUploadsStore
    .getState()
    .photos.find((photo) => photo.id === id || photo.remoteId === id);
}
