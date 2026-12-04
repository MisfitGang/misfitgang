import { Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';
import { springs } from '@/lib/motion';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  /** `paper` is the archive's one loud control; `ghost` is its quiet companion. */
  variant?: 'paper' | 'ghost';
  className?: string;
};

/** The archive's button: a white print label, or the hairline outline that sits beside
 *  it. Presses settle under the spring rather than snapping. */
export function PrimaryButton({ label, onPress, variant = 'paper', className }: PrimaryButtonProps) {
  const scale = useSharedValue(1);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => scale.set(withSpring(0.97, springs.press))}
      onPressOut={() => scale.set(withSpring(1, springs.press))}
      onPress={() => {
        onPress();
        Presets.System.selection();
      }}>
      <Animated.View
        style={animated}
        className={cn(
          'flex-row items-center justify-center gap-1.5 rounded-xl px-5 py-3',
          variant === 'paper' ? 'bg-accent' : 'border border-border bg-surface/70',
          className,
        )}>
        <Text
          className={cn(
            'text-[15px] font-ui',
            variant === 'paper' ? 'text-accent-foreground' : 'text-foreground',
          )}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}
