import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Input, Label, TextField } from 'heroui-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';

type UnlockSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The archive password, asked for only when someone tries to add or remove a photograph.
 * Seeing the archive never needs it. It is kept on the phone afterwards, so the question
 * is asked once — and it is checked by the server, not here, which is why a wrong one
 * comes back as a refusal rather than being caught on the way out.
 *
 * The sheet lifts with the keyboard: the field sits at the bottom of the screen, and
 * without this the keyboard covers the field and both buttons the moment it opens.
 */
export function UnlockSheet({ visible, onClose }: UnlockSheetProps) {
  const setKey = useSharedArchiveStore((s) => s.setKey);
  const [value, setValue] = useState('');

  const save = () => {
    const trimmed = value.trim();
    if (trimmed.length === 0) return;
    pressHaptic();
    setKey(trimmed);
    setValue('');
    onClose();
  };

  const close = () => {
    setValue('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-1 justify-end bg-black/60">
          <View className="gap-6 rounded-t-3xl border border-border bg-surface px-6 pb-safe-offset-6 pt-6">
            <View className="gap-1.5">
              <Text className="font-display text-[24px] tracking-tight text-foreground">
                Contraseña del archivo
              </Text>
              <Text className="text-[14px] leading-relaxed text-muted">
                Hace falta para añadir o quitar fotos. Se guarda en este teléfono.
              </Text>
            </View>

            <TextField>
              <Label>Contraseña</Label>
              <Input
                value={value}
                onChangeText={setValue}
                placeholder="••••••••"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={save}
                accessibilityLabel="Contraseña del archivo"
                className="leading-none"
              />
            </TextField>

            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={close}
                className="flex-1 items-center justify-center rounded-2xl border border-border py-3.5">
                <Text className="text-[15px] font-ui text-foreground">Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={save}
                className="flex-1 items-center justify-center rounded-2xl bg-accent py-3.5">
                <Text className="text-[15px] font-ui text-accent-foreground">Guardar</Text>
              </Pressable>
            </View>

            <Text className="text-center font-mono text-[10px] tracking-[0.14em] text-muted">
              SE PIDE UNA SOLA VEZ
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
