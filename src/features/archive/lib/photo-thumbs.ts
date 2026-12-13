import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Small local copies of the shared archive's photographs.
 *
 * The shared archive stores the full picture — several megabytes each. A shelf draws those
 * pictures at a few hundred points wide, so fetching the original for every one of them
 * made the gallery wait on megabytes to paint a thumbnail. Each photo gets one small copy
 * written once, kept in the cache, and reused for as long as it is there.
 */

const FOLDER = 'archive-thumbs';
const WIDTH = 480;
const QUALITY = 0.72;

const folder = (): Directory => {
  const dir = new Directory(Paths.cache, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
};

/** Where a photo's small copy lives — derived from its id, so it never has to be stored. */
export const thumbnailFile = (photoID: string): File => new File(folder(), `${photoID}.jpg`);

/** The small copy if it is already on the phone, otherwise null. */
export const existingThumbnail = (photoID: string): string | null => {
  const file = thumbnailFile(photoID);
  return file.exists && file.size > 0 ? file.uri : null;
};

export const deleteThumbnail = (photoID: string): void => {
  const file = thumbnailFile(photoID);
  if (file.exists) file.delete();
};

/**
 * Downloads the photograph once and writes a small copy of it. The download lands in the
 * cache under a temporary name and is removed afterwards: only the resized copy is kept.
 */
export async function makeThumbnail(photoID: string, url: string): Promise<string> {
  const target = thumbnailFile(photoID);
  if (target.exists && target.size > 0) return target.uri;

  const download = new File(Paths.cache, `thumb-source-${photoID}.jpg`);
  try {
    await File.downloadFileAsync(url, download, { idempotent: true });

    const image = await ImageManipulator.manipulate(download.uri)
      .resize({ width: WIDTH })
      .renderAsync();
    const result = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });

    await new File(result.uri).copy(target, { overwrite: true });
    // The manipulator's own output is a second file nobody reads again.
    const produced = new File(result.uri);
    if (produced.exists) produced.delete();
    return target.uri;
  } finally {
    if (download.exists) download.delete();
  }
}
