import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Image } from '@/components/image';
import { archive, archiveCover, frames } from '@/features/archive/data/frames';
import { ContactStrip } from '@/features/archive/components/contact-strip';
import { Grain } from '@/features/archive/components/grain';
import { Mark } from '@/features/archive/components/mark';
import { PrimaryButton } from '@/features/archive/components/primary-button';
import { imageFade } from '@/lib/motion';

/**
 * Archivo — the thesis screen. It opens on the cover, grainy and full-bleed, and the
 * masthead rises out of it over the foot of the image. Everything below the fold is
 * the contact sheet, so the first thing anyone sees is a photograph, not a header.
 */
export default function ArchiveScreen() {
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
            <Text
              className="font-display text-[46px] leading-none tracking-tight text-foreground"
              accessibilityRole="header">
              {archive.name}
            </Text>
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
          <Text className="font-mono text-[11px] text-muted">{archive.archiveLabel}</Text>
        </View>
      </ScrollView>
    </View>
  );
}
