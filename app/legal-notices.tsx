import { ScrollView, StyleSheet } from 'react-native';
import { LegalDocument } from '../src/components/legal/LegalDocument';
import { PageHeader } from '../src/components/ui/PageHeader';
import { Screen } from '../src/components/ui/Screen';
import { useT } from '../src/i18n';
import { legalNotices } from '../src/legal/documents';
import { color, space } from '../src/theme/tokens';

export default function LegalNoticesScreen() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;

  return (
    <Screen accent={color.brandPrimary} intensity={0.8}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <PageHeader title={t('settings.legalNotices')} />
        <LegalDocument blocks={legalNotices} font={font} />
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
});
