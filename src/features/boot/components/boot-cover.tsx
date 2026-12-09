import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const art = require('../../../../assets/boot/splash-art.jpg');

const INK = '#040404';
// The cover has to outlast the handover, not just decorate it: the dev shell's launch
// window can sit for a second or two before the JS bundle mounts, so the cover arrives
// late. It holds long enough to be *seen* as the launch screen rather than as a flash
// caught mid-fade, then dissolves.
const HOLD = 1500;
const FADE = 480;

type BootCoverProps = {
  onDone: () => void;
};

/**
 * The cold-start cover: the app's own mark on ink, held for a beat while the fonts and
 * the archive mount behind it, then dissolved into the Archivo screen. It exists because
 * the native splash can only show a still image for as long as the binary takes to start —
 * this carries the same artwork across the moment the JS bundle takes over, so the launch
 * is one continuous picture rather than a flash of something else.
 */
export function BootCover({ onDone }: BootCoverProps) {
  const opacity = useSharedValue(1);
  const markScale = useSharedValue(0.97);

  useEffect(() => {
    // The mark settles almost imperceptibly while it waits — enough to read as alive
    // without turning a loading screen into an animation.
    markScale.set(withTiming(1, { duration: HOLD + FADE, easing: Easing.out(Easing.cubic) }));
    opacity.set(
      withDelay(
        HOLD,
        withTiming(0, { duration: FADE, easing: Easing.in(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(onDone);
        })
      )
    );
  }, [markScale, opacity, onDone]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: markScale.get() }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: INK }]} />
      <Animated.View style={[StyleSheet.absoluteFill, markStyle]}>
        <Image source={art} style={StyleSheet.absoluteFill} contentFit="contain" />
      </Animated.View>
    </Animated.View>
  );
}
