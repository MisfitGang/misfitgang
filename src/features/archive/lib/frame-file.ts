import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { Frame } from '@/features/archive/data/frames';

const remote = /^https?:\/\//i;

/**
 * A frame's picture as a real file on this phone, which is what both the photo library and
 * the share sheet need.
 *
 * A frame's source is one of four things, and only some of them are already a file:
 *  - a photograph on the shared archive (an https URL — its bytes have to be downloaded),
 *  - a picture bundled with the app (`require()`), which on Android resolves to an
 *    `android_res` address that cannot be read as a path,
 *  - a picture added from this phone (a file in the app's documents folder),
 *  - the same, but handed over by the picker as a `content://` address.
 *
 * The file is written once and kept in the cache under the frame's own id, so sharing or
 * saving the same photograph again is instant instead of a second download.
 */

/** `file:///…/misfit-gang-<id>.<ext>` — one name per frame, stable across sessions. */
const targetFor = (frame: Frame, extension: string): File =>
  new File(Paths.cache, `misfit-gang-${frame.id}${extension}`);

const extensionOf = (uri: string): string => {
  const match = uri.split('?')[0].match(/\.(jpe?g|png|webp)$/i);
  return match ? `.${match[1].toLowerCase()}` : '.jpg';
};

export const mimeOfFile = (name: string): string => {
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
};

/**
 * The address behind a frame, before anything is done to it. A photograph on the shared
 * archive is shown on the shelf from a small copy of itself; sharing or saving it takes
 * the full picture, which is what `full` carries.
 */
const addressOf = (frame: Frame): string | number => {
  const source = frame.full ?? frame.source;
  if (typeof source === 'number') return source;
  const entry = Array.isArray(source) ? source[0] : source;
  return entry?.uri ?? '';
};

/**
 * Android's bundled resources (`file:///android_res/drawable/…`) are an address into the
 * APK, not a path a file tool can open; the image pipeline has to decode one before it can
 * be written out.
 */
const isAndroidResource = (uri: string): boolean => uri.includes('/android_res/');

async function writeFromAddress(address: string, target: File): Promise<void> {
  if (remote.test(address)) {
    await File.downloadFileAsync(address, target, { idempotent: true });
    return;
  }

  if (address.startsWith('file://') && !isAndroidResource(address)) {
    await new File(address).copy(target, { overwrite: true });
    return;
  }

  // `content://` (the picker) and the Android resource addresses: let the image pipeline
  // decode the picture and write a file of its own, then keep a copy under the frame's name.
  const image = await ImageManipulator.manipulate(address).renderAsync();
  const result = await image.saveAsync({ compress: 0.95, format: SaveFormat.JPEG });
  await new File(result.uri).copy(target, { overwrite: true });
}

export async function prepareFrameFile(frame: Frame): Promise<File> {
  const address = addressOf(frame);
  if (!address) throw new Error('No se pudo leer la foto.');

  let sourceAddress = typeof address === 'string' ? address : '';
  let extension = typeof address === 'string' ? extensionOf(address) : '.jpg';

  if (typeof address === 'number') {
    const bundled = Asset.fromModule(address);
    await bundled.downloadAsync();
    sourceAddress = bundled.localUri ?? bundled.uri;
    extension = '.jpg';
  }

  const target = targetFor(frame, extension);
  if (target.exists && target.size > 0) return target;

  try {
    await writeFromAddress(sourceAddress, target);
  } catch (error) {
    // A half-written file from a failed download must not be handed on as the photo.
    if (target.exists) target.delete();
    throw error;
  }

  if (!target.exists || target.size === 0) throw new Error('No se pudo leer la foto.');
  return target;
}
