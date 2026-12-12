import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * A small copy of a photograph on the shared archive, made once on this phone and kept.
 *
 * The archive stores what the camera produced: a 2333×3500 JPEG can be six megabytes, and
 * a shelf of those is what made Galería crawl. A thumbnail is decoded from the same bytes
 * but is a fraction of the size, so the shelf paints quickly and the full picture is only
 * fetched for the viewer, where it is looked at one at a time.
 */

/** Wide enough for a full-width card on the largest phone, at 2× density. */
const THUMB_WIDTH = 1000;

const folder = (): Directory => {
  const directory = new Directory(Paths.document, 'thumbnails');
  if (!directory.exists) directory.create({ intermediates: true });
  return directory;
};

/** The file a photo's thumbnail lives in, whether or not it has been made yet. */
export const thumbFileOf = (photoID: string): File =>
  new File(Paths.document, 'thumbnails', `${photoID}.jpg`);

/** The thumbnail this phone already holds, or null when it still has to be made. */
export const localThumbOf = (photoID: string): string | null => {
  const file = thumbFileOf(photoID);
  return file.exists && file.size > 0 ? file.uri : null;
};

export async function makeThumbnail(photoID: string, url: string): Promise<string> {
  const existing = localThumbOf(photoID);
  if (existing) return existing;

  folder();
  // Downloaded under its own temporary name so a failed attempt can never be mistaken for
  // a finished thumbnail.
  const source = new File(Paths.cache, `thumb-source-${photoID}.jpg`);
  const target = thumbFileOf(photoID);
  try {
    await File.downloadFileAsync(url, source, { idempotent: true });
    const image = await ImageManipulator.manipulate(source.uri)
      .resize({ width: THUMB_WIDTH })
      .renderAsync();
    const saved = await image.saveAsync({ compress: 0.72, format: SaveFormat.JPEG });
    await new File(saved.uri).copy(target, { overwrite: true });
  } finally {
    if (source.exists) source.delete();
  }

  return target.uri;
}
