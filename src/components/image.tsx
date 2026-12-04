import { Image as ExpoImage } from 'expo-image';
import { withUniwind } from 'uniwind';

/** expo-image's Image ignores `className`; withUniwind makes it take one. Module
 *  scope on purpose — calling withUniwind inside a render remounts it every time. */
export const Image = withUniwind(ExpoImage);
