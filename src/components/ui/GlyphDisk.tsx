import { StyleSheet, View } from 'react-native';
import { alpha } from '../../theme/tokens';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  accent: string;
  size?: number;
};

/**
 * A flat disk in the game colour with one line icon — the in-game stand-in
 * for the old mascot.
 */
export function GlyphDisk({ icon, accent, size = 110 }: Props) {
  return (
    <View
      style={[
        styles.disk,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: alpha(accent, 0.45),
          backgroundColor: alpha(accent, 0.16),
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon name={icon} size={Math.round(size * 0.42)} color={accent} strokeWidth={1.9} />
    </View>
  );
}

const styles = StyleSheet.create({
  disk: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
