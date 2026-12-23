import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useT } from '../../i18n';
import { color, radius, touchTarget } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

export type ButtonTone = 'honey' | 'violet' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

const TONES: Record<ButtonTone, { fill: string; ink: string }> = {
  honey: { fill: color.brandPrimary, ink: color.void },
  violet: { fill: color.brandMystery, ink: color.void },
  danger: { fill: color.dangerUrgency, ink: color.void },
};

export function PrimaryButton({
  label,
  onPress,
  disabled,
  tone = 'honey',
  icon,
  style,
}: Props) {
  const { uiFontBold } = useT();
  const palette = TONES[tone];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      haptic="medium"
      scaleTo={0.975}
      style={[
        styles.button,
        { backgroundColor: palette.fill },
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={19} color={palette.ink} strokeWidth={2.4} /> : null}
        <Text
          style={[
            type.button,
            { color: palette.ink, flexShrink: 1, textAlign: 'center' },
            uiFontBold ? { fontFamily: uiFontBold } : null,
          ]}
        >
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.primaryButtonHeight,
    borderRadius: radius.medium,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  disabled: {
    opacity: 0.35,
  },
});
