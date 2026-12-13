import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { FrameThumb } from '@/features/archive/components/frame-thumb';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';
import { enterStaggered, reflow } from '@/lib/motion';

/**
 * The contact sheet: the whole archive as numbered frames, small prints in a row the
 * thumb pushes through. Each one opens the viewer. Nine prints are wider than a phone,
 * so the row scrolls sideways rather than shrinking to slivers. The counter above it is
 * the archive's own tally, newest last, so a new upload reads as an arrival.
 */
export function ContactStrip() {
  const frames = useArchiveFrames();
  const total = String(frames.length).padStart(2, '0');

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-mono text-[11px] tracking-[0.18em] text-muted">PUBLICACIONES</Text>
        <Text className="font-mono text-[11px] text-muted">{total} FOTOS</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3 pr-5">
        {frames.map((frame, index) => (
          <Animated.View key={frame.id} entering={enterStaggered(index)} layout={reflow}>
            <View className="items-center gap-2">
              <FrameThumb frame={frame} index={index} width={36} height={52} category="portrait" />
              {/* Numbered by position, not by the number the server gave: a fresh archive
                  starts counting at 1 again, so the server's numbers would repeat the
                  published frames'. The sheet is read left to right, so its own count is
                  the one that runs 01, 02, 03… with no repeats. */}
              <Text className="font-mono text-[10px] text-muted">
                {String(index + 1).padStart(2, '0')}
              </Text>
            </View>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}
