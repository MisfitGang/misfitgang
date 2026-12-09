import { useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { FrameCard } from '@/features/archive/components/frame-card';
import { UnlockSheet } from '@/features/archive/components/unlock-sheet';
import { useAddPhotos } from '@/features/archive/hooks/use-add-photos';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';
import { enterStaggered } from '@/lib/motion';

/**
 * Galería — the archive at full width, one frame per row. The portraits keep their own
 * proportions here (no square crops) and the mono number annotates each one. It is also
 * where the archive grows: "Añadir fotos" opens the phone's own library and sends what
 * was chosen to the shared archive, so it lands on every phone that has the app.
 */
export default function GalleryScreen() {
  const frames = useArchiveFrames();
  const { state, add } = useAddPhotos();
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
    if (key) add();
    else setUnlocking(true);
  };

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={pullToRefresh}
            tintColor="#9A9A9E"
          />
        }
        contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6">
        <View className="flex-row items-end justify-between gap-3 pt-2">
          <View className="flex-1 gap-1.5">
            <Text
              className="font-display text-[32px] tracking-tight text-foreground"
              accessibilityRole="header">
              Galería
            </Text>
            <Text className="text-[14px] text-muted">Pairo · {frames.length} fotografías</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Añadir fotos"
            isDisabled={state === 'adding'}
            onPress={onAdd}
            className="rounded-full border border-border bg-surface px-4 py-2.5">
            <Text className="font-ui text-[14px] text-foreground">
              {state === 'adding' ? 'Añadiendo…' : '＋ Añadir fotos'}
            </Text>
          </Pressable>
        </View>

        {state === 'denied' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Da permiso a Misfit Gang para leer tus fotos desde Ajustes.
          </Text>
        ) : null}
        {state === 'failed' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            No se pudieron añadir. Inténtalo otra vez.
          </Text>
        ) : null}
        {state === 'locked' ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Esa contraseña no es la del archivo. Inténtalo otra vez.
          </Text>
        ) : null}
        {offline ? (
          <Text className="-mt-3 text-[12px] text-muted">
            Sin conexión: se ven las últimas fotos guardadas. Desliza para reintentar.
          </Text>
        ) : null}

        <View className="gap-8">
          {frames.map((frame, index) => (
            <Animated.View key={frame.id} entering={enterStaggered(index)}>
              <FrameCard frame={frame} index={index} />
            </Animated.View>
          ))}
        </View>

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
