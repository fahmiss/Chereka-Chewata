import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { onConsentChanged } from '../src/analytics/client';
import { getConsent, loadConsent, setConsent, subscribeConsent } from '../src/analytics/consent';
import { WORDMARK } from '../src/components/brand/gameArt';
import { openTelegramSupport } from '../src/config/contact';
import { featureFlags } from '../src/config/features';
import { Dialog } from '../src/components/ui/Dialog';
import { Icon, type IconName } from '../src/components/ui/Icon';
import { Screen } from '../src/components/ui/Screen';
import { PageHeader } from '../src/components/ui/PageHeader';
import { PressableScale } from '../src/components/ui/PressableScale';
import { Segmented, Toggle } from '../src/components/ui/Selectable';
import { Surface } from '../src/components/ui/Surface';
import { useSettings } from '../src/domain/settings/SettingsContext';
import type { InterfaceLanguage } from '../src/domain/settings/types';
import { useT } from '../src/i18n';
import { SettingsHomeInstall } from '../src/install/SettingsHomeInstall';
import { OfflineSettingsCard } from '../src/offline/OfflineSettingsCard';
import { color, overlay, space } from '../src/theme/tokens';
import { family, type } from '../src/theme/typography';

const AMHARIC = '\u1328\u1228\u1243 \u1328\u12CB\u1273';

export default function SettingsScreen() {
  const { settings, setSoundEnabled, setVibrationEnabled, setLanguage, resetCardHistory } =
    useSettings();
  const { t, uiFont } = useT();
  const [resetVisible, setResetVisible] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);
  const [languageSoonVisible, setLanguageSoonVisible] = useState(false);
  const [consent, setConsentState] = useState(getConsent());
  const font = uiFont ? { fontFamily: uiFont } : null;

  useEffect(() => {
    void loadConsent().then(setConsentState);
    return subscribeConsent(setConsentState);
  }, []);

  return (
    <Screen accent={color.brandPrimary} intensity={0.8}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeader title={t('settings.title')} />

        {featureFlags.languageSelection ? (
          <Surface contentStyle={styles.card}>
            <View style={styles.heading}>
              <Icon name="globe" size={20} color={color.textPrimary} />
              <View style={styles.headingCopy}>
                <Text style={[type.bodyStrong, styles.title, font]}>{t('settings.language')}</Text>
                <Text style={[type.bodySm, styles.hint, font]}>{t('settings.languageHint')}</Text>
              </View>
            </View>
            <Segmented<InterfaceLanguage>
              filled
              accent={color.brandPrimary}
              value={settings.interfaceLanguage}
              onChange={(value) => {
                if (value === 'am' && !featureFlags.amharicInterface) {
                  setLanguageSoonVisible(true);
                  return;
                }
                setLanguage(value);
              }}
              options={[
                { value: 'en', label: t('language.english') },
                { value: 'am', label: t('language.amharic') },
              ]}
            />
          </Surface>
        ) : null}

        <SettingsHomeInstall />

        <OfflineSettingsCard />

        <Surface contentStyle={styles.stack}>
          <Toggle
            icon="volume"
            label={t('settings.soundEffects')}
            value={settings.soundEnabled}
            onPress={() => setSoundEnabled(!settings.soundEnabled)}
          />
          <View style={styles.divider} />
          <Toggle
            icon="phone"
            label={t('settings.vibration')}
            value={settings.vibrationEnabled}
            onPress={() => setVibrationEnabled(!settings.vibrationEnabled)}
          />
        </Surface>

        <Surface contentStyle={styles.stack}>
          <NavRow
            icon="refresh"
            title={t('settings.resetLabel')}
            hint={t('settings.resetHint')}
            font={font}
            onPress={() => setResetVisible(true)}
          />
        </Surface>

        <Surface contentStyle={styles.stack}>
          <NavRow
            icon="pencil"
            title={t('settings.sendFeedback')}
            hint={t('settings.feedbackHint')}
            font={font}
            onPress={() => router.push('/feedback' as '/settings')}
          />
          <View style={styles.divider} />
          <NavRow
            icon="send"
            title={t('settings.contactTelegram')}
            hint={t('settings.contactTelegramHint')}
            font={font}
            onPress={() => {
              void openTelegramSupport();
            }}
          />
          <View style={styles.divider} />
          <Toggle
            label={t('settings.analytics')}
            hint={t('settings.analyticsHint')}
            value={consent === 'accepted'}
            onPress={() => {
              const next = consent === 'accepted' ? 'declined' : 'accepted';
              void setConsent(next).then(() => onConsentChanged(next === 'accepted'));
            }}
          />
        </Surface>

        <Surface contentStyle={styles.stack}>
          <NavRow
            icon="shield"
            title={t('settings.privacyPolicy')}
            font={font}
            onPress={() => setPrivacyVisible(true)}
          />
          <View style={styles.divider} />
          <NavRow
            icon="fileText"
            title={t('settings.termsOfService')}
            font={font}
            onPress={() => setTermsVisible(true)}
          />
        </Surface>

        <View style={styles.brand}>
          <Image
            source={WORDMARK.source}
            style={styles.wordmark}
            resizeMode="contain"
            accessibilityLabel="Chereka Chewata"
          />
          <Text style={styles.amharic}>{AMHARIC}</Text>
          {featureFlags.languageSelection ? null : (
            <Text style={[type.bodySm, styles.languageComingSoon]}>
              {t('settings.languageComingSoon')}
            </Text>
          )}
        </View>
      </ScrollView>

      <Dialog
        visible={resetVisible}
        icon="refresh"
        accent={color.brandPrimary}
        title={t('settings.resetTitle')}
        message={t('settings.resetMessage')}
        confirmLabel={t('settings.resetConfirm')}
        confirmTone="honey"
        onConfirm={() => {
          void resetCardHistory().then(() => {
            setResetVisible(false);
            setResetDone(true);
          });
        }}
        cancelLabel={t('common.back')}
        onCancel={() => setResetVisible(false)}
      />

      <Dialog
        visible={resetDone}
        icon="checkCircle"
        accent={color.success}
        title={t('settings.resetDoneTitle')}
        message={t('settings.resetDoneMessage')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setResetDone(false)}
      />

      <Dialog
        visible={languageSoonVisible}
        icon="globe"
        accent={color.brandPrimary}
        title={t('game.comingSoon')}
        message={t('settings.languageComingSoon')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setLanguageSoonVisible(false)}
      />

      <Dialog
        visible={privacyVisible}
        moon="ready"
        accent={color.brandPrimary}
        title={t('settings.privacyTitle')}
        message={t('settings.privacyMessage')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setPrivacyVisible(false)}
      />

      <Dialog
        visible={termsVisible}
        moon="ready"
        accent={color.brandPrimary}
        title={t('settings.termsTitle')}
        message={t('settings.termsMessage')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setTermsVisible(false)}
      />
    </Screen>
  );
}

function NavRow({
  icon,
  title,
  hint,
  font,
  onPress,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  font: { fontFamily: string } | null;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      onPress={onPress}
      haptic="selection"
      scaleTo={0.99}
      style={styles.navRow}
    >
      <Icon name={icon} size={20} color={color.textPrimary} />
      <View style={styles.headingCopy}>
        <Text style={[type.bodyStrong, styles.title, font]}>{title}</Text>
        {hint ? <Text style={[type.bodySm, styles.hint, font]}>{hint}</Text> : null}
      </View>
      <Icon name="chevronRight" size={18} color={color.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space[4],
    paddingTop: space[2],
    paddingBottom: space[10],
    gap: space[4],
  },
  card: {
    padding: space[4],
    gap: space[4],
  },
  stack: {
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    gap: space[2],
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  headingCopy: {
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
  navRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  brand: {
    alignItems: 'center',
    gap: space[2],
    paddingTop: space[2],
  },
  wordmark: {
    width: 150,
    height: 150 / WORDMARK.aspect,
  },
  amharic: {
    color: color.brandPrimary,
    fontFamily: family.ethiopic.medium,
    fontSize: 14,
  },
  languageComingSoon: {
    color: color.textMuted,
    marginTop: space[2],
    textAlign: 'center',
  },
});
