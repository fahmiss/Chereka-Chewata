import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { isPwa } from '../analytics/device';
import { Icon } from '../components/ui/Icon';
import { PressableScale } from '../components/ui/PressableScale';
import { useT } from '../i18n';
import { color, overlay, space } from '../theme/tokens';
import { type } from '../theme/typography';
import { InstallHowToDialog } from './InstallHowToDialog';
import { useDeferredInstall } from './useDeferredInstall';

export function SettingsHomeInstall() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const [available, setAvailable] = useState(false);
  const [visible, setVisible] = useState(false);
  const { deferred, clearDeferred } = useDeferredInstall();

  useEffect(() => {
    setAvailable(Platform.OS === 'web' && !isPwa());
  }, []);

  if (!available) return null;

  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${t('settings.addHomeScreen')}. ${t('settings.addHomeScreenHint')}`}
        onPress={() => setVisible(true)}
        haptic="selection"
        scaleTo={0.99}
        style={styles.navRow}
      >
        <Icon name="home" size={20} color={color.textPrimary} />
        <View style={styles.copy}>
          <Text style={[type.bodyStrong, styles.title, font]}>{t('settings.addHomeScreen')}</Text>
          <Text style={[type.bodySm, styles.hint, font]}>{t('settings.addHomeScreenHint')}</Text>
        </View>
        <Icon name="chevronRight" size={18} color={color.textMuted} />
      </PressableScale>
      <View style={styles.divider} />
      <InstallHowToDialog
        visible={visible}
        deferred={deferred}
        onClose={() => setVisible(false)}
        onInstalled={() => {
          clearDeferred();
          setAvailable(false);
          setVisible(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  navRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: color.textPrimary,
  },
  hint: {
    color: color.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: overlay.hairline,
  },
});
