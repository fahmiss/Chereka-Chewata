import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { LegalDocument } from '../src/components/legal/LegalDocument';
import { PageHeader } from '../src/components/ui/PageHeader';
import { PressableScale } from '../src/components/ui/PressableScale';
import { Screen } from '../src/components/ui/Screen';
import { useT } from '../src/i18n';
import { termsOfService } from '../src/legal/documents';
import { color, space } from '../src/theme/tokens';
import { type } from '../src/theme/typography';

export default function TermsScreen() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;

  return (
    <Screen accent={color.brandPrimary} intensity={0.8}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <PageHeader title={t('settings.termsOfService')} />
        <LegalDocument blocks={termsOfService} font={font} />
        <PressableScale
          accessibilityRole="link"
          accessibilityLabel={t('settings.legalNotices')}
          onPress={() => router.push('/legal-notices')}
        >
          <Text style={[type.body, styles.link, font]}>{t('settings.legalNotices')}</Text>
        </PressableScale>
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
  link: {
    color: color.brandPrimary,
    lineHeight: 24,
  },
});
