import { useThemeColor } from 'heroui-native';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { GALLERY_CATEGORIES, type GalleryCategory } from '@/features/archive/types/gallery-category';

/**
 * The archive's three shelves, as the contact sheet would label them: mono, small caps,
 * with the count beside the name and the open one filled with the accent. They are chips
 * rather than a segmented control because the counts are part of the label, and a native
 * segmented control would draw them as one small switch with no room for a tally.
 *
 * The two ink colours come from the theme as values rather than class names: a filled
 * chip sits on the accent, and the label on it has to be the accent's own contrast colour
 * — read from the same source the fill uses, so the two can never end up white on white.
 */
export function GalleryCategories({
  value,
  onChange,
  counts,
}: {
  value: GalleryCategory;
  onChange: (category: GalleryCategory) => void;
  counts: Record<GalleryCategory, number>;
}) {
  const onAccent = useThemeColor('accent-foreground');
  const muted = useThemeColor('muted');

  return (
    <View className="flex-row gap-2">
      {GALLERY_CATEGORIES.map((category) => {
        const selected = category.value === value;
        return (
          <Pressable
            key={category.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={category.label}
            onPress={() => {
              if (selected) return;
              Presets.System.selection();
              onChange(category.value);
            }}
            className={
              selected
                ? 'flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2'
                : 'flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2'
            }>
            <Text
              style={{ color: selected ? onAccent : muted }}
              className="font-mono text-[12px] tracking-[0.06em]">
              {category.label}
            </Text>
            <Text
              style={{ color: selected ? onAccent : muted, opacity: 0.6 }}
              className="font-mono text-[11px]">
              {String(counts[category.value]).padStart(2, '0')}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
