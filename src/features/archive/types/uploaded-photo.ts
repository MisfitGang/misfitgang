/** One photograph the person added from their own phone. */
export type UploadedPhoto = {
  id: string;
  /** The file name the photo came in with, without its extension. */
  title: string;
  /** The persisted copy inside the app's documents folder. */
  uri: string;
  width: number;
  height: number;
  addedAt: number;
};

export type UploadsState = {
  photos: UploadedPhoto[];
  addPhotos: (photos: UploadedPhoto[]) => void;
  removePhoto: (id: string) => void;
};
