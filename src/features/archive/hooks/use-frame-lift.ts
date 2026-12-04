import type { RefObject } from 'react';
import type { View } from 'react-native';

import { openFrame } from '@/features/archive/lib/open-frame';

/**
 * Hands back the press handler for any thumbnail: it measures the photograph's own
 * rectangle on screen, records it as the lift origin and opens the viewer, which
 * springs out of exactly that rectangle. Measuring is async, so navigation happens
 * inside the callback — the thumb never waits, the measurement is one frame.
 */
export const useFrameLift = (ref: RefObject<View | null>, index: number): (() => void) => {
  return () => {
    const node = ref.current;
    if (!node) {
      openFrame(index);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) openFrame(index, { x, y, width, height });
      else openFrame(index);
    });
  };
};
