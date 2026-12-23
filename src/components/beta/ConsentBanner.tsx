import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { onConsentChanged } from '../../analytics/client';
import { getConsent, loadConsent, setConsent, subscribeConsent } from '../../analytics/consent';
import { useT } from '../../i18n';
import { color, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';

export function ConsentBanner() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const [state, setState] = useState(getConsent());

  useEffect(() => {
    void loadConsent().then(setState);
    return subscribeConsent(setState);
  }, []);

  if (state !== 'unknown') return null;

  return (
    <Surface contentStyle={styles.card}>
      <Text style={[type.eyebrow, styles.label, font]}>{t('consent.eyebrow')}</Text>
      <Text style={[type.titleMd, styles.title, font]}>{t('consent.title')}</Text>
      <Text style={[type.bodySm, styles.body, font]}>{t('consent.body')}</Text>
      <View style={styles.row}>
        <PrimaryButton
          label={t('consent.accept')}
          style={styles.half}
          onPress={() => {
            void setConsent('accepted').then(() => onConsentChanged(true));
          }}
        />
        <SecondaryButton
          label={t('consent.decline')}
          style={styles.half}
          onPress={() => {
            void setConsent('declined').then(() => onConsentChanged(false));
          }}
        />
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: space[5], gap: space[3] },
  label: { color: color.textMuted },
  title: { color: color.textPrimary },
  body: { color: color.textSecondary },
  row: { flexDirection: 'row', gap: space[3] },
  half: { flex: 1 },
});
