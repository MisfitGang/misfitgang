import { ImageBackground, View } from 'react-native';

const grainTile = require('@/assets/images/grain.png') as number;

type GrainProps = {
  /** 0–1. The cover sits under 0.5; the viewer chrome at 0.3. */
  opacity?: number;
};

/** RN's own ImageBackground is the one component that tiles natively on both iOS and
 *  Android (expo-image does not).
 *
 * The darkroom texture: a small stochastic speckle tile repeated over a surface at
 * low opacity. Purely decorative (pointerEvents none), so it never intercepts a tap.
 * This is the one texture the whole app shares — it is what makes the matte black
 * read as printed matter rather than as an empty dark theme.
 */
export function Grain({ opacity = 0.35 }: GrainProps) {
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden" style={{ opacity }}>
      <ImageBackground
        source={grainTile}
        resizeMode="repeat"
        style={{ flex: 1 }}
        imageStyle={{ opacity: 1 }}
      />
    </View>
  );
}
