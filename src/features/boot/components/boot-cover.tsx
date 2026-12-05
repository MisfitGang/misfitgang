import { useEvent } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet } from 'react-native';

const bootClip = require('@/assets/boot/mg-boot.mp4') as number;

// The clip is 4.96 s. If the player never reports its end (a slow decoder, a dropped
// frame), the cover still lifts on its own rather than stranding the person on black.
const HANDOVER_FALLBACK_MS = 6500;

// Held in module scope on purpose: the root layout mounts once per launch, but a Fast
// Refresh remounts it, and the mark's ignition is a cold-start moment — replaying it every
// time the code changes would be noise while we work.
let bootPlayedThisLaunch = false;

/**
 * The loading page the owner filmed: the archive's mark igniting out of black, on a loop of
 * nothing but its own light. It plays once over the app as it starts, then lifts away to
 * uncover Archivo. A tap skips it.
 *
 * It is a native modal, not a styled view: on Android the tab bar is a native surface that
 * composites above the JS tree, so an overlay inside the app lets taps through to it (a tap
 * during the clip once landed on the Info tab). A modal is its own window and sits above
 * everything the app draws.
 */
export function BootCover() {
  const [visible, setVisible] = useState(!bootPlayedThisLaunch);
  const opacity = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);

  const player = useVideoPlayer(visible ? bootClip : null, (instance) => {
    instance.loop = false;
    instance.muted = true;
    instance.play();
  });

  const { status } = useEvent(player, 'statusChange', { status: player.status });

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 520,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      bootPlayedThisLaunch = true;
    });
  };

  // The OS splash holds the same mark on black, so it is handed over only once the clip's
  // own first frame is on screen — otherwise the two swap on a visible seam.
  useEffect(() => {
    if (!visible) return;
    if (status === 'readyToPlay' || status === 'error') SplashScreen.hideAsync();
  }, [status, visible]);

  useEffect(() => {
    if (!visible) return;
    const handover = setTimeout(leave, HANDOVER_FALLBACK_MS);
    return () => clearTimeout(handover);
  }, [visible]);

  useEffect(() => {
    if (!player) return;
    const subscription = player.addListener('playToEnd', leave);
    return () => subscription.remove();
  }, [player]);

  if (!visible) return null;

  return (
    <Modal
      visible
      transparent={false}
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      presentationStyle="overFullScreen">
      <Animated.View style={[styles.cover, { opacity }]}>
        <VideoView
          player={player}
          nativeControls={false}
          contentFit="contain"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        {/* The skip zone is a sibling ABOVE the video surface: on Android the player's own
            surface swallows touches meant for a wrapper. */}
        <Pressable
          accessibilityLabel="Saltar la presentación"
          onPress={leave}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  cover: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
