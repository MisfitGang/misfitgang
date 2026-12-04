import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Input, Label, TextField } from 'heroui-native';

import { Pressable } from '@/components/pressable';
import { useAuth } from '@/contexts/auth-context';
import { confirmDelete } from '@/lib/confirm';

/**
 * Cuenta — who the archive belongs to, and the two things a person needs from an account
 * page: signing out on a shared phone, and deleting the account for good. Both stores
 * require the second to be reachable from inside the app.
 */
export default function AccountScreen() {
  const { user, signOut, deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      router.replace('/acceso');
    } catch {
      setError('No se pudo borrar la cuenta. Comprueba tu contraseña.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-7"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={{ flex: 1 }}>
      <View className="flex-row items-center gap-3 pb-1">
        <Pressable
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full border border-border">
          <Text className="text-[17px] text-foreground">←</Text>
        </Pressable>
        <View className="gap-0.5">
          <Text className="font-display text-[20px] tracking-tight text-foreground">Cuenta</Text>
          <Text className="font-mono text-[11px] tracking-[0.14em] text-muted">
            UNA CUENTA, TODOS TUS TELÉFONOS
          </Text>
        </View>
      </View>

      <View className="gap-5 rounded-2xl border border-border bg-surface p-5">
        <View className="gap-1">
          <Text className="font-mono text-[10px] tracking-[0.18em] text-muted">CONECTADO</Text>
          <Text className="text-[16px] text-foreground">{user?.name || 'Sin nombre'}</Text>
          <Text className="text-[13px] text-muted">{user?.email}</Text>
        </View>
        <Text className="text-[14px] leading-relaxed text-muted">
          Las fotos que añadas se guardan en tu cuenta y aparecen en cualquier teléfono donde
          entres con este correo.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        onPress={async () => {
          await signOut();
          router.replace('/acceso');
        }}
        className="items-center rounded-xl border border-border py-3.5">
        <Text className="text-[15px] font-ui text-foreground">Cerrar sesión</Text>
      </Pressable>

      <View className="gap-4 border-t border-border pt-6">
        {open ? (
          <View className="gap-4">
            <TextField>
              <Label>Contraseña</Label>
              <Input
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                accessibilityLabel="Contraseña para borrar la cuenta"
                className="leading-none"
              />
            </TextField>
            {error ? <Text className="text-[13px] text-muted">{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Borrar mi cuenta definitivamente"
              isDisabled={busy}
              onPress={() =>
                confirmDelete({
                  title: '¿Borrar tu cuenta?',
                  message:
                    'Se borran tu cuenta y las fotos que hayas añadido. Las copias que tengas en Fotos no se tocan. No se puede deshacer.',
                  confirmLabel: 'Borrar',
                  onConfirm: remove,
                })
              }
              className="items-center rounded-xl border border-border py-3.5">
              <Text className="text-[15px] font-ui text-foreground">
                {busy ? 'Borrando…' : 'Borrar mi cuenta'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Borrar cuenta"
            onPress={() => setOpen(true)}
            className="items-center py-1">
            <Text className="text-[13px] text-muted underline">Borrar cuenta</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
}
