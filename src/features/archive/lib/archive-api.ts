import { File } from 'expo-file-system';

import type { SharedPhoto } from '@/features/archive/types/shared-photo';

/**
 * The archive's shared shelf, over the app's own API.
 *
 * Reading is open: anyone with the app sees every photograph. Writing carries the archive
 * password the owner chose — it goes in the `X-Archive-Key` header and is checked on the
 * server, never in the app, so the password cannot be read out of the bundle.
 */
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

const url = (path: string) => `${BASE_URL}${path}`;

export class ArchiveApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
  }
}

async function readError(response: Response): Promise<ArchiveApiError> {
  let code = 'unknown';
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) code = body.error;
  } catch {
    // A body that isn't JSON tells us nothing more than the status did.
  }
  return new ArchiveApiError(code, response.status);
}

export async function listSharedPhotos(): Promise<SharedPhoto[]> {
  if (!BASE_URL) return [];
  const response = await fetch(url('/archive/photos'));
  if (!response.ok) throw await readError(response);
  const body = (await response.json()) as { photos: SharedPhoto[] };
  return body.photos;
}

export type UploadInput = {
  uri: string;
  width: number;
  height: number;
  title: string;
  key: string;
};

export async function uploadSharedPhoto(input: UploadInput): Promise<SharedPhoto> {
  const form = new FormData();
  // In this runtime a file part is expo-file-system's `File`, not a { uri, name, type }.
  form.append('file', new File(input.uri) as unknown as Blob);
  form.append('width', String(Math.round(input.width)));
  form.append('height', String(Math.round(input.height)));
  form.append('title', input.title);

  const response = await fetch(url('/archive/photos'), {
    method: 'POST',
    headers: { 'X-Archive-Key': input.key },
    body: form,
  });
  if (!response.ok) throw await readError(response);
  const body = (await response.json()) as { photo: SharedPhoto };
  return body.photo;
}

export async function deleteSharedPhoto(id: string, key: string): Promise<void> {
  const response = await fetch(url(`/archive/photos/${id}`), {
    method: 'DELETE',
    headers: { 'X-Archive-Key': key },
  });
  if (!response.ok) throw await readError(response);
}

/**
 * Asks the server whether this really is the archive password, before the phone keeps
 * it. Without this a mistyped password would be stored and the next tap would go
 * straight to the library, where every upload then fails with no chance to correct it.
 */
export async function checkArchiveKey(key: string): Promise<boolean> {
  if (!BASE_URL) return false;
  const response = await fetch(url('/archive/key'), { headers: { 'X-Archive-Key': key } });
  return response.ok;
}

/** True when the server refused the password rather than failing for another reason. */
export const isWrongKey = (error: unknown): boolean =>
  error instanceof ArchiveApiError && error.status === 401;
