import { Modal, Text, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { useShelvesStore } from '@/features/archive/store/shelves-store';

type MoveSheetProps = {
  visible: boolean;
  /** The shelf the frame is on now, so it can be shown as such rather than offered. */
  currentShelf: string;
  onMove: (shelfID: string) => void;
  onClose: () => void;
};

/**
 * Choosing another shelf for one photograph. It lists every shelf the archive has,
 * including the owner's own, and takes the frame off the one it is on. The sheet closes
 * itself the moment a shelf is chosen — one tap is the whole interaction.
 */
export function MoveSheet({ visible, currentShelf, onMove, onClose }: MoveSheetProps) {
  const shelves = useShelvesStore((s) => s.shelves);
  const others = shelves.filter((shelf) => shelf.id !== currentShelf);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <View className="gap-5 rounded-t-3xl border border-border bg-surface px-6 pb-safe-offset-6 pt-6">
          <View className="gap-1.5">
            <Text className="font-display text-[24px] tracking-tight text-foreground">
              Mover a otra categoría
            </Text>
            <Text className="text-[14px] leading-relaxed text-muted">
              La foto deja de estar en la categoría actual y pasa a la que elijas.
            </Text>
          </View>

          <View className="overflow-hidden rounded-2xl border border-border">
            {others.map((shelf) => (
              <ListRow
                key={shelf.id}
                title={shelf.label}
                onPress={() => {
                  onMove(shelf.id);
                  onClose();
                }}
              />
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            className="items-center justify-center rounded-2xl border border-border py-3.5">
            <Text className="text-[15px] font-ui text-foreground">Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
