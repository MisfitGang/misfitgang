import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { frames } from '@/features/archive/data/frames';
import { useSelectionStore } from '@/features/archive/store/selection-store';
import { timing } from '@/lib/motion';

/**
 * The archive's progress, in one line: how many frames are kept, and — the moment all
 * eight are — the one celebration this app has. The bloom expands once, a success
 * haptic fires, and the line stays as a plain statement afterwards, because acting on
 * a finished selection should never replay a party.
 */
export function SelectionChip() {
  const saved = useSelectionStore((s) => s.saved);
  const celebrated = useSelectionStore((s) => s.celebrated);
  const celebrate = useSelectionStore((s) => s.celebrate);

  const complete = saved.length === frames.length;
  const [fired, setFired] = useState(false);
  const bloom = useSharedValue(0);
  const progress = useSharedValue(saved.length / frames.length);

  progress.set(withTiming(saved.length / frames.length, timing.draw));

  useEffect(() => {
    if (!complete || celebrated || fired) return;
    setFired(true);
    Presets.System.notificationSuccess();
    bloom.set(withTiming(1, { duration: 900, easing: timing.draw.easing }));
    const timer = setTimeout(() => celebrate(), 950);
    return () => clearTimeout(timer);
  }, [complete, celebrated, fired, bloom, celebrate]);

  const bloomStyle = useAnimatedStyle(() => ({
    opacity: 1 - bloom.get() * 1.4,
    transform: [{ scale: 0.6 + bloom.get() * 1.6 }],
  }));

  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));

  return (
    <Pressable
      onPress={() => {
        if (saved.length === 0) return;
        Presets.System.selection();
        router.navigate('/seleccion');
      }}
      isDisabled={saved.length === 0}
      className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-mono text-[11px] tracking-[0.18em] text-muted">SELECCIÓN</Text>
        <Text className="font-mono text-[11px] text-muted">
          {String(saved.length).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}
        </Text>
      </View>

      <View className="h-px w-full overflow-hidden bg-border">
        <Animated.View
          style={barStyle}
          className="h-px w-full origin-left bg-foreground"
        />
      </View>

      {complete ? (
        <Animated.Text
          entering={FadeIn.duration(400)}
          className="font-ui text-[13px] text-foreground">
          Selección completa · 8 de 8
        </Animated.Text>
      ) : (
        <Text className="text-[13px] text-muted">
          {saved.length === 0
            ? 'Abre una foto y guárdala para empezar tu selección.'
            : 'Sigue guardando las que quieras imprimir.'}
        </Text>
      )}

      {complete && !celebrated ? (
        <Animated.View
          pointerEvents="none"
          style={bloomStyle}
          className="absolute inset-x-0 top-2 h-16 rounded-full bg-foreground/25"
        />
      ) : null}
    </Pressable>
  );
}
