import { useEffect, useRef, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { FrameCard } from '@/features/archive/components/frame-card';
import { GalleryCategories } from '@/features/archive/components/gallery-categories';
import { PresetDetailSheet } from '@/features/archive/components/preset-detail-sheet';
import { ShelvesSheet } from '@/features/archive/components/shelves-sheet';
import { UnlockSheet } from '@/features/archive/components/unlock-sheet';
import { useAddPhotos } from '@/features/archive/hooks/use-add-photos';
import { useAddProductPhotos } from '@/features/archive/hooks/use-add-product-photos';
import { useUploadPreset } from '@/features/archive/hooks/use-upload-preset';
import { useAllFrames, useCategoryFrames, useShelfOf } from '@/features/archive/lib/archive-frames';
import { usePresetsStore } from '@/features/archive/store/presets-store';
import { useShelvesStore } from '@/features/archive/store/shelves-store';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';
import type { PresetFile } from '@/features/archive/types/preset-file';
import { confirmDelete } from '@/lib/confirm';
import { enterStaggered } from '@/lib/motion';

const isImage = (file: PresetFile): boolean => file.mime.startsWith('image/');

/**
 * Galería — the archive at full width, one frame per row, on the shelf chosen at the top.
 *
 * Portrait holds every photograph on the shared archive; Product holds the owner's product
 * shots; Presets holds files picked off the phone. The owner can add shelves of their own
 * ("Bodas", "Conciertos") from the row itself, and move any photo they added from one shelf
 * to another from inside the viewer.
 *
 * Every shelf can grow: "Añadir fotos" opens the phone's library, and on Presets there is
 * also "Subir archivo", which opens the file picker so a .cube or .xmp can be added without
 * it having to be in Photos.
 */
export default function GalleryScreen() {
  const shelves = useShelvesStore((s) => s.shelves);
  const category = useShelvesStore((s) => s.category);
  const setCategory = useShelvesStore((s) => s.setCategory);
  const frames = useCategoryFrames(category);
  const all = useAllFrames();
  const shelfOf = useShelfOf();
  const presets = usePresetsStore((s) => s.files);
  const removePreset = usePresetsStore((s) => s.remove);
  const { state, add } = useAddPhotos();
  const { state: productState, pick } = useAddProductPhotos(category);
  const { state: presetState, upload, pickPhotos } = useUploadPreset();
  const refresh = useSharedArchiveStore((s) => s.refresh);
  const offline = useSharedArchiveStore((s) => s.offline);
  const [unlocking, setUnlocking] = useState(false);
  // The password kept on the phone is checked against the server on every upload, so the
  // button says what it is doing and an upload with no connection is refused out loud
  // instead of quietly going ahead on a password nobody confirmed.
  const [verifying, setVerifying] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [editingShelves, setEditingShelves] = useState(false);
  const [openPreset, setOpenPreset] = useState<PresetFile | null>(null);
  // The add that was tapped before the password was asked for, so it can carry on by itself
  // once the password is saved — the person asked to add a photo, not to save a password.
  const afterUnlock = useRef<(() => void) | null>(null);

  // Every visit to the gallery pulls the shared shelf, so a photo added from another
  // phone (or the web) is there without anyone restarting the app.
  useEffect(() => {
    refresh();
  }, [refresh]);

  const shelf = shelves.find((entry) => entry.id === category) ?? shelves[0];

  // The archive password guards every shelf, not only Portrait: adding a photograph, adding
  // a product shot, opening a preset from the library and uploading a preset file all ask
  // for it, so nobody with the phone in their hand can put anything into the gallery. The
  // password is kept once it is accepted, so the owner types it a single time.
  const protectedRun = (action: () => void) => {
    Presets.System.selection();
    setUnverified(false);
    if (!useSharedArchiveStore.getState().key) {
      afterUnlock.current = action;
      setUnlocking(true);
      return;
    }
    // A kept password is worth nothing until the server has confirmed it again: the owner
    // may have changed it, and this phone would otherwise keep uploading under an old one.
    setVerifying(true);
    useSharedArchiveStore.getState().verifyKey().then((result) => {
      setVerifying(false);
      if (result === 'ok') {
        action();
        return;
      }
      if (result === 'offline') {
        setUnverified(true);
        Presets.System.notificationWarning();
        return;
      }
      afterUnlock.current = action;
      setUnlocking(true);
    });
  };

  const addToShelf = () => {
    if (category === 'presets') {
      pickPhotos();
      return;
    }
    if (category === 'portrait') {
      add();
      return;
    }
    pick();
  };

  const onAdd = () => protectedRun(addToShelf);

  const onUploadPreset = () => protectedRun(upload);

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const counts: Record<string, number> = {};
  for (const frame of all) {
    const id = shelfOf(frame);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  // Presets counts files, not frames: a .cube has no picture to open as a frame.
  counts.presets = presets.length;

  const adding =
    verifying ||
    (category === 'portrait'
      ? state === 'adding'
      : category === 'presets'
        ? presetState === 'picking'
        : productState === 'adding');

  const otherPresets = category === 'presets' ? presets.filter((file) => !isImage(file)) : [];
  const showArchiveButton = category === 'portrait' || category === 'product';

  const askRemovePreset = (file: PresetFile) => {
    confirmDelete({
      title: '¿Quitar este preset?',
      message: 'Solo se quita de la app. El archivo original sigue en tu teléfono.',
      confirmLabel: 'Quitar',
      onConfirm: () => {
        setOpenPreset(null);
        removePreset(file.id);
      },
    });
  };

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} tintColor="#9A9A9E" />
        }
        contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-28 gap-6">
        <View className="flex-row items-end justify-between gap-3 pt-2">
          <View className="flex-1 gap-1.5">
            <Text
              className="font-display text-[32px] tracking-tight text-foreground"
              accessibilityRole="header">
              Galería
            </Text>
            <Text className="text-[14px] text-muted">
              {shelf.builtIn ? `Pairo · ${shelf.label.toLowerCase()}` : shelf.label}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Añadir fotos"
            isDisabled={adding}
            onPress={onAdd}
            className="rounded-full border border-border bg-surface px-4 py-2.5">
            <Text className="font-ui text-[14px] text-foreground">
              {verifying ? 'Comprobando…' : adding ? 'Añadiendo…' : '＋ Añadir fotos'}
            </Text>
          </Pressable>
        </View>

        <GalleryCategories
          shelves={shelves}
          value={category}
          onChange={setCategory}
          onEdit={() => setEditingShelves(true)}
          counts={counts}
        />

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
        {unverified ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Sin conexión: la contraseña no se pudo comprobar, así que no se subió nada.
            Inténtalo cuando vuelvas a tener señal.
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

        {frames.length > 0 ? (
          <View className="gap-8">
            {frames.map((frame, index) => (
              <Animated.View key={frame.id} entering={enterStaggered(index)}>
                <FrameCard frame={frame} index={index} category={category} />
              </Animated.View>
            ))}
          </View>
        ) : null}

        {frames.length === 0 && category !== 'presets' ? (
          <Card>
            <Text className="text-base text-foreground">Aquí todavía no hay nada.</Text>
            <Text className="text-[13px] leading-relaxed text-muted">
              Toca «Añadir fotos» y elige de tu biblioteca. Se quedan en este teléfono.
            </Text>
          </Card>
        ) : null}

        {category === 'presets' ? (
          <View className="gap-6">
            {otherPresets.length > 0 ? (
              <Card list>
                {otherPresets.map((file) => (
                  <View key={file.id} className="flex-row items-center gap-3 py-3">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir ${file.name}`}
                      onPress={() => setOpenPreset(file)}
                      className="flex-1 gap-0.5">
                      <Text className="text-base text-foreground" numberOfLines={1}>
                        {file.name}
                      </Text>
                      <Text className="font-mono text-[11px] text-muted" numberOfLines={1}>
                        {file.mime || 'archivo'}
                      </Text>
                    </Pressable>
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
              isDisabled={presetState === 'picking' || verifying}
              onPress={onUploadPreset}
              className="flex-row items-center justify-center gap-2 rounded-xl bg-accent py-3.5">
              <Text className="font-ui text-[15px] text-accent-foreground">
                {verifying
                  ? 'Comprobando…'
                  : presetState === 'picking'
                    ? 'Abriendo archivos…'
                    : '＋ Subir archivo'}
              </Text>
            </Pressable>

            <Text className="text-center text-[12px] leading-relaxed text-muted">
              Los archivos se copian a la app: aunque borres el original, siguen aquí.
            </Text>
          </View>
        ) : null}

        {showArchiveButton && frames.length > 0 ? (
          <Text className="text-center text-[12px] leading-relaxed text-muted">
            Toca una foto para verla entera, descargarla o moverla a otra categoría.
          </Text>
        ) : null}

        <Text className="py-1 text-center font-mono text-[11px] tracking-[0.2em] text-muted">
          {'\\ ∵ /'}
        </Text>
      </Animated.ScrollView>

      {/* The list runs edge to edge under Android's status bar, so a scrolled print passed
          behind the clock and the two collided. This band is the paper's own tone, exactly
          the height of the status bar (`pt-safe`): over the empty background at rest it is
          invisible, and once a photograph slides up it goes under the paper instead of
          fighting with the clock. It stops at the status bar, so it never covers the title. */}
      <View className="absolute inset-x-0 top-0 bg-background pt-safe" pointerEvents="none" />

      <UnlockSheet
        visible={unlocking}
        onClose={() => {
          setUnlocking(false);
          // A password just saved is worth acting on straight away: the person tapped
          // "Añadir fotos" or "Subir archivo", not "guardar la contraseña". It waits for the
          // sheet's own closing animation: iOS refuses to present the photo picker on top
          // of a modal that is still dismissing, and the picker then never appears at all.
          // Nothing runs when the sheet was cancelled or the password was refused — the
          // picker must never open on a password the server has not accepted.
          const pending = afterUnlock.current;
          afterUnlock.current = null;
          if (pending && useSharedArchiveStore.getState().key) setTimeout(pending, 400);
        }}
      />

      <ShelvesSheet visible={editingShelves} onClose={() => setEditingShelves(false)} />

      <PresetDetailSheet
        file={openPreset}
        shelfLabel={shelf.label}
        onClose={() => setOpenPreset(null)}
        onRemove={askRemovePreset}
      />
    </View>
  );
}
