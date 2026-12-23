import { router } from 'expo-router';
import { preload } from 'expo-audio';
import { useEffect } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { localizeText } from '../../content/localize';
import { currentPrompt } from '../../domain/mostLikely/machine';
import { useMostLikelySession } from '../../domain/mostLikely/SessionContext';
import type { MostLikelySession } from '../../domain/mostLikely/types';
import { hapticImpact, hapticSuccess } from '../../theme/haptics';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, glow, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { SessionShell } from '../session/SessionShell';
import { ReportCardButton } from '../session/ReportCardButton';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { useT } from '../../i18n';

const ACCENT = color.gameMostLikely;

/**
 * Every English prompt opens with "Who is most likely to"; the card already
 * says that in brush above, so show only the rest. Other languages pass through.
 */
function promptBody(text: string): string {
  return text.replace(/^who is most likely to\s+/i, '');
}
const STAGES = ['prompt', 'point', 'discuss', 'result'] as const;
const COUNT_SOUND = require('../../../assets/sounds/most-likely-count.m4a');
const POINT_SOUND = require('../../../assets/sounds/most-likely-point.m4a');

void preload(COUNT_SOUND);
void preload(POINT_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function stageFor(phase: MostLikelySession['phase']): string {
  switch (phase) {
    case 'prompt':
      return 'prompt';
    case 'countdown':
      return 'point';
    case 'discuss':
      return 'discuss';
    case 'ended':
      return 'result';
  }
}

/** The prompt stays visible through discussion, when the room still needs it. */
function PromptCard({ session }: { session: MostLikelySession }) {
  const { dispatch, clearSession } = useMostLikelySession();
  const { t, uiFont } = useT();
  const prompt = currentPrompt(session);
  const enter = useEnterAnimation(1, 16);
  const phase = session.phase;
  const pointed = phase === 'discuss';
  const remaining = session.deck.length - session.index;
  const last = session.index >= session.deck.length - 1;

  return (
    <SessionShell
      eyebrow={
        pointed
          ? t('mostLikely.fingersUp')
          : t('mostLikely.promptProgress', { n: session.index + 1, remaining })
      }
      stage={stageFor(phase)}
      stages={STAGES}
      accent={ACCENT}
      scrollable
      centerContent
      instruction={pointed ? t('mostLikely.discussInstruction') : t('mostLikely.readInstruction')}
      onEndGame={() => endGame(clearSession)}
      // Prompt and discussion keep matching action slots, so the card does not
      // jump when everyone starts arguing.
      footer={
        <>
          <PrimaryButton
            label={
              pointed ? (last ? t('mostLikely.finishSession') : t('mostLikely.nextPrompt')) : t('mostLikely.startCountdown')
            }
            icon={pointed ? 'chevronRight' : 'users'}
            onPress={() => (pointed ? dispatch.nextPrompt() : dispatch.beginCountdown())}
          />
          <SecondaryButton
            label={t('mostLikely.skipPrompt')}
            onPress={() => dispatch.skipPrompt()}
          />
          {prompt ? (
            <ReportCardButton
              game="most_likely"
              cardId={prompt.id}
              onReported={dispatch.skipPrompt}
            />
          ) : null}
        </>
      }
    >
      <Animated.View style={[styles.body, enter]}>
        <Surface accent={ACCENT} active contentStyle={styles.promptCard}>
          {session.contentLanguage === 'en' ? (
            <Text style={[styles.leadIn, uiFont ? { fontFamily: uiFont } : null]}>{t('mostLikely.leadIn')}</Text>
          ) : null}
          <Text
            style={[
              styles.promptText,
              session.contentLanguage !== 'en' ? { fontFamily: family.ethiopic.bold } : null,
            ]}
          >
            {prompt
              ? promptBody(
                  localizeText(session.contentLanguage, {
                    en: prompt.prompt_en,
                    am: prompt.prompt_am,
                  }),
                )
              : ''}
          </Text>
        </Surface>

      </Animated.View>
    </SessionShell>
  );
}

function CountdownBeat({ value }: { value: 3 | 2 | 1 | 0 }) {
  const { t, uiFont } = useT();
  const enter = useEnterAnimation(0, value === 0 ? 18 : 10);
  const pointNow = value === 0;

  return (
    <Animated.View style={[styles.countdownBody, enter]}>
      <View style={[styles.countdownHalo, glow(ACCENT, 0.48, 38)]}>
        <View style={styles.countdownCore}>
          <Text style={[styles.countdownValue, pointNow && styles.pointValue, pointNow && uiFont ? { fontFamily: uiFont } : null]}>
            {pointNow ? t('mostLikely.point') : value}
          </Text>
        </View>
      </View>
      <Text style={[type.eyebrow, styles.countdownInstruction, uiFont ? { fontFamily: uiFont } : null]}>
        {pointNow ? t('mostLikely.everyonePoints') : t('mostLikely.getReady')}
      </Text>
      <Text style={[type.body, styles.countdownHint, uiFont ? { fontFamily: uiFont } : null]}>
        {pointNow ? t('mostLikely.holdChoice') : t('mostLikely.chooseTogether')}
      </Text>
    </Animated.View>
  );
}

function CountdownPrompt({ session }: { session: MostLikelySession }) {
  const { t, uiFont } = useT();
  const prompt = currentPrompt(session);
  return (
    <Surface accent={ACCENT} active contentStyle={styles.countdownPrompt}>
      {session.contentLanguage === 'en' ? (
        <Text style={[styles.leadIn, styles.countdownLeadIn, uiFont ? { fontFamily: uiFont } : null]}>{t('mostLikely.leadIn')}</Text>
      ) : null}
      <Text
        style={[
          styles.countdownPromptText,
          session.contentLanguage !== 'en' ? { fontFamily: family.ethiopic.bold } : null,
        ]}
      >
        {prompt
          ? promptBody(
              localizeText(session.contentLanguage, {
                en: prompt.prompt_en,
                am: prompt.prompt_am,
              }),
            )
          : ''}
      </Text>
    </Surface>
  );
}

function CountdownPhase({ session }: { session: MostLikelySession }) {
  const { dispatch, clearSession } = useMostLikelySession();
  const { t } = useT();
  const value = session.countdownValue ?? 3;
  const playCount = useSoundEffect(COUNT_SOUND, SOUND_VOLUME.cue);
  const playPoint = useSoundEffect(POINT_SOUND, SOUND_VOLUME.result);

  useEffect(() => {
    if (value === 0) hapticSuccess();
    else hapticImpact('medium');

    const stopCue = value === 0 ? playPoint() : playCount();
    const id = setTimeout(() => dispatch.tickCountdown(), value === 0 ? 700 : 850);
    return () => {
      stopCue?.();
      clearTimeout(id);
    };
  }, [dispatch, playCount, playPoint, value]);

  return (
    <SessionShell
      eyebrow={value === 0 ? t('mostLikely.pointNow') : t('mostLikely.pointTogether')}
      scrollable
      centerContent
      stage="point"
      stages={STAGES}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
    >
      <View style={styles.countdownLayout}>
        <CountdownPrompt session={session} />
        <CountdownBeat key={value} value={value} />
      </View>
    </SessionShell>
  );
}

function EndedPhase({ session }: { session: MostLikelySession }) {
  const { dispatch, clearSession } = useMostLikelySession();
  const { t, uiFont } = useT();
  const detail = session.playedCount === 0
    ? t('mostLikely.summaryEmpty')
    : session.playedCount === 1
      ? t('mostLikely.summaryOne')
      : t('mostLikely.summaryMany', { n: session.playedCount });

  return (
    <SessionShell
      eyebrow={t('mostLikely.session')}
      scrollable
      centerContent
      stage={stageFor(session.phase)}
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="most_likely" onPlayAgain={dispatch.rematch} onLeave={clearSession} />
      }
    >
      <View style={styles.ended}>
        <ResultHero scene="celebrate" accent={ACCENT} title={t('mostLikely.wrap')} detail={detail} uiFont={uiFont} />
      </View>
    </SessionShell>
  );
}

export function MostLikelySessionView({ session }: { session: MostLikelySession }) {
  if (session.phase === 'ended') return <EndedPhase session={session} />;
  if (session.phase === 'countdown') return <CountdownPhase session={session} />;
  return <PromptCard session={session} />;
}

const styles = StyleSheet.create({
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space[4],
  },
  promptCard: {
    padding: space[6],
    gap: space[4],
    minHeight: 220,
    justifyContent: 'center',
  },
  leadIn: {
    ...type.titleMd,
    color: ACCENT,
    paddingRight: 4,
  },
  countdownLeadIn: {
    fontSize: 18,
    lineHeight: 24,
  },
  promptText: {
    color: color.textPrimary,
    fontFamily: family.display.extrabold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  hint: {
    color: color.textSecondary,
    textAlign: 'center',
    // Two lines of bodySm keep the prompt steady from reading to discussion.
    minHeight: 40,
  },
  countdownLayout: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space[6],
    paddingBottom: space[2],
  },
  countdownPrompt: {
    paddingHorizontal: space[4],
    paddingVertical: space[4],
    gap: space[2],
  },
  countdownPromptText: {
    color: color.textPrimary,
    fontFamily: family.display.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  countdownBody: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownHalo: {
    width: 148,
    height: 148,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: alpha(ACCENT, 0.62),
    backgroundColor: alpha(ACCENT, 0.1),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[3],
  },
  countdownCore: {
    width: 112,
    height: 112,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: alpha(ACCENT, 0.28),
    backgroundColor: alpha(ACCENT, 0.16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownValue: {
    color: color.textPrimary,
    fontFamily: family.display.black,
    fontSize: 64,
    lineHeight: 70,
    textAlign: 'center',
  },
  pointValue: {
    color: ACCENT,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: 1,
  },
  countdownInstruction: {
    color: ACCENT,
    fontSize: 14,
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  countdownHint: {
    color: color.textSecondary,
    textAlign: 'center',
    marginTop: space[2],
  },
  ended: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  endedBadge: {
    width: 72,
    height: 72,
    borderRadius: radius.large,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
});
