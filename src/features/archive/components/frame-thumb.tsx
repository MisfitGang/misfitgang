import { useRef } from 'react';
import { View } from 'react-native';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import type { Frame } from '@/features/archive/data/frames';
import { useFrameLift } from '@/features/archive/hooks/use-frame-lift';
import type { GalleryCategory } from '@/features/archive/types/gallery-category';

type FrameThumbProps = {
  frame: Frame;
  index: number;
  width: number;
  height: number;
  /** The shelf this thumb belongs to; the viewer opens over it. */
  category: GalleryCategory;
};

/**
 * One small print. The photo's own rectangle is what gets measured and handed to the
 * viewer, so the lifted picture starts exactly where this one is drawn.
 */
export function FrameThumb({ frame, index, width, height, category }: FrameThumbProps) {
  const photo = useRef<View>(null);
  const onPress = useFrameLift(photo, index, category);

  return (
    <Pressable accessibilityLabel={`Abrir ${frame.title}`} onPress={onPress}>
      <View
        ref={photo}
        collapsable={false}
        className="overflow-hidden rounded-lg border border-border bg-surface">
        <Image source={frame.source} contentFit="cover" style={{ width, height }} />
      </View>
    </Pressable>
  );
}
