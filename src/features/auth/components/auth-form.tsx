import { Button, Description, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { useAuth } from '@/contexts/auth-context';

/**
 * The archive's door: the same email and password on every phone, so the roll follows the
 * person rather than the device. Both faces of it — entrar and crear cuenta — live here
 * because they are one form with one difference, and switching must never lose what was
 * already typed.
 */
export function AuthForm() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || password.length < 8) {
      setError('Escribe tu correo y una contraseña de al menos 8 caracteres.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'up') {
        await signUp(email.trim(), password, name.trim() || email.split('@')[0] || 'Pairo');
      } else {
        await signIn(email.trim(), password);
      }
      Presets.System.notificationSuccess();
    } catch (err) {
      Presets.System.notificationWarning();
      const message = err instanceof Error ? err.message : 'No se pudo. Inténtalo otra vez.';
      setError(/invalid|incorrect/i.test(message) ? 'Correo o contraseña incorrectos.' : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-6">
      <View className="gap-5">
        {mode === 'up' ? (
          <TextField>
            <Label>Tu nombre</Label>
            <Input
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              returnKeyType="done"
              accessibilityLabel="Tu nombre"
              className="leading-none"
            />
            <Description>Así firma el archivo.</Description>
          </TextField>
        ) : null}

        <TextField>
          <Label>Correo</Label>
          <Input
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="next"
            accessibilityLabel="Correo"
            className="leading-none"
          />
        </TextField>

        <TextField>
          <Label>Contraseña</Label>
          <Input
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={submit}
            accessibilityLabel="Contraseña"
            className="leading-none"
          />
          <Description>Al menos 8 caracteres.</Description>
        </TextField>

        {error ? (
          <Text accessibilityLiveRegion="polite" className="text-[13px] text-muted">
            {error}
          </Text>
        ) : null}

        <Button onPress={submit} isDisabled={busy} className="w-full">
          <Button.Label>
            {busy ? 'Un momento…' : mode === 'up' ? 'Crear cuenta' : 'Entrar'}
          </Button.Label>
        </Button>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mode === 'up' ? 'Ya tengo cuenta' : 'Crear una cuenta'}
          onPress={() => {
            setError(null);
            setMode(mode === 'up' ? 'in' : 'up');
          }}
          className="items-center py-1">
          <Text className="text-[13px] text-muted underline">
            {mode === 'up' ? 'Ya tengo cuenta' : 'Todavía no tengo cuenta'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
