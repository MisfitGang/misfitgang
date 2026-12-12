import { View } from 'react-native';

import { GalleryCategoryChip } from '@/features/archive/components/gallery-category-chip';
import { GALLERY_CATEGORIES, type GalleryCategory } from '@/features/archive/types/gallery-category';

/**
 * The archive's three shelves, as the contact sheet would label them: mono, small caps,
 * with the count beside the name and the open one lit. They are chips rather than a
 * segmented control because the counts are part of the label, and the native segmented
 * control would draw them as one small switch with no room for a tally.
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
  return (
    <View className="flex-row gap-2">
      {GALLERY_CATEGORIES.map((category) => (
        <GalleryCategoryChip
          key={category.value}
          value={category.value}
          label={category.label}
          count={counts[category.value]}
          selected={category.value === value}
          onSelect={onChange}
        />
      ))}
    </View>
  );
}
