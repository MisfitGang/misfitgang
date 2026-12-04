import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { Button, Description, Input, Label, TextField } from 'heroui-native';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Pressable, pressHaptic } from '@/components/pressable';
import { archive } from '@/features/archive/data/frames';
import { useArchiveStore } from '@/features/archive/store/archive-store';

/**
 * Editar archivo — the two words that are the archive's identity: what it is called, and
 * the annotation that closes the page. Both write straight to the store as you type, so
 * the change is already live on Archivo when you go back; there is no save button to
 * forget. Clearing a field puts the published wording back, because a masthead is never
 * allowed to be blank.
 */
export default function EditArchiveScreen() {
  const name = useArchiveStore((s) => s.name);
  const label = useArchiveStore((s) => s.label);
  const setName = useArchiveStore((s) => s.setName);
  const setLabel = useArchiveStore((s) => s.setLabel);

  const reset = () => {
    Presets.System.notificationWarning();
    setName(archive.name);
    setLabel(archive.archiveLabel);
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
          <SymbolView name="chevron.left" size={16} tintColor="#F6F6F5" />
        </Pressable>
        <View className="gap-0.5">
          <Text className="font-display text-[20px] tracking-tight text-foreground">
            Editar archivo
          </Text>
          <Text className="font-mono text-[11px] tracking-[0.14em] text-muted">SE GUARDA SOLO</Text>
        </View>
      </View>

      <View className="gap-2 rounded-2xl border border-border bg-surface p-5">
        <Text className="font-mono text-[10px] tracking-[0.18em] text-muted">VISTA PREVIA</Text>
        <Text className="font-display text-[30px] leading-none tracking-tight text-foreground">
          {name}
        </Text>
        <Text className="font-mono text-[11px] text-muted">{label}</Text>
      </View>

      <TextField>
        <Label>Nombre del archivo</Label>
        <Input
          value={name}
          onChangeText={setName}
          placeholder={archive.name}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel="Nombre del archivo"
          className="leading-none"
        />
        <Description>El título grande de la portada y el nombre que se comparte.</Description>
      </TextField>

      <TextField>
        <Label>Etiqueta</Label>
        <Input
          value={label}
          onChangeText={setLabel}
          placeholder={archive.archiveLabel}
          returnKeyType="done"
          accessibilityLabel="Etiqueta del archivo"
          className="leading-none"
        />
        <Description>La línea pequeña al final de Archivo y la fila «Archivo» en Info.</Description>
      </TextField>

      <Button
        variant="ghost"
        onPress={() => {
          pressHaptic();
          reset();
        }}>
        <Button.Label>Volver a los datos originales</Button.Label>
      </Button>
    </KeyboardAwareScrollView>
  );
}
