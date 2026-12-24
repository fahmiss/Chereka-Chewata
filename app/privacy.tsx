import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { peekInstallId } from '../src/analytics/ids';
import { LegalDocument } from '../src/components/legal/LegalDocument';
import { PageHeader } from '../src/components/ui/PageHeader';
import { Screen } from '../src/components/ui/Screen';
import { useT } from '../src/i18n';
import { privacyPolicy } from '../src/legal/documents';
import { color, space } from '../src/theme/tokens';
import { type } from '../src/theme/typography';

export default function PrivacyScreen() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const [supportId, setSupportId] = useState<string | null>(null);

  useEffect(() => {
    void peekInstallId().then(setSupportId);
  }, []);

  return (
    <Screen accent={color.brandPrimary} intensity={0.8}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <PageHeader title={t('settings.privacyPolicy')} />
        <LegalDocument blocks={privacyPolicy} font={font} />
        <View style={styles.support}>
          <Text style={[type.body, styles.supportLabel, font]}>{t('settings.supportId')}</Text>
          <Text style={[type.body, styles.body, font]}>
            {supportId ?? t('settings.supportIdMissing')}
          </Text>
          {supportId ? (
            <Text style={[type.bodySm, styles.body, font]}>{t('settings.supportIdHint')}</Text>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space[4],
    paddingTop: space[2],
    paddingBottom: space[10],
    gap: space[5],
  },
  body: {
    color: color.textSecondary,
    lineHeight: 24,
  },
  support: {
    gap: space[2],
  },
  supportLabel: {
    color: color.textPrimary,
  },
});
