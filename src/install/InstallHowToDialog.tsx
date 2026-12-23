import { StyleSheet, Text, View } from 'react-native';
import { Dialog } from '../components/ui/Dialog';
import { useT } from '../i18n';
import { color, space } from '../theme/tokens';
import { type } from '../theme/typography';
import { installPlatform } from './homePrompt';
import type { InstallEvent } from './useDeferredInstall';

export function InstallHowToDialog({
  visible,
  deferred,
  onClose,
  onInstalled,
  cancelLabel,
}: {
  visible: boolean;
  deferred: InstallEvent | null;
  onClose: () => void;
  onInstalled?: () => void;
  cancelLabel?: string;
}) {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const platform = installPlatform();
  const steps =
    platform === 'ios'
      ? [t('install.ios1'), t('install.ios2'), t('install.ios3')]
      : platform === 'android'
        ? [t('install.android1'), t('install.android2')]
        : [t('install.other')];

  const confirm = async () => {
    if (!deferred) {
      onClose();
      return;
    }
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === 'accepted') onInstalled?.();
    } catch {
      return;
    }
    onClose();
  };

  return (
    <Dialog
      visible={visible}
      moon="ready"
      accent={color.brandPrimary}
      title={t('install.title')}
      message={t('install.body')}
      confirmLabel={deferred ? t('install.install') : t('common.gotIt')}
      confirmTone="honey"
      onConfirm={() => {
        void confirm();
      }}
      cancelLabel={cancelLabel}
      onCancel={onClose}
    >
      <View style={styles.steps}>
        {steps.map((step, index) => (
          <Text key={step} style={[type.bodySm, styles.step, font]}>
            {platform === 'other' ? step : `${index + 1}. ${step}`}
          </Text>
        ))}
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  steps: {
    width: '100%',
    gap: space[2],
    marginTop: space[3],
  },
  step: {
    color: color.textSecondary,
    textAlign: 'left',
  },
});
