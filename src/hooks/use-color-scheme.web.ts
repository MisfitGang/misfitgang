import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/** Nothing to subscribe to: the value only ever goes false → true, once, on the client. */
const subscribe = () => () => {};

/**
 * To support static rendering, this value needs to be re-calculated on the client side for
 * web. `useSyncExternalStore` gives the server/hydration answer (false → light) and the
 * client answer (true → the real scheme) without setting state inside an effect, which
 * would render every consumer twice on mount.
 */
export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const colorScheme = useRNColorScheme();

  if (hasHydrated) {
    return colorScheme;
  }

  return 'light';
}
