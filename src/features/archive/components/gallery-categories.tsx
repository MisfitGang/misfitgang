import { LinearGradient } from 'expo-linear-gradient';
import { ScrollShadow } from 'heroui-native';
import { useEffect, useRef } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { GalleryCategoryChip } from '@/features/archive/components/gallery-category-chip';
import type { GalleryCategory, GalleryShelf } from '@/features/archive/types/gallery-category';

/**
 * The archive's shelves, as the contact sheet would label them: mono, small caps, with the
 * tally beside the name and the open one lit. They are chips rather than a segmented
 * control because the counts are part of the label, and the native segmented control
 * would draw them as one small switch with no room for a tally.
 *
 * The row scrolls sideways once the owner has added shelves of their own, and ends with a
 * `＋` chip so a new category is always one tap from here.
 */
export function GalleryCategories({
  shelves,
  value,
  onChange,
  onEdit,
  counts,
}: {
  shelves: GalleryShelf[];
  value: GalleryCategory;
  onChange: (category: GalleryCategory) => void;
  onEdit: () => void;
  counts: Record<string, number>;
}) {
  const row = useRef<ScrollView>(null);
  const seen = useRef(shelves.length);

  // A shelf added from the sheet sits at the far end, off the right edge. Bringing the row
  // to that end keeps the new chip — and the fact that it exists — in view. Only on the
  // first paint it would be wrong: the archive always opens at the left.
  useEffect(() => {
    if (shelves.length > seen.current) row.current?.scrollToEnd({ animated: true });
    seen.current = shelves.length;
  }, [shelves.length]);

  return (
    <View className="gap-2.5">
      <ScrollShadow LinearGradientComponent={LinearGradient}>
        <ScrollView
          ref={row}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row items-center gap-2 pr-2">
          {shelves.map((shelf) => (
            <GalleryCategoryChip
              key={shelf.id}
              value={shelf.id}
              label={shelf.label}
              count={counts[shelf.id] ?? 0}
              selected={shelf.id === value}
              onSelect={onChange}
            />
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nueva categoría"
            onPress={onEdit}
            className="items-center justify-center rounded-full border border-border bg-surface px-3.5 py-2">
            <Text className="font-mono text-[13px] text-foreground">＋</Text>
          </Pressable>
        </ScrollView>
      </ScrollShadow>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Editar categorías"
        onPress={onEdit}
        className="self-start">
        <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">
          EDITAR CATEGORÍAS
        </Text>
      </Pressable>
    </View>
  );
}
