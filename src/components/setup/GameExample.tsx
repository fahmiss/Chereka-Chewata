import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { scoreGuess } from '../../domain/mizan/machine';
import { MIZAN_BANDS } from '../../domain/mizan/types';
import { useReducedMotion } from '../../theme/motion';
import { color, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { MizanDial } from '../mizan/MizanDial';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Screen } from '../ui/Screen';
import { Surface } from '../ui/Surface';
import { useT } from '../../i18n';

export type ExampleGame = 'mizan' | 'mesob' | 'insider';

const MIZAN_TARGET = 75;

export function GameExample({ game, accent, onComplete, onDismiss, startAfter }: { game: ExampleGame; accent: string; onComplete: () => void; onDismiss: () => void; startAfter: boolean }) {
  const { t, uiFont } = useT();
  const [step, setStep] = useState(0);
  const [guess, setGuess] = useState(50);
  const reduced = useReducedMotion();
  const content = game === 'mizan' ? null : [
    t(`example.${game}.${step + 1}.title` as 'example.mesob.1.title'),
    t(`example.${game}.${step + 1}.body` as 'example.mesob.1.body'),
    t(`example.${game}.${step + 1}.note` as 'example.mesob.1.note'),
  ];
  const points = scoreGuess(MIZAN_TARGET, guess);
  const resultCopy = points >= MIZAN_BANDS[0].points
    ? t('example.mizan.top', { points })
    : points > 0
      ? t('example.mizan.points', { points })
      : t('example.mizan.zero');
  const next = () => step < 2 ? setStep(step + 1) : onComplete();
  return (
    <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={onDismiss}>
      <Screen accent={accent}>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[type.eyebrow, { color: accent }, uiFont ? { fontFamily: uiFont } : null]}>{t('example.practice', { n: step + 1 })}</Text>
          <Text style={[type.displayMd, styles.primary, uiFont ? { fontFamily: uiFont } : null]}>{game === 'mizan' ? t(`example.mizan.${step + 1}.title` as 'example.mizan.1.title') : content![0]}</Text>
          {game === 'mizan' ? <>
            <Text style={[type.body, styles.secondary, uiFont ? { fontFamily: uiFont } : null]}>{step === 0 ? t('example.mizan.1.body') : step === 1 ? t('example.mizan.2.body') : resultCopy}</Text>
            <MizanDial accent={accent} target={step === 1 ? undefined : MIZAN_TARGET} needle={step === 0 ? undefined : guess} onChange={step === 1 ? (value) => setGuess(Math.round(value)) : undefined} />
            <View style={styles.ends}><Text style={[type.bodyStrong, styles.primary]}>{t('example.mizan.mild')}</Text><Text style={[type.bodyStrong, styles.primary]}>{t('example.mizan.spicy')}</Text></View>
            {step === 1 ? <View style={styles.ends}><SecondaryButton label="−5" onPress={() => setGuess(Math.max(0, guess - 5))} /><SecondaryButton label="+5" onPress={() => setGuess(Math.min(100, guess + 5))} /></View> : null}
            {step === 2 ? <Text style={[type.body, styles.secondary]}>{t('example.mizan.bands')}</Text> : null}
          </> : <Surface active accent={accent} contentStyle={styles.card}>
            <Text style={[type.eyebrow, { color: accent }]}>{t(game === 'mesob' ? 'example.sameSlip' : 'example.round')}</Text>
            <Text style={[type.titleMd, styles.primary]}>{content![1]}</Text>
            <Text style={[type.body, styles.secondary]}>{content![2]}</Text>
          </Surface>}
          <Text style={[type.bodySm, styles.secondary]}>{t('example.safeNote')}</Text>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label={t(step === 2 ? startAfter ? 'example.start' : 'example.back' : game === 'mizan' && step === 1 ? 'example.lock' : 'example.next')} onPress={next} />
          <SecondaryButton label={t(startAfter ? 'example.skipStart' : 'example.close')} quiet onPress={onComplete} />
        </View>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({ body: { flexGrow: 1, padding: space[5], gap: space[5], justifyContent: 'center' }, primary: { color: color.textPrimary }, secondary: { color: color.textSecondary }, card: { padding: space[5], gap: space[4] }, ends: { flexDirection: 'row', justifyContent: 'space-between', gap: space[4] }, footer: { padding: space[4], gap: space[2] } });
