import '@/global.css';

import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Newly } from '@newly/sdk-react-native';

import { AuthGate } from '@/contexts/auth-gate';
import { AuthProvider } from '@/contexts/auth-context';
import { ThemeSwitchHost } from '@/components/theme-switch-host';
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
  const colorScheme = useColorScheme();

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <ThemeProvider value={colorScheme === 'light' ? archiveTheme : archiveTheme}>
            <AuthProvider>
              <ThemeSwitchHost>
                <StatusBar style="light" />
                <AuthGate>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: '#0A0908' },
                      animation: 'fade',
                    }}>
                    <Stack.Screen name="(tabs)" />
                    {/* The viewer: transparent, not animated by the router — the
                        photograph lifts off the sheet under its own motion instead. */}
                    <Stack.Screen
                      name="frame/[index]"
                      options={{
                        animation: 'none',
                        presentation: 'transparentModal',
                        contentStyle: { backgroundColor: 'transparent' },
                      }}
                    />
                  </Stack>
                </AuthGate>
              </ThemeSwitchHost>
            </AuthProvider>
          </ThemeProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
