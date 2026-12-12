import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { takeLift } from '@/features/archive/lib/lift';
import { durations, springs } from '@/lib/motion';

/** The viewer's vertical rhythm: the photo box sits between the top chrome and the
 *  caption block. Exported so the lift can compute its destination before layout.
 *
 *  The bottom inset is the tallest the caption block gets — an uploaded photograph also
 *  carries its Mover and Quitar rows — so the picture always ends above the controls
 *  instead of running behind them on a small Android screen. */
export const VIEWER_BOX = { top: 96, bottomInset: 264 };

/** Contain-fit `aspect` (w/h) inside a box, centered. Returns the photo's own rect. */
export const containFit = (
  box: { x: number; y: number; width: number; height: number },
  aspect: number,
): { x: number; y: number; width: number; height: number } => {
  const widthLimited = box.width / box.height > aspect;
  const height = widthLimited ? box.width / aspect : box.height;
  const width = widthLimited ? box.width : box.height * aspect;
  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
};

/**
 * The lift. The photograph mounts at the rectangle it occupied on the sheet, then
 * springs out to its final position while the ink backdrop rises behind it and the
 * grain settles over the top. It fires once, on the viewer's first frame — this is the
 * app's signature moment, not a screen transition.
 *
 * Reduced motion: no travel, just the backdrop and the photo appearing.
 */
export const useLiftTransition = (aspect: number) => {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();

  const destination = containFit(
    { x: 0, y: VIEWER_BOX.top, width, height: height - VIEWER_BOX.top - VIEWER_BOX.bottomInset },
    aspect,
  );

  const [origin] = useState(() => takeLift().rect);
  const [lifted] = useState(() => origin !== null && !reduced);

  const progress = useSharedValue(lifted ? 0 : 1);
  const backdrop = useSharedValue(lifted ? 0 : 1);
  const chrome = useSharedValue(lifted ? 0 : 1);

  useEffect(() => {
    if (!lifted) {
      progress.set(1);
      backdrop.set(1);
      chrome.set(1);
      return;
    }
    progress.set(withSpring(1, springs.settle));
    backdrop.set(withTiming(1, { duration: durations.gentle, easing: Easing.out(Easing.cubic) }));
    // The chrome arrives after the picture has settled, so it lands alone.
    chrome.set(withTiming(1, { duration: durations.base, easing: Easing.out(Easing.cubic) }));
  }, [lifted, progress, backdrop, chrome]);

  return { origin, destination, progress, backdrop, chrome, lifted };
};
