import { router } from 'expo-router';
import { Presets } from 'react-native-pulsar';

import { setLift } from '@/features/archive/lib/lift';

/**
 * Pick a frame up off the sheet. The caller has already measured the photographed
 * rectangle; we record it and push the viewer, which starts the picture exactly there
 * and springs it out to full size. A light impact marks the lift, the same weight as
 * picking a print up off a table.
 */
export const openFrame = (index: number, rect?: { x: number; y: number; width: number; height: number }) => {
  if (rect) setLift(index, rect);
  Presets.System.impactLight();
  router.push({ pathname: '/frame/[index]', params: { index: String(index) } });
};
