import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Linking, ScrollView, Share, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Pressable } from '@/components/pressable';
import { Image } from '@/components/image';
import {
  archive,
  archivePortrait,
  archivePortraitAspect,
} from '@/features/archive/data/frames';
import { useArchiveFrames } from '@/features/archive/lib/archive-frames';
import { Grain } from '@/features/archive/components/grain';
import { Mark } from '@/features/archive/components/mark';
import { useArchiveStore } from '@/features/archive/store/archive-store';
import { imageFade } from '@/lib/motion';

/**
 * Info — the statement, framed. It is deliberately a card rather than a list: this is
 * Pairo talking, not a record sheet, so the text is set large and centred under the
 * archive's mark and closed by it. The share controls live here too, because a link to
 * an archive is something you send from the page that introduces it.
 */
export default function InfoScreen() {
  const [copied, setCopied] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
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

  // A mailto link is the one address the phone always answers: it opens whichever mail
  // app the person already uses, with the archive in the subject.
  const write = async () => {
    Presets.System.selection();
    const url = `mailto:${archive.contactEmail}?subject=${encodeURIComponent('Misfit Gang')}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) await Linking.openURL(url);
  };

  const copyEmail = async () => {
    await Clipboard.setStringAsync(archive.contactEmail);
    Presets.System.notificationSuccess();
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2200);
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

      {/* Pairo's own portrait, in his own words. The statement is set into the picture
          itself, so it is shown rather than retyped underneath — the photograph is the
          page, the way the cover is on Archivo. */}
      <View
        className="overflow-hidden rounded-3xl border border-border bg-surface"
        style={{ aspectRatio: archivePortraitAspect }}>
        <Image
          source={archivePortrait}
          contentFit="cover"
          transition={imageFade}
          style={{ width: '100%', height: '100%' }}
          accessibilityLabel="Pairo, fotógrafo y artista, con su declaración sobre Misfit Gang"
        />
        <Grain opacity={0.2} />
      </View>

      <View className="overflow-hidden rounded-3xl border border-border bg-surface">
        <Grain opacity={0.4} />
        <View className="gap-8 p-7">
          <Mark className="text-center" />

          <View className="gap-5 border-t border-border pt-6">
            <View className="gap-2">
              <Text className="text-[13px] text-muted">Redes sociales</Text>
              {archive.socials.map((social) => (
                <Pressable
                  key={social.url}
                  accessibilityRole="link"
                  accessibilityLabel={`Abrir ${social.label} de ${social.handle}`}
                  onPress={async () => {
                    Presets.System.selection();
                    const supported = await Linking.canOpenURL(social.url);
                    if (supported) await Linking.openURL(social.url);
                  }}
                  className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary px-4 py-3">
                  <View className="gap-0.5">
                    <Text className="text-[15px] text-foreground">{social.label}</Text>
                    <Text className="font-mono text-[11px] text-muted">@{social.handle}</Text>
                  </View>
                  {/* A text glyph: SymbolView draws nothing on Android. */}
                  <Text className="text-[13px] text-muted">↗</Text>
                </Pressable>
              ))}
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
          </View>
        </View>
      </View>

      {/* Contacto: the address is shown, and the same row opens Mail with the archive's
          subject already in it, so writing takes one tap rather than a copy and a paste. */}
      <View className="gap-3">
        <Text className="text-[13px] text-muted">Contacto</Text>

        <View className="overflow-hidden rounded-2xl border border-border bg-surface">
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Escribir a ${archive.contactEmail}`}
            onPress={write}
            className="flex-row items-center justify-between gap-3 px-4 py-4">
            <View className="flex-1 gap-1">
              <Text className="text-[13px] text-muted">Escríbeme</Text>
              <Text className="font-ui text-[15px] text-foreground">{archive.contactEmail}</Text>
            </View>
            <Text className="font-mono text-[10px] tracking-[0.14em] text-muted">ESCRIBIR</Text>
          </Pressable>
          <View className="h-px bg-border" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copiar correo"
            onPress={copyEmail}
            className="flex-row items-center justify-between gap-3 px-4 py-3.5">
            <Text className="text-[14px] text-foreground">
              {emailCopied ? 'Correo copiado' : 'Copiar correo'}
            </Text>
            <Text className="text-[13px] text-muted">{emailCopied ? '✓' : '⧉'}</Text>
          </Pressable>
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
