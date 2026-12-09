import '@/global.css';

import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { HeroUINativeProvider } from 'heroui-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Newly } from '@newly/sdk-react-native';

import { ThemeSwitchHost } from '@/components/theme-switch-host';
import { BootCover } from '@/features/boot/components/boot-cover';
import { hideExpoDeveloperUi } from '@/lib/dev-menu';
import generatedAnalytics from '@/lib/newly-analytics.json';

type NewlyAnalyticsExtra = {
  newlyAnalyticsEnabled?: unknown;
  newlyAnalyticsSamplingRate?: unknown;
  newlyApiUrl?: unknown;
  newlyIngestKey?: unknown;
};

// Newly writes this project's own analytics settings into src/lib/newly-analytics.json,
// which ships empty. They are deliberately NOT in app.json `expo.extra`: everything under
// `extra` is a native input, so a per-project value there gives the project its own
// fingerprint and costs it a full native build instead of the shared pre-built shell.
const generated = generatedAnalytics as {
  ingestKey?: string;
  apiUrl?: string;
  enabled?: boolean;
  samplingRate?: number | null;
};
const analyticsExtra = (Constants.expoConfig?.extra ?? {}) as NewlyAnalyticsExtra;
const analytics = generated.ingestKey
  ? {
      ingestKey: generated.ingestKey,
      apiUrl: generated.apiUrl,
      enabled: generated.enabled,
      sampling: generated.samplingRate,
    }
  : {
      ingestKey: analyticsExtra.newlyIngestKey,
      apiUrl: analyticsExtra.newlyApiUrl,
      enabled: analyticsExtra.newlyAnalyticsEnabled,
      sampling: analyticsExtra.newlyAnalyticsSamplingRate,
    };

const newlyIngestKey = typeof analytics.ingestKey === 'string' ? analytics.ingestKey : '';
const newlyApiUrl = typeof analytics.apiUrl === 'string' ? analytics.apiUrl : '';
const newlyAnalyticsSampling = typeof analytics.sampling === 'number' ? analytics.sampling : undefined;

hideExpoDeveloperUi();

// Hold the native launch screen (the archive's mark on ink) until the fonts are ready and
// the boot cover is mounted underneath it, so the two are never seen as separate pictures.
SplashScreen.preventAutoHideAsync().catch(() => {});

if (analytics.enabled !== false && newlyIngestKey && newlyApiUrl) {
  Newly.init({
    ingestKey: newlyIngestKey,
    apiUrl: newlyApiUrl,
    sampling: newlyAnalyticsSampling,
  });
}

// The archive's own two faces, loaded at runtime so the masthead is Inter Tight and the
// UI is Plus Jakarta Sans on both platforms — the same pairing the web app uses.
// Family names carry no hyphen: a hyphen inside a font token in global.css is read as a
// minus sign by the style compiler, which then looks for a variable called `InterTight`.
const fonts = {
  InterTight: require('../../assets/fonts/InterTight-600.ttf'),
  InterTightRegular: require('../../assets/fonts/InterTight-500.ttf'),
  PlusJakarta: require('../../assets/fonts/PlusJakarta-400.ttf'),
  PlusJakartaMedium: require('../../assets/fonts/PlusJakarta-500.ttf'),
  JetBrainsMono: require('../../assets/fonts/JetBrainsMono-400.ttf'),
};

// Misfit Gang is dark only: the archive is a darkroom, and the tokens carry the same
// achromatic values in both variants (see design/DESIGN.md). Navigation chrome always
// takes the dark palette, whatever the system setting, so the app never flashes white.
const archiveTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0A0908',
    card: '#0A0908',
    text: '#F6F6F5',
    border: 'rgba(255,255,255,0.10)',
    primary: '#F6F6F5',
  },
};

export default function RootLayout() {
  const [loaded] = useFonts(fonts);
  const [booted, setBooted] = useState(false);
  const colorScheme = useColorScheme();

  // The native splash holds the app's mark until the fonts are in and the cover below is
  // mounted, so the handover is the same picture in the same place — no white flash, no
  // jump from one logo to another.
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <ThemeProvider value={colorScheme === 'light' ? archiveTheme : archiveTheme}>
            <ThemeSwitchHost>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: '#0A0908' },
                  animation: 'fade',
                }}>
                <Stack.Screen name="(tabs)" />
                {/* The viewer: transparent, not animated by the router — the photograph
                    lifts off the sheet under its own motion instead. */}
                <Stack.Screen
                  name="frame/[index]"
                  options={{
                    animation: 'none',
                    presentation: 'transparentModal',
                    contentStyle: { backgroundColor: 'transparent' },
                  }}
                />
              </Stack>
              {/* Cold start only: the cover lives above the router and is unmounted for
                  good once it has faded, so navigation never sees it again. */}
              {booted ? null : <BootCover onDone={() => setBooted(true)} />}
            </ThemeSwitchHost>
          </ThemeProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
