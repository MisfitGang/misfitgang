import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { frameCount, frames } from '@/features/archive/data/frames';
import { FrameThumb } from '@/features/archive/components/frame-thumb';
import { useSelectionStore } from '@/features/archive/store/selection-store';
import { enterStaggered, reflow } from '@/lib/motion';

/**
 * The contact sheet: the whole archive as numbered frames, small prints in a row the
 * thumb pushes through. Each one opens the viewer, and a kept frame's number fills
 * paper-white — so the strip doubles as the live selection.
 */
export function ContactStrip() {
  const saved = useSelectionStore((s) => s.saved);

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-mono text-[11px] tracking-[0.18em] text-muted">HOJA DE CONTACTOS</Text>
        <Text className="font-mono text-[11px] text-muted">
          {String(saved.length).padStart(2, '0')} / {frameCount()}
        </Text>
      </View>

      <View className="flex-row gap-3">
        {frames.map((frame, index) => {
          const kept = saved.includes(frame.id);
          return (
            <Animated.View key={frame.id} entering={enterStaggered(index)} layout={reflow}>
              <View className="items-center gap-2">
                <FrameThumb frame={frame} index={index} width={36} height={52} />
                <Text
                  className={
                    kept
                      ? 'font-mono text-[10px] text-foreground'
                      : 'font-mono text-[10px] text-muted'
                  }>
                  {frame.number}
                </Text>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
