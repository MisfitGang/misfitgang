/** One photograph the person added to their archive. */
export type UploadedPhoto = {
  /** Stable on-device id: the server's id once it has synced, a temporary one before. */
  id: string;
  /** The server's id for this photo, or null while it is still only on this phone. */
  remoteId: string | null;
  /** The file name the photo came in with, without its extension. */
  title: string;
  /** The copy kept in the app's documents folder, so it shows offline. */
  uri: string;
  width: number;
  height: number;
  addedAt: number;
};

export type UploadsState = {
  photos: UploadedPhoto[];
  addPhotos: (photos: UploadedPhoto[]) => void;
  /** Remove locally; the caller tells the server. */
  removePhoto: (id: string) => void;
  /** Replace the whole list after a sync. */
  replaceAll: (photos: UploadedPhoto[]) => void;
  /** Point a locally-added photo at the id the server gave it. */
  markSynced: (localId: string, remoteId: string) => void;
};
