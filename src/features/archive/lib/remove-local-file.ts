import { File } from 'expo-file-system';

/**
 * Deletes the app's own copy of a file it copied in when something was added.
 *
 * Adding a product shot or a preset copies the file into the app's documents folder (the
 * picker's own path is temporary). Removing the row without this leaves that copy behind
 * for good — invisible in the app, and still taking space on the phone after years of
 * adding and removing.
 */
export function removeLocalFile(uri: string | undefined): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A file already gone, or one the system will not let go of, is not a reason to keep
    // the row on screen: the person asked for it to be removed.
  }
}
