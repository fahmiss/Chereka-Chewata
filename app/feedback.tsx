import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { submitFeedback } from '../src/analytics/client';
import { openTelegramSupport } from '../src/config/contact';
import { isOnline, platformName } from '../src/analytics/device';
import { Dialog } from '../src/components/ui/Dialog';
import { PageHeader } from '../src/components/ui/PageHeader';
import { Screen } from '../src/components/ui/Screen';
import { SecondaryButton } from '../src/components/ui/SecondaryButton';
import { Surface } from '../src/components/ui/Surface';
import { useT } from '../src/i18n';
import { color, radius, space } from '../src/theme/tokens';
import { type } from '../src/theme/typography';

type Kind = 'general' | 'technical' | 'idea';
type Outcome = 'sent' | 'queued' | null;

export default function FeedbackScreen() {
  const { t, uiFont, language } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const params = useLocalSearchParams<{ kind?: string }>();
  const initial = params.kind === 'technical' || params.kind === 'idea' ? params.kind : 'general';
  const [kind, setKind] = useState<Kind>(initial);
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const kinds = useMemo(
    () =>
      [
        { id: 'general' as const, label: t('feedback.general') },
        { id: 'technical' as const, label: t('feedback.technical') },
        { id: 'idea' as const, label: t('feedback.idea') },
      ] as const,
    [t],
  );

  const send = async () => {
    if (!message.trim() || busy) return;
    setBusy(true);
    try {
      const result = await submitFeedback({
        feedback_kind: kind,
        message: message.trim(),
        contact: contact.trim() || null,
        online: isOnline(),
        platform: platformName(),
        interface_language: language,
      });
      setOutcome(result);
      setMessage('');
      setContact('');
    } catch {
      setOutcome('queued');
    } finally {
      setBusy(false);
    }
  };

  const closeOutcome = () => {
    setOutcome(null);
    router.back();
  };

  return (
    <Screen accent={color.brandPrimary} intensity={0.8}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PageHeader title={t('feedback.title')} subtitle={t('feedback.subtitle')} />
        <Surface contentStyle={styles.card}>
          <Text style={[type.bodySm, styles.body, font]}>{t('feedback.privacy')}</Text>
          <View style={styles.kinds}>
            {kinds.map((item) => (
              <SecondaryButton
                key={item.id}
                quiet={kind !== item.id}
                label={item.label}
                onPress={() => setKind(item.id)}
              />
            ))}
          </View>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={t('feedback.messagePlaceholder')}
            placeholderTextColor={color.textMuted}
            multiline
            style={[styles.input, styles.message, font]}
            maxLength={2000}
          />
          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder={t('feedback.contactPlaceholder')}
            placeholderTextColor={color.textMuted}
            autoCapitalize="none"
            style={[styles.input, font]}
            maxLength={120}
          />
          {kind === 'technical' ? (
            <Text style={[type.bodySm, styles.body, font]}>{t('feedback.technicalNote')}</Text>
          ) : null}
          <SecondaryButton
            label={busy ? t('feedback.sending') : t('feedback.send')}
            disabled={busy}
            onPress={() => {
              void send();
            }}
          />
          <SecondaryButton
            quiet
            label={t('feedback.telegram')}
            onPress={() => {
              void openTelegramSupport();
            }}
          />
        </Surface>
      </ScrollView>

      <Dialog
        visible={outcome === 'sent'}
        icon="checkCircle"
        accent={color.success}
        title={t('feedback.sentTitle')}
        message={t('feedback.sentBody')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={closeOutcome}
      />
      <Dialog
        visible={outcome === 'queued'}
        icon="checkCircle"
        accent={color.brandPrimary}
        title={t('feedback.savedTitle')}
        message={t('feedback.savedBody')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={closeOutcome}
      />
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
  card: { padding: space[5], gap: space[4] },
  body: { color: color.textSecondary },
  kinds: { gap: space[2] },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    borderRadius: radius.medium,
    paddingHorizontal: space[3],
    paddingVertical: space[3],
    color: color.textPrimary,
  },
  message: { minHeight: 140, textAlignVertical: 'top' },
});
