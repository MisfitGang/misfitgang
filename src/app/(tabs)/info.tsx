import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { useAuth } from '@/contexts/auth-context';
import { archive } from '@/features/archive/data/frames';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';
import { Grain } from '@/features/archive/components/grain';
import { Mark } from '@/features/archive/components/mark';
import { useArchiveStore } from '@/features/archive/store/archive-store';

/**
 * Info — the statement, framed. It is deliberately a card rather than a list: this is
 * Pairo talking, not a record sheet, so the text is set large and centred under the
 * archive's mark and closed by it. The share controls live here too, because a link to
 * an archive is something you send from the page that introduces it.
 */
export default function InfoScreen() {
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();
  const name = useArchiveStore((s) => s.name);
  const label = useArchiveStore((s) => s.label);
  const frames = useArchiveFrames();

  const copy = async () => {
    await Clipboard.setStringAsync(archive.shareUrl);
    Presets.System.notificationSuccess();
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const share = async () => {
    Presets.System.selection();
    await Share.share({ message: `${name} · ${archive.author} — ${archive.shareUrl}` });
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-28 gap-6">
      <View className="gap-1.5 pt-2">
        <Text
          className="font-display text-[32px] tracking-tight text-foreground"
          accessibilityRole="header">
          Info
        </Text>
        <Text className="text-[14px] text-muted">
          {name} · {archive.author}
        </Text>
      </View>

      <View className="overflow-hidden rounded-3xl border border-border bg-surface">
        <Grain opacity={0.4} />
        <View className="gap-8 p-7">
          <Mark className="text-center" />

          <Text className="text-center text-[17px] leading-relaxed text-foreground">
            {archive.statement}
          </Text>

          <Mark className="text-center" />

          <View className="gap-5 border-t border-border pt-6">
            <View className="gap-1">
              <Text className="text-[13px] text-muted">Redes sociales</Text>
              <Text className="text-[15px] text-foreground">{archive.social}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar nombre y etiqueta del archivo"
              onPress={() => router.navigate('/editar')}
              className="flex-row items-center justify-between gap-1">
              <View className="flex-1 gap-1">
                <Text className="text-[13px] text-muted">Archivo</Text>
                <Text className="text-[15px] text-foreground">{label}</Text>
              </View>
              <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">EDITAR</Text>
            </Pressable>
            <View className="gap-1">
              <Text className="text-[13px] text-muted">Fotografías</Text>
              <Text className="text-[15px] text-foreground">{frames.length}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cuenta"
              onPress={() => router.navigate('/cuenta')}
              className="flex-row items-center justify-between gap-1">
              <View className="flex-1 gap-1">
                <Text className="text-[13px] text-muted">Cuenta</Text>
                <Text numberOfLines={1} className="text-[15px] text-foreground">
                  {user?.email ?? 'Sin cuenta'}
                </Text>
              </View>
              <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">ABRIR</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View className="gap-3">
        <Text className="text-[13px] text-muted">Enlace directo a la galería de Pairo</Text>

        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-surface p-2">
          <Text numberOfLines={1} className="flex-1 px-2 font-mono text-[12px] text-foreground">
            {archive.shareUrl.replace('https://', '')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copied ? 'Copiado' : 'Copiar enlace'}
            onPress={copy}
            className="flex-row items-center gap-2 rounded-xl bg-accent px-4 py-2.5">
            <SymbolView
              name={copied ? 'checkmark' : 'doc.on.doc'}
              size={13}
              tintColor="#0A0908"
            />
            <Text className="text-[14px] font-ui text-accent-foreground">
              {copied ? 'Copiado' : 'Copiar'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar enlace"
          onPress={share}
          className="flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface-secondary py-3.5">
          <SymbolView name="square.and.arrow.up" size={15} tintColor="#F6F6F5" />
          <Text className="text-[15px] font-ui text-foreground">Enviar enlace</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
