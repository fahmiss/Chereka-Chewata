import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { alpha, color, radius } from '../../theme/tokens';

type Props = {
  children: ReactNode;
  /** Adds a restrained tint; pass the active game accent. */
  accent?: string;
  /** Emphasised card: brighter fill and clearer edge. */
  active?: boolean;
  radiusToken?: keyof typeof radius;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * A quiet panel. Accent light is reserved for selected or important content.
 */
export function Surface({
  children,
  accent,
  active = false,
  radiusToken = 'large',
  style,
  contentStyle,
}: Props) {
  const corner = radius[radiusToken];
  const border = active && accent ? alpha(accent, 0.55) : color.borderSubtle;

  return (
    <View style={[{ borderRadius: corner }, style]}>
      <View
        style={[
          styles.clip,
          {
            borderRadius: corner,
            borderColor: border,
            backgroundColor: active ? color.surfaceRaised : color.surface,
          },
        ]}
      >
        <View style={contentStyle}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});
