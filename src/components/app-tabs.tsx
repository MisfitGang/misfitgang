import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useThemeColor } from 'heroui-native';

export default function AppTabs() {
  // Selected tab tint is the archive's paper white (its accent token), never iOS blue.
  const accent = useThemeColor('accent');
  // Android draws a filled pill behind the selected tab. Tinted with the accent it becomes
  // a white pill with a white icon on it — an empty hole in the bar — so the pill takes the
  // surface tone and the near-white icon sits on it legibly.
  const surface = useThemeColor('surface');

  // The archive's three sections, each with its own symbol. Every Trigger carries
  // `disableAutomaticContentInsets` — without it expo-router adds a second native inset
  // on top of the screens' safe-area classes and every screen is padded twice.
  return (
    <NativeTabs
      backgroundColor="#0A0908"
      tintColor={accent}
      indicatorColor={surface}
      blurEffect="systemChromeMaterialDark">
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Archivo</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="rectangle.stack.fill" md="photo_library" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="galeria" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Galería</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="grid_view" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="info" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Info</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="info.circle" md="info" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
