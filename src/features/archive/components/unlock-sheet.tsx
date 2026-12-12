import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Text, View } from 'react-native';
import { Input, Label, TextField } from 'heroui-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { checkArchiveKey } from '@/features/archive/lib/archive-api';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';

type UnlockSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The archive password, asked for only when someone tries to add or remove a photograph.
 * Seeing the archive never needs it. It is kept on the phone afterwards, so the question
 * is asked once — and it is checked by the server before it is kept, so a mistyped
 * password is refused here instead of being stored and failing on every later upload.
 *
 * The sheet lifts with the keyboard: the field sits at the bottom of the screen, and
 * without this the keyboard covers the field and both buttons the moment it opens.
 */
export function UnlockSheet({ visible, onClose }: UnlockSheetProps) {
  const setKey = useSharedArchiveStore((s) => s.setKey);
  const [value, setValue] = useState('');
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [offline, setOffline] = useState(false);

  const save = async () => {
    const trimmed = value.trim();
    if (trimmed.length === 0 || checking) return;
    setChecking(true);
    setWrong(false);
    setOffline(false);

    let ok = false;
    try {
      ok = await checkArchiveKey(trimmed);
    } catch {
      // A dead connection is not a wrong password, and saying so would send the person
      // hunting for a typo that isn't there.
      setOffline(true);
      setChecking(false);
      return;
    }
    setChecking(false);

    if (!ok) {
      setWrong(true);
      return;
    }

    pressHaptic();
    setKey(trimmed);
    setValue('');
    onClose();
  };

  const close = () => {
    setValue('');
    setWrong(false);
    setOffline(false);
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
                Hace falta para subir fotos o archivos a cualquier categoría de la galería. Se
                guarda en este teléfono, así que se pide una sola vez.
              </Text>
            </View>

            <TextField>
              <Label>Contraseña</Label>
              <Input
                value={value}
                onChangeText={(text) => {
                  setValue(text);
                  if (wrong) setWrong(false);
                }}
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

            {wrong ? (
              <Text className="-mt-3 text-[13px] text-muted">
                Esa no es la contraseña del archivo.
              </Text>
            ) : null}
            {offline ? (
              <Text className="-mt-3 text-[13px] text-muted">
                Sin conexión. Inténtalo cuando vuelvas a tener señal.
              </Text>
            ) : null}

            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={close}
                className="flex-1 items-center justify-center rounded-2xl border border-border py-3.5">
                <Text className="text-[15px] font-ui text-foreground">Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                isDisabled={checking}
                onPress={save}
                className="flex-1 items-center justify-center rounded-2xl bg-accent py-3.5">
                <Text className="text-[15px] font-ui text-accent-foreground">
                  {checking ? 'Comprobando…' : 'Guardar'}
                </Text>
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
