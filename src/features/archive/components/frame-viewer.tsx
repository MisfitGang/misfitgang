import { SymbolView } from 'expo-symbols';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';
import { scheduleOnRN } from 'react-native-worklets';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { frames } from '@/features/archive/data/frames';
import { Grain } from '@/features/archive/components/grain';
import { VIEWER_BOX, useLiftTransition } from '@/features/archive/hooks/use-lift-transition';
import { useSelectionStore } from '@/features/archive/store/selection-store';
import { imageFade, springs, timing } from '@/lib/motion';

/**
 * The viewer. A photograph arrives by lifting off the sheet it was tapped on and lands
 * full size at its own proportions; swipe sideways to walk the archive, swipe down to
 * put it back. The counter, title and save control wait for the picture to settle, so
 * the photograph lands alone.
 */
export function FrameViewer({ index: initial }: { index: number }) {
  const [index, setIndex] = useState(initial);
  const frame = frames[index];
  const saved = useSelectionStore((s) => s.saved.includes(frame.id));
  const toggle = useSelectionStore((s) => s.toggle);

  const { destination, progress, backdrop, chrome, lifted, origin } = useLiftTransition(
    frame.aspect,
  );

  // 1 = the photograph is held up. Swiping a sideways frame out drops it to 0, swaps
  // the picture, and brings the next one up — the print changes hands, not the page.
  const hold = useSharedValue(1);
  // How far the photograph has been pulled down, so a slow drag follows the finger
  // instead of waiting for the release to decide anything.
  const drag = useSharedValue(0);

  // Only the frame that was tapped travels; the frames swiped to after it are already
  // held up, so they land in place and just change hands.
  const start = index === initial ? (origin ?? destination) : destination;

  const goTo = (next: number) => {
    if (next < 0 || next >= frames.length || next === index) return;
    Presets.System.selection();
    hold.set(withTiming(0, { duration: 160, easing: timing.exit.easing }));
    setTimeout(() => {
      setIndex(next);
      hold.set(withSpring(1, springs.settle));
    }, 150);
  };

  const close = () => {
    progress.set(withTiming(0, { duration: 260, easing: timing.enter.easing }));
    backdrop.set(withTiming(0, { duration: 200 }));
    chrome.set(withTiming(0, { duration: 120 }));
    setTimeout(() => router.back(), 240);
  };

  // There is deliberately no tap-to-close gesture here. A tap gesture wrapped around the
  // whole screen also fires when a button inside it is tapped, so "Guardar en selección"
  // would dismiss the viewer instead of keeping the frame. The design closes the viewer
  // with the close glyph or a downward pull, both of which are explicit.

  const swipe = Gesture.Pan()
    .activeOffsetX([-22, 22])
    .failOffsetY([-18, 18])
    .onEnd((e) => {
      'worklet';
      if (e.translationX < -60) scheduleOnRN(goTo, index + 1);
      else if (e.translationX > 60) scheduleOnRN(goTo, index - 1);
    });

  const pullDown = Gesture.Pan()
    .activeOffsetY([10, 999])
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      'worklet';
      // The print follows the finger down, so a slow drag reads as picking it up off the
      // table rather than as a gesture that may or may not take.
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      'worklet';
      // Either a deliberate drag or a quick throw puts it back.
      const thrown = e.translationY > 80 || (e.translationY > 24 && e.velocityY > 700);
      if (thrown) {
        scheduleOnRN(close);
        return;
      }
      drag.set(withSpring(0, springs.settle));
    });

  const photoStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const held = hold.get();
    const x = start.x + (destination.x - start.x) * p;
    const y = start.y + (destination.y - start.y) * p;
    const w = start.width + (destination.width - start.width) * p;
    const h = start.height + (destination.height - start.height) * p;
    const pulled = drag.get();
    return {
      left: x,
      top: y + pulled,
      width: w,
      height: h,
      opacity: held,
      borderRadius: 16 * (1 - p) + 2 * p,
      transform: [{ scale: (0.94 + 0.06 * held) * (1 - Math.min(pulled, 160) / 2400) }],
    };
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  const chromeStyle = useAnimatedStyle(() => ({ opacity: chrome.get() }));

  return (
    <GestureDetector gesture={Gesture.Race(pullDown, swipe)}>
      <View className="flex-1">
        <Animated.View style={backdropStyle} className="absolute inset-0 bg-background">
          <Grain opacity={0.3} />
        </Animated.View>

        <Animated.View style={photoStyle} className="absolute overflow-hidden bg-surface">
          <Image
            source={frame.source}
            contentFit="cover"
            transition={lifted ? imageFade : 0}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>

        <Animated.View style={chromeStyle} className="flex-1" pointerEvents="box-none">
          {/* A photograph is often pale at the top (a sky, a lit wall), and the close
              glyph and counter are the only way out of here — so the ink deepens under
              them rather than trusting the picture to stay dark. */}
          <LinearGradient
            colors={['rgba(10,9,8,0.7)', 'rgba(10,9,8,0)']}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 150 }}
            pointerEvents="none"
          />
          <View
            className="flex-row items-center justify-between px-5 pt-safe-offset-4"
            pointerEvents="box-none">
            <Pressable
              accessibilityLabel="Cerrar"
              onPress={close}
              className="size-11 items-center justify-center rounded-full border border-border bg-surface/80">
              <SymbolView name="xmark" size={15} tintColor="#F6F6F5" />
            </Pressable>
            <Text className="font-mono text-[12px] tracking-[0.14em] text-muted">
              {frame.number} / {String(frames.length).padStart(2, '0')}
            </Text>
          </View>

          <View
            className="absolute inset-x-0 gap-4 px-5"
            style={{ bottom: VIEWER_BOX.bottomInset - 118 }}
            pointerEvents="box-none">
            <View className="gap-1">
              <Text className="font-display text-[24px] tracking-tight text-foreground">
                {frame.title}
              </Text>
              <Text className="text-[12px] text-muted">Pairo · Archivo fotográfico</Text>
            </View>

            <Pressable
              onPress={() => {
                toggle(frame.id);
                if (!saved) Presets.System.notificationSuccess();
              }}
              accessibilityLabel={saved ? 'Quitar de la selección' : 'Guardar en selección'}
              className={
                saved
                  ? 'flex-row items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5'
                  : 'flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface/80 px-5 py-3.5'
              }>
              <SymbolView
                name={saved ? 'bookmark.fill' : 'bookmark'}
                size={14}
                tintColor={saved ? '#0A0908' : '#F6F6F5'}
              />
              <Text
                className={
                  saved
                    ? 'text-[15px] font-ui text-accent-foreground'
                    : 'text-[15px] font-ui text-foreground'
                }>
                {saved ? 'En la selección' : 'Guardar en selección'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
