import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { color, overlay, radius, touchTarget } from '../../theme/tokens';
import { Backdrop } from './Backdrop';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { ScreenFrame } from './ScreenFrame';

type ScreenProps = {
  children: ReactNode;
  /** Kept for call sites; the backdrop no longer paints a coloured bloom. */
  accent?: string;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  /** Tab screens drop 'bottom' so content runs under the floating tab bar. */
  edges?: Edge[];
};

/** Every screen sits on the same quiet room so navigation feels continuous. */
export function Screen({
  children,
  accent,
  intensity,
  style,
  edges = ['top', 'bottom'],
}: ScreenProps) {
  return (
    <View style={styles.root}>
      <Backdrop accent={accent} intensity={intensity} />
      <ScreenFrame>
        <SafeAreaView style={[styles.safe, style]} edges={edges}>
          {children}
        </SafeAreaView>
      </ScreenFrame>
    </View>
  );
}

type IconButtonProps = {
  name: IconName;
  onPress: () => void;
  label: string;
  tint?: string;
  disabled?: boolean;
};

export function IconButton({ name, onPress, label, tint, disabled }: IconButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      haptic="selection"
      scaleTo={0.92}
      style={[styles.iconButton, disabled && styles.iconButtonDisabled]}
    >
      <Icon name={name} size={20} color={tint ?? color.textPrimary} strokeWidth={2.2} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.background,
  },
  safe: {
    flex: 1,
  },
  iconButton: {
    width: touchTarget.minimum,
    height: touchTarget.minimum,
    borderRadius: radius.pill,
    backgroundColor: overlay.glass,
    borderWidth: 1.5,
    borderColor: 'rgba(246,239,226,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonDisabled: {
    opacity: 0.3,
  },
});
