import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { frames } from '@/features/archive/data/frames';
import { FrameCard } from '@/features/archive/components/frame-card';
import { SelectionChip } from '@/features/archive/components/selection-chip';
import { enterStaggered } from '@/lib/motion';

/**
 * Galería — the archive at full width, one frame per row. The portraits keep their own
 * proportions here (no square crops), the mono number annotates each one, and the
 * selection sits at the top where the thumb lands first.
 */
export default function GalleryScreen() {
  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6">
      <View className="gap-1.5 pt-2">
        <Text
          className="font-display text-[32px] tracking-tight text-foreground"
          accessibilityRole="header">
          Galería
        </Text>
        <Text className="text-[14px] text-muted">
          Pairo · {frames.length} fotografías
        </Text>
      </View>

      <SelectionChip />

      <View className="gap-8">
        {frames.map((frame, index) => (
          <Animated.View key={frame.id} entering={enterStaggered(index)}>
            <FrameCard frame={frame} index={index} />
          </Animated.View>
        ))}
      </View>

      <Text className="py-4 text-center font-mono text-[11px] tracking-[0.2em] text-muted">
        {'\\ ∵ /'}
      </Text>
    </ScrollView>
  );
}
