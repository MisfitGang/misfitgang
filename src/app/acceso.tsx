import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Text, View } from 'react-native';

import { archive, archiveCover } from '@/features/archive/data/frames';
import { Grain } from '@/features/archive/components/grain';
import { Mark } from '@/features/archive/components/mark';
import { AuthForm } from '@/features/auth/components/auth-form';

/**
 * The way into the archive. The cover is the same photograph the app opens on, so the
 * first thing anyone sees is still the work; the account sits beneath it as the door,
 * not as a welcome screen. Signing in is what makes the roll follow the person from one
 * phone to the next.
 */
export default function AccessScreen() {
  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="pb-safe-offset-4"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="h-[300px] w-full overflow-hidden bg-background">
        <Image source={archiveCover} contentFit="cover" contentPosition="top" style={{ flex: 1 }} />
        <Grain opacity={0.5} />
        <LinearGradient
          colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.6)', '#0A0908']}
          locations={[0.15, 0.65, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' }}
        />
        <View className="absolute inset-x-0 bottom-0 gap-2 px-5 pb-6">
          <Mark />
          <Text
            className="font-display text-[40px] leading-none tracking-tight text-foreground"
            accessibilityRole="header">
            {archive.name}
          </Text>
          <Text className="font-mono text-[11px] tracking-[0.16em] text-muted">
            {archive.author.toUpperCase()} · ARCHIVO FOTOGRÁFICO
          </Text>
        </View>
      </View>

      <View className="gap-6 px-5 pt-7">
        <Text className="text-[14px] leading-relaxed text-muted">
          Tus fotografías, en tus teléfonos. Entra con tu correo y el archivo te sigue.
        </Text>
        <AuthForm />
      </View>
    </KeyboardAwareScrollView>
  );
}
