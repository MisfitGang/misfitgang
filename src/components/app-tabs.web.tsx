import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, Text, View } from 'react-native';

/**
 * The web stand-in for the native tab bar (native Liquid Glass has no web twin). Same
 * three destinations, as a mono-labelled strip floating over the archive.
 */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Archivo</TabButton>
          </TabTrigger>
          <TabTrigger name="galeria" href="/galeria" asChild>
            <TabButton>Galería</TabButton>
          </TabTrigger>
          <TabTrigger name="info" href="/info" asChild>
            <TabButton>Info</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable {...props} className="rounded-lg px-4 py-2 active:opacity-70">
      <Text
        className={
          isFocused
            ? 'font-mono text-[11px] tracking-[0.18em] text-foreground'
            : 'font-mono text-[11px] tracking-[0.18em] text-muted'
        }>
        {children}
      </Text>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} className="absolute bottom-4 w-full flex-row items-center justify-center px-4">
      <View className="w-full max-w-md flex-row items-center justify-center gap-1 rounded-full border border-border bg-background/90 px-2 py-1.5">
        {props.children}
      </View>
    </View>
  );
}
