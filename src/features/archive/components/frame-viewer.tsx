import { SymbolView } from 'expo-symbols';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';
import { scheduleOnRN } from 'react-native-worklets';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { Grain } from '@/features/archive/components/grain';
import type { Frame } from '@/features/archive/data/frames';
import {
  isAddedProductFrame,
  isPresetFrame,
  isUploadedFrame,
  presetIdOf,
  productIdOf,
  sharedPhotoIdOf,
  useShelfOf,
} from '@/features/archive/lib/archive-frames';
import { type DownloadState, useDownloadFrame } from '@/features/archive/hooks/use-download-frame';
import { useRemovePhoto } from '@/features/archive/hooks/use-remove-photo';
import { MoveSheet } from '@/features/archive/components/move-sheet';
import { usePlacementStore } from '@/features/archive/store/placement-store';
import { usePresetsStore } from '@/features/archive/store/presets-store';
import { useProductStore } from '@/features/archive/store/product-store';
import { useShareFrame } from '@/features/archive/hooks/use-share-frame';
import { useLiftTransition } from '@/features/archive/hooks/use-lift-transition';
import { confirmDelete } from '@/lib/confirm';
import { imageFade, springs, timing } from '@/lib/motion';

/**
 * The viewer. A photograph arrives by lifting off the sheet it was tapped on and lands
 * full size at its own proportions; swipe sideways to walk the archive, swipe down to
 * put it back. The counter, title and download control wait for the picture to settle,
 * so the photograph lands alone.
 */
function downloadLabel(state: DownloadState): string {
  if (state === 'saving') return 'Guardando…';
  if (state === 'saved') return 'Descargada ✓';
  return 'Descargar foto';
}

export function FrameViewer({
  frames,
  index: initial,
}: {
  frames: Frame[];
  index: number;
}) {
  const { remove: removePhoto } = useRemovePhoto();
  const removePreset = usePresetsStore((s) => s.remove);
  const removeProductPhoto = useProductStore((s) => s.remove);
  const place = usePlacementStore((s) => s.place);
  const shelfOf = useShelfOf();
  const [moving, setMoving] = useState(false);
  const [index, setIndex] = useState(initial);
  // A photo can be removed from under the viewer (by its own QUITAR, or by an upload
  // list change); fall back to the last frame rather than reading undefined.
  const frame = frames[index] ?? frames[frames.length - 1];
  const { state: downloadState, download } = useDownloadFrame(frame);
  const { state: shareState, share: sharePhoto } = useShareFrame(frame);

  const { destination, progress, backdrop, chrome, lifted, origin } = useLiftTransition(
    frame.aspect,
  );

  // 1 = the photograph is held up. Swiping a sideways frame out drops it to 0, swaps
  // the picture, and brings the next one up — the print changes hands, not the page.
  const hold = useSharedValue(1);
  // How far the photograph has been pulled down, so a slow drag follows the finger
  // instead of waiting for the release to decide anything.
  const drag = useSharedValue(0);

  // Only the frame that was tapped travels; the frames swiped to after it are already
  // held up, so they land in place and just change hands.
  const start = index === initial ? (origin ?? destination) : destination;

  const goTo = (next: number) => {
    if (next < 0 || next >= frames.length || next === index) return;
    Presets.System.selection();
    hold.set(withTiming(0, { duration: 160, easing: timing.exit.easing }));
    setTimeout(() => {
      setIndex(next);
      hold.set(withSpring(1, springs.settle));
    }, 150);
  };

  const close = () => {
    progress.set(withTiming(0, { duration: 260, easing: timing.enter.easing }));
    backdrop.set(withTiming(0, { duration: 200 }));
    chrome.set(withTiming(0, { duration: 120 }));
    setTimeout(() => router.back(), 240);
  };

  // One pan for both directions. Two pans raced against each other never both got a
  // chance at the touch: whichever activated first swallowed it, and a slow downward
  // drag was the loser. A single gesture reads the direction on release instead.
  //
  // There is deliberately no tap-to-close gesture. A tap wrapped around the whole screen
  // also fires when a button inside it is tapped, so "Guardar en selección" would dismiss
  // the viewer instead of keeping the frame.
  const pan = Gesture.Pan()
    .onUpdate((e) => {
      'worklet';
      // A downward pull moves the print with the finger, so the gesture is felt while it
      // happens rather than only judged on release.
      if (Math.abs(e.translationY) > Math.abs(e.translationX)) {
        drag.set(Math.max(0, e.translationY));
      }
    })
    .onEnd((e) => {
      'worklet';
      const vertical = Math.abs(e.translationY) >= Math.abs(e.translationX);

      if (vertical) {
        // Either a deliberate pull or a quick throw puts the print back on the sheet.
        const thrown = e.translationY > 80 || (e.translationY > 24 && e.velocityY > 700);
        if (thrown) {
          scheduleOnRN(close);
          return;
        }
        drag.set(withSpring(0, springs.settle));
        return;
      }

      if (e.translationX < -60) scheduleOnRN(goTo, index + 1);
      else if (e.translationX > 60) scheduleOnRN(goTo, index - 1);
    });

  const photoStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const held = hold.get();
    const x = start.x + (destination.x - start.x) * p;
    const y = start.y + (destination.y - start.y) * p;
    const w = start.width + (destination.width - start.width) * p;
    const h = start.height + (destination.height - start.height) * p;
    const pulled = drag.get();
    return {
      left: x,
      top: y + pulled,
      width: w,
      height: h,
      opacity: held,
      borderRadius: 16 * (1 - p) + 2 * p,
      transform: [{ scale: (0.94 + 0.06 * held) * (1 - Math.min(pulled, 160) / 2400) }],
    };
  });

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  const chromeStyle = useAnimatedStyle(() => ({ opacity: chrome.get() }));

  return (
    <GestureDetector gesture={pan}>
      <View className="flex-1">
        <Animated.View style={backdropStyle} className="absolute inset-0 bg-background">
          <Grain opacity={0.3} />
        </Animated.View>

        <Animated.View style={photoStyle} className="absolute overflow-hidden bg-surface">
          <Image
            source={frame.source}
            contentFit="cover"
            transition={lifted ? imageFade : 0}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>

        <Animated.View style={chromeStyle} className="flex-1" pointerEvents="box-none">
          {/* A photograph is often pale at the top (a sky, a lit wall), and the close
              glyph and counter are the only way out of here — so the ink deepens under
              them rather than trusting the picture to stay dark. */}
          <LinearGradient
            colors={['rgba(10,9,8,0.85)', 'rgba(10,9,8,0)']}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 170 }}
            pointerEvents="none"
          />
          <View
            className="flex-row items-center justify-between px-5 pt-safe-offset-4"
            pointerEvents="box-none">
            <Pressable
              accessibilityLabel="Cerrar"
              onPress={close}
              className="size-11 items-center justify-center rounded-full border border-border bg-surface/80">
              <SymbolView name="xmark" size={15} tintColor="#F6F6F5" />
            </Pressable>
            <Text className="font-mono text-[12px] tracking-[0.14em] text-foreground/70">
              {frame.number} / {String(frames.length).padStart(2, '0')}
            </Text>
          </View>

          {/* A photograph can run as deep as the caption band, so the footer sits on its
              own ink rather than trusting the picture to be dark under white type. */}
          <LinearGradient
            colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.92)']}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 340 }}
            pointerEvents="none"
          />

          <View
            className="mt-auto gap-3 px-5 pb-safe-offset-4"
            pointerEvents="box-none">
            {/* Explicit line heights: Android's display face has taller ascenders than
                iOS's and, left to the default leading, the title and its subtitle closed
                over each other. */}
            <View className="gap-1">
              <Text
                numberOfLines={2}
                className="font-display text-[24px] leading-8 tracking-tight text-foreground">
                {frame.title}
              </Text>
              <Text className="text-[12px] leading-4 text-foreground/70">
                Pairo · Archivo fotográfico
              </Text>
            </View>

            {/* Downloading and sharing are the archive's two real actions, and they sit
                side by side: keep the picture, or send the picture. The glyphs are text,
                not SF Symbols: SymbolView draws nothing on Android and the button would
                read as a bare label. */}
            <View className="flex-row gap-3">
              <Pressable
                onPress={download}
                isDisabled={downloadState === 'saving' || downloadState === 'saved'}
                accessibilityRole="button"
                accessibilityLabel={
                  downloadState === 'saved' ? 'Fotografía descargada' : 'Descargar foto'
                }
                accessibilityState={{ disabled: downloadState === 'saving' || downloadState === 'saved' }}
                className={
                  downloadState === 'saved'
                    ? 'flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 opacity-90'
                    : 'flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5'
                }>
                <Text
                  numberOfLines={1}
                  className="shrink text-[15px] font-ui leading-5 text-accent-foreground">
                  {downloadLabel(downloadState)}
                </Text>
              </Pressable>

              <Pressable
                onPress={sharePhoto}
                isDisabled={shareState === 'sharing'}
                accessibilityRole="button"
                accessibilityLabel="Compartir foto"
                accessibilityState={{ disabled: shareState === 'sharing' }}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface/80 px-4 py-3.5">
                <Text numberOfLines={1} className="shrink text-[15px] font-ui leading-5 text-foreground">
                  {shareState === 'sharing' ? 'Preparando…' : 'Compartir foto'}
                </Text>
              </Pressable>
            </View>

            {shareState === 'unsupported' ? (
              <Text className="text-center text-[12px] text-muted">
                Este teléfono no puede compartir archivos.
              </Text>
            ) : null}
            {shareState === 'failed' ? (
              <Text className="text-center text-[12px] text-muted">
                No se pudo compartir. Inténtalo otra vez.
              </Text>
            ) : null}

            {downloadState === 'denied' ? (
              <Text className="text-center text-[12px] text-muted">
                Da permiso para guardar en tus fotos
              </Text>
            ) : null}
            {downloadState === 'failed' ? (
              <Text className="text-center text-[12px] text-muted">
                No se pudo guardar. Inténtalo otra vez.
              </Text>
            ) : null}

            {/* Moving is for the owner's own work: the nine published prints are the
                archive itself and stay on the shelf they define. Any photograph or preset
                the owner added can go to another shelf, including one they made. */}
            {isUploadedFrame(frame) || isAddedProductFrame(frame) || isPresetFrame(frame) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mover a otra categoría"
                onPress={() => setMoving(true)}
                className="items-center py-1">
                <Text className="font-mono text-[11px] tracking-[0.14em] text-foreground/70">
                  MOVER A OTRA CATEGORÍA
                </Text>
              </Pressable>
            ) : null}

            {/* Only a photograph the person added can be taken back out; the published
                nine are the archive itself and stay. */}
            {isUploadedFrame(frame) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quitar del archivo"
                onPress={() =>
                  confirmDelete({
                    title: '¿Quitar esta foto?',
                    message: 'Se borra del archivo y de la app. La copia que tengas en Fotos no se toca.',
                    confirmLabel: 'Quitar',
                    onConfirm: async () => {
                      const removed = await removePhoto(sharedPhotoIdOf(frame));
                      if (removed) router.back();
                    },
                  })
                }
                className="items-center py-1">
                <Text className="font-mono text-[11px] tracking-[0.14em] text-muted">
                  QUITAR DEL ARCHIVO
                </Text>
              </Pressable>
            ) : null}

            {isAddedProductFrame(frame) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quitar de producto"
                onPress={() =>
                  confirmDelete({
                    title: '¿Quitar esta foto?',
                    message: 'Solo se quita de la app. El original sigue en tu teléfono.',
                    confirmLabel: 'Quitar',
                    onConfirm: () => {
                      removeProductPhoto(productIdOf(frame));
                      router.back();
                    },
                  })
                }
                className="items-center py-1">
                <Text className="font-mono text-[11px] tracking-[0.14em] text-muted">
                  QUITAR DE PRODUCTO
                </Text>
              </Pressable>
            ) : null}

            {isPresetFrame(frame) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quitar de presets"
                onPress={() =>
                  confirmDelete({
                    title: '¿Quitar este preset?',
                    message: 'Solo se quita de la app. El archivo original sigue en tu teléfono.',
                    confirmLabel: 'Quitar',
                    onConfirm: () => {
                      removePreset(presetIdOf(frame));
                      router.back();
                    },
                  })
                }
                className="items-center py-1">
                <Text className="font-mono text-[11px] tracking-[0.14em] text-muted">
                  QUITAR DE PRESETS
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>

        <MoveSheet
          visible={moving}
          currentShelf={shelfOf(frame)}
          onMove={(shelfID) => {
            place(frame.id, shelfID);
            Presets.System.notificationSuccess();
            router.back();
          }}
          onClose={() => setMoving(false)}
        />
      </View>
    </GestureDetector>
  );
}
