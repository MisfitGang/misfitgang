import { useLocalSearchParams } from 'expo-router';

import { FrameViewer } from '@/features/archive/components/frame-viewer';
import { useCategoryFrames } from '@/features/archive/lib/archive-frames';
import type { GalleryCategory } from '@/features/archive/types/gallery-category';

export default function FrameRoute() {
  const { index, category } = useLocalSearchParams<{ index: string; category?: string }>();
  // The viewer walks the shelf the print was tapped on, not the whole archive: a Product
  // shot swipes to the next Product shot. The shelf travels with the tap rather than being
  // read from the remembered choice, so the contact strip on Archivo always opens over
  // Portrait even while Galería is left on another shelf.
  const frames = useCategoryFrames((category ?? 'portrait') as GalleryCategory);
  const parsed = Number(index);

  if (!Number.isFinite(parsed) || !frames[parsed]) return null;

  return <FrameViewer frames={frames} index={parsed} />;
}
