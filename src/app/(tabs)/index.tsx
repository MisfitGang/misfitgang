import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { archive, archiveCover } from '@/features/archive/data/frames';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';
import { ContactStrip } from '@/features/archive/components/contact-strip';
import { Grain } from '@/features/archive/components/grain';
import { Mark } from '@/features/archive/components/mark';
import { PrimaryButton } from '@/features/archive/components/primary-button';
import { useArchiveStore } from '@/features/archive/store/archive-store';
import { useSharedArchiveStore } from '@/features/archive/store/shared-archive-store';
import { imageFade } from '@/lib/motion';

/**
 * Archivo — the thesis screen. It opens on the cover, grainy and full-bleed, and the
 * masthead rises out of it over the foot of the image. Everything below the fold is
 * the contact sheet, so the first thing anyone sees is a photograph, not a header.
 *
 * The name and the closing label come from the archive store, not the published data, so
 * whatever the person renamed them to is what this screen shows on every launch.
 */
export default function ArchiveScreen() {
  const name = useArchiveStore((s) => s.name);
  const label = useArchiveStore((s) => s.label);
  const frames = useArchiveFrames();
  const refresh = useSharedArchiveStore((s) => s.refresh);

  // The contact sheet and its tally cover the whole archive, so this screen pulls the
  // shared shelf too: a photograph added from another phone (or from the web) is counted
  // the first time the archive is opened, not only after a visit to the gallery.
  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-safe-offset-28">
        <View className="h-[520px] w-full overflow-hidden bg-background">
          <Image
            source={archiveCover}
            contentFit="cover"
            transition={imageFade}
            style={{ width: '100%', height: '100%' }}
            contentPosition="top"
          />
          <Grain opacity={0.5} />
          <LinearGradient
            colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.55)', '#0A0908']}
            locations={[0.2, 0.68, 1]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '58%' }}
          />
          <View className="absolute inset-x-0 bottom-0 gap-3 px-5 pb-6">
            <Mark />
            {/* The masthead opens the editor: it is the archive's own name, so tapping it
                is the shortest way to change it. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar nombre y etiqueta del archivo"
              onPress={() => router.navigate('/editar')}>
              <Text
                className="font-display text-[46px] leading-none tracking-tight text-foreground"
                accessibilityRole="header">
                {name}
              </Text>
            </Pressable>
            <Text className="text-[15px] text-muted">
              {archive.author} · {archive.kind} ({frames.length})
            </Text>
            <View className="mt-3 flex-row gap-2.5">
              <PrimaryButton label="Ver galería →" onPress={() => router.navigate('/galeria')} />
              <PrimaryButton label="Info" variant="ghost" onPress={() => router.navigate('/info')} />
            </View>
          </View>
        </View>

        <View className="gap-8 px-5 pt-8">
          <ContactStrip />
          <Text className="text-[15px] leading-relaxed text-muted">
            {archive.statement}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar nombre y etiqueta del archivo"
            onPress={() => router.navigate('/editar')}
            className="self-start">
            <Text className="font-mono text-[11px] text-muted">{label}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
