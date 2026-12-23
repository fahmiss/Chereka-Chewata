import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { featureFlags } from '../src/config/features';
import { Dialog } from '../src/components/ui/Dialog';
import { OptionRow } from '../src/components/ui/Selectable';
import { PrimaryButton } from '../src/components/ui/PrimaryButton';
import { Screen } from '../src/components/ui/Screen';
import { useSettings } from '../src/domain/settings/SettingsContext';
import type { InterfaceLanguage } from '../src/domain/settings/types';
import { translate } from '../src/i18n';
import { markLanguageGateComplete } from '../src/storage/onboarding';
import { useAppLayout } from '../src/theme/layout';
import { alpha, color, space } from '../src/theme/tokens';
import { family, type } from '../src/theme/typography';
import { HERO_HOME, WORDMARK } from '../src/components/brand/gameArt';

/** The room, cropped to a band: the first thing a new player sees. */
const HERO_HEIGHT = 300;

const AMHARIC = '\u1328\u1228\u1243 \u1328\u12CB\u1273';

/**
 * First-launch language gate. One choice sets both menus and game cards.
 */
export default function LanguageGateScreen() {
  const { settings, setLanguage } = useSettings();
  const [language, setLanguageChoice] = useState<InterfaceLanguage>(
    featureFlags.amharicInterface ? settings.interfaceLanguage : 'en',
  );
  const [comingSoonVisible, setComingSoonVisible] = useState(false);
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  const uiFont = language === 'am' ? family.ethiopic.medium : undefined;
  const { contentWidth: width } = useAppLayout();
  const insets = useSafeAreaInsets();

  const onContinue = async () => {
    setLanguage(featureFlags.amharicInterface ? language : 'en');
    await markLanguageGateComplete();
    router.replace('/home');
  };

  if (!featureFlags.languageSelection) {
    return <Redirect href="/home" />;
  }

  return (
    <Screen accent={color.brandPrimary} edges={['bottom']}>
      <View style={styles.root}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.hero, { height: HERO_HEIGHT + insets.top }]}>
            <Image
              source={HERO_HOME.source}
              style={{ width, height: width / HERO_HOME.aspect }}
              resizeMode="cover"
              accessibilityElementsHidden
            />
            <LinearGradient
              colors={[alpha(color.void, 0.65), alpha(color.void, 0)]}
              style={styles.heroTopScrim}
            />
            <LinearGradient
              colors={[alpha(color.background, 0), color.background]}
              style={styles.heroBottomFade}
            />
          </View>

          <View style={styles.brand}>
            <Image
              source={WORDMARK.source}
              style={{ width: 230, height: 230 / WORDMARK.aspect }}
              resizeMode="contain"
              accessibilityLabel="Chereka Chewata"
            />
            <Text style={styles.amharic}>{AMHARIC}</Text>
            <Text style={[type.body, styles.subtitle, uiFont ? { fontFamily: uiFont } : null]}>
              {t('language.title')}
            </Text>
          </View>

          <View style={styles.section}>
            <OptionRow
              title={t('language.english')}
              description={t('language.interfaceEn')}
              selected={language === 'en'}
              onPress={() => setLanguageChoice('en')}
              accent={color.brandPrimary}
            />
            <OptionRow
              title={t('language.amharic')}
              description={
                featureFlags.amharicInterface
                  ? `${AMHARIC} — ${t('language.interfaceAm')}`
                  : `${AMHARIC} — ${t('game.comingSoon')}`
              }
              selected={language === 'am'}
              onPress={() => {
                if (!featureFlags.amharicInterface) {
                  setComingSoonVisible(true);
                  return;
                }
                setLanguageChoice('am');
              }}
              accent={color.brandPrimary}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <LinearGradient
            colors={['transparent', color.void]}
            style={styles.footerScrim}
            pointerEvents="none"
          />
          <PrimaryButton
            label={t('common.continue')}
            icon="chevronRight"
            onPress={() => void onContinue()}
          />
        </View>
      </View>
      <Dialog
        visible={comingSoonVisible}
        icon="globe"
        accent={color.brandPrimary}
        title={t('game.comingSoon')}
        message={t('settings.languageComingSoon')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setComingSoonVisible(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: space[4],
    paddingBottom: space[6],
    gap: space[6],
  },
  hero: {
    marginHorizontal: -space[4],
    overflow: 'hidden',
  },
  heroTopScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  heroBottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 140,
  },
  brand: {
    alignItems: 'center',
    gap: space[2],
    marginTop: -110,
  },
  amharic: {
    color: color.brandPrimary,
    fontFamily: family.ethiopic.medium,
    fontSize: 18,
  },
  subtitle: {
    color: color.textPrimary,
    textAlign: 'center',
    marginTop: space[2],
  },
  section: {
    gap: space[3],
  },
  footer: {
    paddingHorizontal: space[4],
    paddingTop: space[3],
    paddingBottom: space[3],
  },
  footerScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '100%',
    height: space[8],
  },
});
