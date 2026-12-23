import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { color } from '../../theme/tokens';

type Props = {
  /** Kept so existing screens can still pass a game accent. */
  accent?: string;
  /** Dial the dust down behind dense, text-heavy content. */
  intensity?: number;
};

/**
 * Flat room behind every screen, with a few still cream specks so large
 * empty areas do not read as a blank fill. No bloom, no colour, no motion.
 *
 * Rendered once per screen, statically — no animation, no per-frame cost.
 */
export function Backdrop({ intensity = 1 }: Props) {
  // Measure the space actually filled rather than trusting the window size:
  // an iOS home-screen web app reports a window shorter than the screen.
  const window = useWindowDimensions();
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const { width, height } = size;

  // Deterministic dust — a fixed seed keeps specks from jumping between renders.
  const specks = useMemo(() => {
    let seed = 0x2f6e2b1;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    return Array.from({ length: 12 }, () => ({
      x: random(),
      y: random(),
      r: 0.5 + random() * 1.3,
      o: 0.12 + random() * 0.35,
    }));
  }, []);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        if (w !== width || h !== height) setSize({ width: w, height: h });
      }}
    >
      <View style={[StyleSheet.absoluteFill, styles.fill]} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {specks.map((speck, index) => (
          <Circle
            key={index}
            cx={speck.x * width}
            cy={speck.y * height}
            r={speck.r}
            fill={color.textPrimary}
            opacity={speck.o * intensity}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    backgroundColor: color.background,
  },
});
