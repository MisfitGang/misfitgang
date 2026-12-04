import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import { Text, View } from 'react-native';
import { useWindowDimensions } from 'react-native';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import type { Frame } from '@/features/archive/data/frames';
import { useFrameLift } from '@/features/archive/hooks/use-frame-lift';
import { useSelectionStore } from '@/features/archive/store/selection-store';
import { imageFade } from '@/lib/motion';

export function FrameCard({ frame, index }: { frame: Frame; index: number }) {
  const { width: screen } = useWindowDimensions();
  const photo = useRef<View>(null);
  const onPress = useFrameLift(photo, index);
  const saved = useSelectionStore((s) => s.saved.includes(frame.id));

  // Full width minus the screen's 20pt gutters on each side; the frame keeps its own
  // proportions, so a portrait stays a portrait and the caption sits right beneath.
  const width = screen - 40;
  const height = width / frame.aspect;

  return (
    <View className="gap-3">
      <Pressable accessibilityLabel={`Abrir ${frame.title}`} onPress={onPress}>
        <View ref={photo} collapsable={false} className="overflow-hidden rounded-2xl bg-surface">
          <Image
            source={frame.source}
            contentFit="cover"
            transition={imageFade}
            style={{ width, height }}
          />
        </View>
      </Pressable>
      <View className="flex-row items-center gap-2">
        <Text className="font-mono text-[11px] text-muted">{frame.number}</Text>
        <Text className="text-[11px] text-muted">·</Text>
        <Text className="flex-1 font-ui text-[15px] text-foreground">
          {frame.title}
        </Text>
        {saved ? (
          <SymbolView
            name="bookmark.fill"
            size={15}
            tintColor="#F6F6F5"
            accessibilityLabel="En la selección"
          />
        ) : null}
      </View>
    </View>
  );
}
