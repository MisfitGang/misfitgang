import { useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { FrameCard } from '@/features/archive/components/frame-card';
import { GalleryCategories } from '@/features/archive/components/gallery-categories';
import { UnlockSheet } from '@/features/archive/components/unlock-sheet';
import { useAddPhotos } from '@/features/archive/hooks/use-add-photos';
import { useAddProductPhotos } from '@/features/archive/hooks/use-add-product-photos';
import { useUploadPreset } from '@/features/archive/hooks/use-upload-preset';
import { useCategoryFrames } from '@/features/archive/lib/archive-frames';
import { useGalleryStore } from '@/features/archive/store/gallery-store';
import { usePresetsStore } from '@/features/archive/store/presets-store';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';
import type { GalleryCategory } from '@/features/archive/types/gallery-category';
import type { PresetFile } from '@/features/archive/types/preset-file';
import { confirmDelete } from '@/lib/confirm';
import { enterStaggered } from '@/lib/motion';

const SUBTITLE: Record<GalleryCategory, string> = {
  portrait: 'Pairo · retratos',
  product: 'Pairo · producto',
  presets: 'Pairo · presets',
};

const isImage = (file: PresetFile): boolean => file.mime.startsWith('image/');

/**
 * Galería — the archive at full width, one frame per row, on one of three shelves:
 * Portrait (every photograph on the shared archive), Product (the owner's product shots)
 * and Presets (files picked off the phone). The portraits keep their own proportions here
 * (no square crops) and the mono number annotates each one.
 *
 * Every shelf can grow: "Añadir fotos" opens the phone's library on all three, and on
 * Presets there is also "Subir archivo", which opens the file picker so a .cube, .xmp or
 * a .dng can be added without it having to be in Photos.
 */
export default function GalleryScreen() {
  const category = useGalleryStore((s) => s.category);
  const setCategory = useGalleryStore((s) => s.setCategory);
  const frames = useCategoryFrames(category);
  const portraitFrames = useCategoryFrames('portrait');
  const productFrames = useCategoryFrames('product');
  const presets = usePresetsStore((s) => s.files);
  const removePreset = usePresetsStore((s) => s.remove);
  const { state, add } = useAddPhotos();
  const { state: productState, pick } = useAddProductPhotos();
  const { state: presetState, upload, pickPhotos } = useUploadPreset();
  const key = useSharedArchiveStore((s) => s.key);
  const refresh = useSharedArchiveStore((s) => s.refresh);
  const offline = useSharedArchiveStore((s) => s.offline);
  const [unlocking, setUnlocking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Every visit to the gallery pulls the shared shelf, so a photo added from another
  // phone (or the web) is there without anyone restarting the app.
  useEffect(() => {
    refresh();
  }, [refresh]);

  const onAdd = () => {
    Presets.System.selection();
    if (category === 'product') {
      pick();
      return;
    }
    if (category === 'presets') {
      pickPhotos();
      return;
    }
    if (key) add();
    else setUnlocking(true);
  };

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const counts: Record<GalleryCategory, number> = {
    portrait: portraitFrames.length,
    product: productFrames.length,
    presets: presets.length,
  };

  const adding =
    category === 'portrait' ? state === 'adding' : category === 'product' ? productState === 'adding' : presetState === 'picking';

  const imagePresets = presets.filter(isImage);
  const otherPresets = presets.filter((file) => !isImage(file));

  const askRemovePreset = (file: PresetFile) => {
    confirmDelete({
      title: '¿Quitar este preset?',
      message: 'Solo se quita de la app. El archivo original sigue en tu teléfono.',
      confirmLabel: 'Quitar',
      onConfirm: () => removePreset(file.id),
    });
  };

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} tintColor="#9A9A9E" />
        }
        contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6">
        <View className="flex-row items-end justify-between gap-3 pt-2">
          <View className="flex-1 gap-1.5">
            <Text
              className="font-display text-[32px] tracking-tight text-foreground"
              accessibilityRole="header">
              Galería
            </Text>
            <Text className="text-[14px] text-muted">{SUBTITLE[category]}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Añadir fotos"
            isDisabled={adding}
            onPress={onAdd}
            className="rounded-full border border-border bg-surface px-4 py-2.5">
            <Text className="font-ui text-[14px] text-foreground">
              {adding ? 'Añadiendo…' : '＋ Añadir fotos'}
            </Text>
          </Pressable>
        </View>

        <GalleryCategories value={category} onChange={setCategory} counts={counts} />

        {state === 'denied' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Da permiso a Misfit Gang para leer tus fotos desde Ajustes.
          </Text>
        ) : null}
        {state === 'failed' || productState === 'failed' || presetState === 'failed' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            No se pudieron añadir. Inténtalo otra vez.
          </Text>
        ) : null}
        {state === 'locked' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Esa contraseña no es la del archivo. Inténtalo otra vez.
          </Text>
        ) : null}
        {offline && category === 'portrait' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Sin conexión: se ven las últimas fotos guardadas. Desliza para reintentar.
          </Text>
        ) : null}

        {category === 'portrait' || category === 'product' ? (
          <View className="gap-8">
            {frames.map((frame, index) => (
              <Animated.View key={frame.id} entering={enterStaggered(index)}>
                <FrameCard frame={frame} index={index} category={category} />
              </Animated.View>
            ))}
          </View>
        ) : null}

        {category === 'presets' ? (
          <View className="gap-6">
            {frames.length > 0 ? (
              <View className="gap-8">
                {frames.map((frame, index) => (
                  <Animated.View key={frame.id} entering={enterStaggered(index)}>
                    <FrameCard frame={frame} index={index} category="presets" />
                  </Animated.View>
                ))}
              </View>
            ) : null}

            {otherPresets.length > 0 ? (
              <Card list>
                {otherPresets.map((file) => (
                  <View key={file.id} className="flex-row items-center gap-3 py-3">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-base text-foreground" numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text className="font-mono text-[11px] text-muted" numberOfLines={1}>
                        {file.mime || 'archivo'}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${file.name}`}
                      onPress={() => askRemovePreset(file)}
                      className="rounded-full border border-border px-3 py-2">
                      <Text className="font-mono text-[11px] tracking-[0.1em] text-muted">
                        QUITAR
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </Card>
            ) : null}

            {presets.length === 0 ? (
              <Card>
                <Text className="text-base text-foreground">Aquí irán tus presets.</Text>
                <Text className="text-[13px] leading-relaxed text-muted">
                  Toca «Subir archivo» y elige un .cube, .xmp, .dng o una imagen. Se queda
                  guardado en la app.
                </Text>
              </Card>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Subir archivo de preset"
              isDisabled={presetState === 'picking'}
              onPress={upload}
              className="flex-row items-center justify-center gap-2 rounded-xl bg-accent py-3.5">
              <Text className="font-ui text-[15px] text-accent-foreground">
                {presetState === 'picking' ? 'Abriendo archivos…' : '＋ Subir archivo'}
              </Text>
            </Pressable>

            <Text className="text-center text-[12px] leading-relaxed text-muted">
              Los archivos se copian a la app: aunque borres el original, siguen aquí.
            </Text>
          </View>
        ) : null}

        <Text className="py-1 text-center font-mono text-[11px] tracking-[0.2em] text-muted">
          {'\\ ∵ /'}
        </Text>
      </Animated.ScrollView>

      <UnlockSheet
        visible={unlocking}
        onClose={() => {
          setUnlocking(false);
          // A password just saved is worth acting on straight away: the person tapped
          // "Añadir fotos", not "guardar la contraseña". It waits for the sheet's own
          // closing animation: iOS refuses to present the photo picker on top of a modal
          // that is still dismissing, and the picker then never appears at all.
          // Nothing to do when the sheet was cancelled or the password was refused — the
          // picker must never open on a password the server has not accepted.
          if (useSharedArchiveStore.getState().key) setTimeout(add, 400);
        }}
      />
    </View>
  );
}
