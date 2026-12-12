import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Text, View } from 'react-native';
import { Input, Label, TextField } from 'heroui-native';
import { Presets } from 'react-native-pulsar';

import { Pressable, pressHaptic } from '@/components/pressable';
import { useShelvesStore } from '@/features/archive/store/shelves-store';
import type { GalleryShelf } from '@/features/archive/types/gallery-category';
import { confirmDelete } from '@/lib/confirm';

type ShelvesSheetProps = {
  visible: boolean;
  onClose: () => void;
};

function ShelfControls({ shelf }: { shelf: GalleryShelf }) {
  const rename = useShelvesStore((s) => s.renameShelf);
  const remove = useShelvesStore((s) => s.removeShelf);
  const move = useShelvesStore((s) => s.moveShelf);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(shelf.label);

  const save = () => {
    const trimmed = draft.trim();
    if (trimmed.length > 0) rename(shelf.id, trimmed);
    setEditing(false);
  };

  return (
    <View className="gap-2.5 border-b border-border py-3 last:border-b-0">
      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Renombrar ${shelf.label}`}
          isDisabled={shelf.builtIn}
          onPress={() => {
            pressHaptic();
            setDraft(shelf.label);
            setEditing((open) => !open);
          }}
          className="flex-1">
          <Text className="text-base text-foreground" numberOfLines={1}>
            {shelf.label}
          </Text>
          {shelf.builtIn ? (
            <Text className="font-mono text-[10px] tracking-[0.12em] text-muted">FIJA</Text>
          ) : (
            <Text className="font-mono text-[10px] tracking-[0.12em] text-muted">
              TOCA PARA RENOMBRAR
            </Text>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Subir ${shelf.label}`}
          onPress={() => {
            pressHaptic();
            move(shelf.id, -1);
          }}
          className="size-9 items-center justify-center rounded-full border border-border">
          <Text className="text-[15px] text-foreground">↑</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Bajar ${shelf.label}`}
          onPress={() => {
            pressHaptic();
            move(shelf.id, 1);
          }}
          className="size-9 items-center justify-center rounded-full border border-border">
          <Text className="text-[15px] text-foreground">↓</Text>
        </Pressable>

        {shelf.builtIn ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Borrar ${shelf.label}`}
            onPress={() =>
              confirmDelete({
                title: `¿Borrar «${shelf.label}»?`,
                message: 'Las fotos que tenga vuelven a Portrait. No se borra ninguna foto.',
                confirmLabel: 'Borrar',
                onConfirm: () => remove(shelf.id),
              })
            }
            className="size-9 items-center justify-center rounded-full border border-border">
            <Text className="text-[15px] text-muted">✕</Text>
          </Pressable>
        )}
      </View>

      {editing && !shelf.builtIn ? (
        <View className="flex-row items-center gap-2">
          <TextField className="flex-1">
            <Label className="hidden">Nombre</Label>
            <Input
              value={draft}
              onChangeText={setDraft}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={save}
              accessibilityLabel={`Nuevo nombre para ${shelf.label}`}
              className="leading-none"
            />
          </TextField>
          <Pressable
            accessibilityRole="button"
            onPress={save}
            className="rounded-xl bg-accent px-4 py-2.5">
            <Text className="text-[14px] font-ui text-accent-foreground">Guardar</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Editing the shelves themselves: adding one of the owner's own, renaming it, moving it in
 * the row, and deleting it. Portrait, Product and Presets are the archive's own structure
 * and stay put — they can be moved but not renamed or removed, because the app's data is
 * built around them.
 */
export function ShelvesSheet({ visible, onClose }: ShelvesSheetProps) {
  const shelves = useShelvesStore((s) => s.shelves);
  const addShelf = useShelvesStore((s) => s.addShelf);
  const setCategory = useShelvesStore((s) => s.setCategory);
  const [name, setName] = useState('');

  const create = () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) return;
    Presets.System.notificationSuccess();
    // A shelf made in the sheet is the one the person wants to look at, so it opens
    // immediately — a chip created off the right edge of the row would otherwise look
    // like nothing happened.
    setCategory(addShelf(trimmed));
    setName('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-1 justify-end bg-black/60">
          <View className="max-h-[85%] gap-5 rounded-t-3xl border border-border bg-surface px-6 pb-safe-offset-6 pt-6">
            <View className="gap-1.5">
              <Text className="font-display text-[24px] tracking-tight text-foreground">
                Categorías
              </Text>
              <Text className="text-[14px] leading-relaxed text-muted">
                Crea una categoría con su propio nombre, ordénalas como trabajas y renombra las
                tuyas. Portrait, Product y Presets se pueden mover, pero no borrar.
              </Text>
            </View>

            <View className="flex-row items-end gap-2">
              <TextField className="flex-1">
                <Label>Nueva categoría</Label>
                <Input
                  value={name}
                  onChangeText={setName}
                  placeholder="Bodas, conciertos…"
                  returnKeyType="done"
                  onSubmitEditing={create}
                  accessibilityLabel="Nombre de la nueva categoría"
                  className="leading-none"
                />
              </TextField>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Crear categoría"
                isDisabled={name.trim().length === 0}
                onPress={create}
                className="rounded-xl bg-accent px-4 py-3">
                <Text className="text-[15px] font-ui text-accent-foreground">Crear</Text>
              </Pressable>
            </View>

            <View className="rounded-2xl border border-border px-4">
              {shelves.map((shelf) => (
                <ShelfControls key={shelf.id} shelf={shelf} />
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="items-center justify-center rounded-2xl border border-border py-3.5">
              <Text className="text-[15px] font-ui text-foreground">Listo</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
