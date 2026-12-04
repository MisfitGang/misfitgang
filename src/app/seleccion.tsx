import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { frames } from '@/features/archive/data/frames';
import { FrameCard } from '@/features/archive/components/frame-card';
import { useSelectionStore } from '@/features/archive/store/selection-store';
import { enterStaggered } from '@/lib/motion';

/**
 * La selección — the frames kept so far, in archive order, as a printable shortlist.
 * Empty is an invitation, not a dead end: one line and the way back to the gallery.
 */
export default function SelectionScreen() {
  const saved = useSelectionStore((s) => s.saved);
  const kept = frames.filter((f) => saved.includes(f.id));

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-5 pt-safe-offset-2 pb-4">
        <Pressable
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full border border-border">
          <SymbolView name="chevron.left" size={16} tintColor="#F6F6F5" />
        </Pressable>
        <View className="gap-0.5">
          <Text className="font-display text-[20px] tracking-tight text-foreground">
            Selección
          </Text>
          <Text className="font-mono text-[11px] text-muted">
            {String(kept.length).padStart(2, '0')} de {String(frames.length).padStart(2, '0')}
          </Text>
        </View>
      </View>

      {kept.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-3 px-10 pb-24">
          <SymbolView name="bookmark" size={26} tintColor="#9A9A9E" />
          <Text className="text-center text-[15px] text-muted">
            Todavía no has guardado ninguna foto.
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="px-5 pb-safe-offset-4 gap-8">
          {kept.map((frame, i) => (
            <Animated.View key={frame.id} entering={enterStaggered(i)}>
              <FrameCard frame={frame} index={frames.indexOf(frame)} />
            </Animated.View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
