import { Text } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import type { GalleryCategory } from '@/features/archive/types/gallery-category';

type GalleryCategoryChipProps = {
  label: string;
  count: number;
  selected: boolean;
  value: GalleryCategory;
  onSelect: (category: GalleryCategory) => void;
};

/**
 * One shelf label: an accent dot for the shelf that is open, the name in mono, its tally
 * beside it.
 *
 * The name is near-white and the tally grey in BOTH states — deliberately. The open shelf
 * is marked by the dot (mounted only when open) and a slightly raised plate, and nothing
 * about the label's ink depends on the selection. An inverted chip — a light plate
 * carrying dark ink — needs the plate and the label to repaint together, and when the
 * plate repainted without the label the chip went blank the moment it became selected
 * after first paint. With the ink fixed, a lagging marker is the worst case; the name
 * can never vanish.
 */
export function GalleryCategoryChip({
  label,
  count,
  selected,
  value,
  onSelect,
}: GalleryCategoryChipProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={() => {
        if (selected) return;
        Presets.System.selection();
        onSelect(value);
      }}
      className={
        selected
          ? 'flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-border bg-surface-tertiary px-3 py-2'
          : 'flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2'
      }>
      {selected ? <Text className="font-mono text-[9px] text-accent">●</Text> : null}
      <Text className="font-mono text-[12px] tracking-[0.06em] text-foreground">{label}</Text>
      <Text className="font-mono text-[11px] text-muted">{String(count).padStart(2, '0')}</Text>
    </Pressable>
  );
}
