import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';

import type { Frame } from '@/features/archive/data/frames';

/**
 * Copy the bundled photograph out of the app under its own name, so anything that takes a
 * file — the photo library, the share sheet — gets "misfit-gang-09-retrato.jpg" rather
 * than a cache hash. The bundle is read-only, hence the copy into the cache directory
 * first.
 */
export async function copyFrameToCache(frame: Frame): Promise<File> {
  const module = frame.source;

  // A published photograph is bundled (a module id) and has to be pulled down onto the
  // disk first; one the person added is already a file in the app's documents folder.
  let source: File;
  if (typeof module === 'number') {
    const bundled = await Asset.fromModule(module).downloadAsync();
    if (!bundled.localUri) throw new Error('No se pudo leer la foto.');
    source = new File(bundled.localUri);
  } else {
    const uri = Array.isArray(module) ? module[0]?.uri : module.uri;
    if (!uri) throw new Error('No se pudo leer la foto.');
    source = new File(uri);
  }

  const target = new File(Paths.cache, `misfit-gang-${frame.number}-${frame.id}.jpg`);
  await source.copy(target, { overwrite: true });
  return target;
}
