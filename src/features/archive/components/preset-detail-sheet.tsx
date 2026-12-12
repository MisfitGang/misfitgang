import { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import {
  describePreset,
  presetKindLabel,
  sizeLabelOf,
  type PresetPreview,
} from '@/features/archive/lib/preset-preview';
import type { PresetFile } from '@/features/archive/types/preset-file';

type PresetDetailSheetProps = {
  file: PresetFile | null;
  shelfLabel: string;
  onClose: () => void;
  onRemove: (file: PresetFile) => void;
};

function Preview({ preview }: { preview: PresetPreview }) {
  if (preview.kind === 'lut') {
    return (
      <View className="gap-3">
        <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">
          CÓMO DEJA LOS GRISES
        </Text>
        <View className="h-14 flex-row overflow-hidden rounded-xl border border-border">
          {preview.ramp.map((color, index) => (
            <View key={index} style={{ backgroundColor: color, flex: 1 }} />
          ))}
        </View>
        <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">
          CÓMO DEJA EL ROJO, EL VERDE Y EL AZUL
        </Text>
        <View className="h-14 flex-row overflow-hidden rounded-xl border border-border">
          {preview.swatches.map((color, index) => (
            <View key={index} style={{ backgroundColor: color, flex: 1 }} />
          ))}
        </View>
        <Text className="text-[12px] leading-relaxed text-muted">
          LUT de {preview.cubeSize}×{preview.cubeSize}×{preview.cubeSize}. La franja superior es
          negro, gris y blanco después del preset.
        </Text>
      </View>
    );
  }

  if (preview.kind === 'xmp') {
    if (preview.settings.length === 0) {
      return (
        <Text className="text-[13px] leading-relaxed text-muted">
          Este archivo no cambia ningún ajuste que la app sepa leer.
        </Text>
      );
    }
    return (
      <View className="gap-2">
        <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">
          AJUSTES QUE CAMBIA
        </Text>
        <View className="overflow-hidden rounded-xl border border-border">
          {preview.settings.map((setting) => (
            <View
              key={setting.label}
              className="flex-row items-center justify-between border-b border-border px-4 py-2.5 last:border-b-0">
              <Text className="text-[14px] text-foreground">{setting.label}</Text>
              <Text className="font-mono text-[13px] text-muted">{setting.value}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (preview.kind === 'image') {
    return (
      <Text className="text-[13px] leading-relaxed text-muted">
        Imagen de referencia. Se ve entera arriba y se abre como una foto más de la galería.
      </Text>
    );
  }

  if (preview.kind === 'failed') {
    return (
      <Text className="text-[13px] leading-relaxed text-muted">
        No se pudo leer el archivo. Puede que se haya movido o borrado del teléfono.
      </Text>
    );
  }

  return (
    <Text className="text-[13px] leading-relaxed text-muted">
      La app guarda el archivo pero no sabe leer su contenido. Sirve para tenerlo a mano.
    </Text>
  );
}

/**
 * One preset, looked at up close: what kind of file it is, how big it is, which shelf it
 * sits on, and — for a LUT or a profile — what it actually does to a picture, read from
 * the file itself rather than invented. A .cube is a color cube, so the sheet shows the
 * neutral ramp and the three primaries through it; an .xmp is a list of adjustments, so it
 * shows the ones that were set.
 */
export function PresetDetailSheet({
  file,
  shelfLabel,
  onClose,
  onRemove,
}: PresetDetailSheetProps) {
  // The reading is kept next to the id it belongs to, so opening a second preset never
  // shows the first one's preview while the new file is being read.
  const [loaded, setLoaded] = useState<{ id: string; preview: PresetPreview } | null>(null);

  useEffect(() => {
    if (!file) return;
    let live = true;
    describePreset(file).then((result) => {
      if (live) setLoaded({ id: file.id, preview: result });
    });
    return () => {
      live = false;
    };
  }, [file]);

  if (!file) return null;

  const preview = loaded?.id === file.id ? loaded.preview : null;
  const size = sizeLabelOf(file.uri);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <View className="max-h-[85%] rounded-t-3xl border border-border bg-surface">
          <ScrollView
            contentContainerClassName="gap-5 px-6 pb-safe-offset-6 pt-6"
            showsVerticalScrollIndicator={false}>
            <View className="gap-1.5">
              <Text
                className="font-display text-[26px] tracking-tight text-foreground"
                numberOfLines={2}>
                {file.name}
              </Text>
              <Text className="font-mono text-[11px] tracking-[0.12em] text-muted">
                {[presetKindLabel(file), size, shelfLabel].filter(Boolean).join('  ·  ')}
              </Text>
            </View>

            {file.mime.startsWith('image/') ? (
              <View className="overflow-hidden rounded-xl border border-border">
                <Image
                  source={{ uri: file.uri }}
                  contentFit="cover"
                  style={{ width: '100%', aspectRatio: 4 / 3 }}
                />
              </View>
            ) : null}

            {preview ? (
              <Preview preview={preview} />
            ) : (
              <Text className="text-[13px] text-muted">Leyendo el archivo…</Text>
            )}

            <View className="gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Quitar ${file.name}`}
                onPress={() => onRemove(file)}
                className="items-center justify-center rounded-2xl border border-border py-3.5">
                <Text className="text-[15px] font-ui text-foreground">Quitar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                className="items-center justify-center rounded-2xl bg-accent py-3.5">
                <Text className="text-[15px] font-ui text-accent-foreground">Cerrar</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
