import { preload } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  AppState,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMesobSession } from '../../domain/mesob/context';
import {
  beginEntry,
  beginTurn,
  confirmTurn,
  currentDescriberId,
  currentWriterId,
  expireTurn,
  fillFromDeck,
  getMesobPlayerName,
  teamIds,
  isDuplicateSlip,
  markCorrect,
  markSkip,
  MESOB_SLIP_MAX_LENGTH,
  normalizeSlip,
  pauseTurn,
  resumeTurn,
  slipById,
  startRound,
  submitSlips,
  undoGuess,
} from '../../domain/mesob/machine';
import type { MesobSession } from '../../domain/mesob/types';
import { hapticSuccess } from '../../theme/haptics';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, glow, overlay, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { PassPhoneHandoff } from '../session/PassPhoneHandoff';
import { TeamScoreStrip } from '../session/Scoreboards';
import { SessionShell } from '../session/SessionShell';
import { PrivateScreenGuard } from '../session/PrivateScreenGuard';
import { useCountdown, useSessionKeepAwake } from '../session/useCountdown';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { useT } from '../../i18n';
import type { MessageKey } from '../../i18n/en';

const ACCENT = color.gameMesob;
const STAGES = ['fill', 'play', 'summary', 'result'] as const;
const CORRECT_SOUND = require('../../../assets/sounds/taboo-correct.wav');
const TICK_SOUND = require('../../../assets/sounds/taboo-last-three.wav');
const TIME_UP_SOUND = require('../../../assets/sounds/taboo-time-up.wav');
const WIN_SOUND = require('../../../assets/sounds/result-win.wav');

void preload(CORRECT_SOUND);
void preload(TICK_SOUND);
void preload(TIME_UP_SOUND);
void preload(WIN_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function useRoundRule(round: 1 | 2 | 3) {
  const { t } = useT();
  return {
    title: t(`mesob.round${round}Title` as MessageKey),
    rule: t(`mesob.round${round}Rule` as MessageKey),
  };
}

function EntryHandoff({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMesobSession();
  const writerId = currentWriterId(session);
  return (
    <PassPhoneHandoff
      name={writerId ? getMesobPlayerName(session, writerId) : t('mesob.player')}
      index={session.entryIndex + 1}
      total={session.entryOrder.length}
      accent={ACCENT}
      eyebrow={t('mesob.fill')}
      stage="fill"
      stages={STAGES}
      note={t('mesob.fillNote')}
      onReady={() => apply(beginEntry)}
      onEndGame={() => endGame(clearSession)}
    />
  );
}

/** Team scores with each side's players underneath; the describer is lit. */
function MesobScores({
  session,
  activeTeam,
}: {
  session: MesobSession;
  activeTeam: MesobSession['activeTeam'] | null;
}) {
  const names = (team: 'a' | 'b') =>
    teamIds(session, team).map((id) => getMesobPlayerName(session, id));
  const describerId = currentDescriberId(session);
  return (
    <TeamScoreStrip
      scores={session.scores}
      activeTeam={activeTeam}
      accent={ACCENT}
      members={{ a: names('a'), b: names('b') }}
      highlightName={describerId ? getMesobPlayerName(session, describerId) : undefined}
    />
  );
}

function EntryPhase({ session }: { session: MesobSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useMesobSession();
  const count = session.setup.wordsPerPlayer;
  const [texts, setTexts] = useState<string[]>(() => Array.from({ length: count }, () => ''));
  const writerId = currentWriterId(session);
  const name = writerId ? getMesobPlayerName(session, writerId) : t('mesob.player');

  const problems = useMemo(() => {
    const keys = texts.map((text) => normalizeSlip(text).toLowerCase());
    return texts.map((text, index) => {
      const key = keys[index]!;
      if (!key) return null;
      if (keys.indexOf(key) !== index) return t('mesob.duplicateOwn');
      if (isDuplicateSlip(session, text)) return t('mesob.duplicateBasket');
      return null;
    });
  }, [session, t, texts]);

  const filled = texts.filter((text) => normalizeSlip(text)).length;
  const ready = filled === count && problems.every((problem) => !problem);

  return (
    <SessionShell
      eyebrow={t('mesob.slipsProgress', { n: session.entryIndex + 1, total: session.entryOrder.length })}
      stage="fill"
      stages={STAGES}
      title={t('mesob.addCount', { name, count })}
      headingStyle="context"
      subtitle={t('mesob.entryHint')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.entryList}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {texts.map((text, index) => (
            <View key={index} style={styles.entryItem}>
              <View
                style={[
                  styles.inputRow,
                  problems[index] ? { borderColor: alpha(color.dangerUrgency, 0.6) } : null,
                ]}
              >
                <Text style={[type.numeric, styles.inputIndex]}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <TextInput
                  value={text}
                  onChangeText={(value) =>
                    setTexts((current) =>
                      current.map((item, itemIndex) => (itemIndex === index ? value : item)),
                    )
                  }
                  placeholder={t(index === 0 ? 'mesob.example' : 'mesob.anotherSlip')}
                  placeholderTextColor={color.textMuted}
                  maxLength={MESOB_SLIP_MAX_LENGTH}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType={index === count - 1 ? 'done' : 'next'}
                  style={[type.titleMd, styles.input, uiFont ? { fontFamily: uiFont } : null]}
                  accessibilityLabel={t('mesob.slipsProgress', { n: index + 1, total: count })}
                />
              </View>
              {problems[index] ? (
                <Text style={[type.bodySm, styles.problem]}>{problems[index]}</Text>
              ) : null}
            </View>
          ))}

          <PrimaryButton
            label={t('mesob.dropIn')}
            icon="box"
            disabled={!ready}
            onPress={() => apply((current) => submitSlips(current, texts))}
          />
          <SecondaryButton
            label={t('mesob.deckPick')}
            quiet
            onPress={() => apply(fillFromDeck)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SessionShell>
  );
}

function RoundIntroPhase({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMesobSession();
  const rule = useRoundRule(session.round);
  const enter = useEnterAnimation(1, 16);
  const describerId = currentDescriberId(session);
  const carrySeconds = session.carryMs ? Math.ceil(session.carryMs / 1000) : null;

  return (
    <SessionShell
      eyebrow={t('mesob.roundOf', { round: session.round })}
      stage="play"
      stages={STAGES}
      title={rule.title}
      scrollable
      subtitle={rule.rule}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('mesob.startRound')} icon="chevronRight" onPress={() => apply(startRound)} />}
    >
      <Animated.View style={[styles.stack, enter]}>
        {session.round > 1 ? (
          <MesobScores session={session} activeTeam={null} />
        ) : null}
        <Surface accent={ACCENT} active contentStyle={styles.card}>
          <Text style={[type.eyebrow, { color: ACCENT }]}>
            {t('mesob.slipsIn', { count: session.slips.length })}
          </Text>
          <Text style={[type.body, styles.secondary]}>
            {session.round === 1
              ? t('mesob.sameSlips')
              : t('mesob.harderRule')}
          </Text>
          {carrySeconds && describerId ? (
            <Text style={[type.bodyStrong, { color: ACCENT }]}>
              {t('mesob.keepsGoing', { name: getMesobPlayerName(session, describerId), seconds: carrySeconds })}
            </Text>
          ) : null}
        </Surface>
      </Animated.View>
    </SessionShell>
  );
}

function TurnReadyPhase({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMesobSession();
  const describerId = currentDescriberId(session);
  const name = describerId ? getMesobPlayerName(session, describerId) : t('mesob.player');
  const seconds = Math.ceil(session.turnMs / 1000);
  const rule = useRoundRule(session.round);
  const enter = useEnterAnimation(1, 16);

  return (
    <SessionShell
      eyebrow={t('mesob.roundRule', { round: session.round, rule: rule.title })}
      stage="play"
      stages={STAGES}
      title={t('mesob.teamPlayer', { team: t(session.activeTeam === 'a' ? 'common.teamA' : 'common.teamB'), name })}
      headingStyle="context"
      instruction={t('mesob.onlyLooks', { name, rule: rule.rule })}
      scrollable
      centerContent
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('mesob.startSeconds', { seconds })} icon="clock" onPress={() => apply(beginTurn)} />}
    >
      <Animated.View style={[styles.stack, enter]}>
        <MesobScores session={session} activeTeam={session.activeTeam} />
        <Text style={[type.mono, styles.secondary]}>{t('mesob.slipsLeft', { count: session.basket.length })}</Text>
      </Animated.View>
    </SessionShell>
  );
}

function PlayingPhase({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMesobSession();
  const paused = session.phase === 'paused';
  const playCorrect = useSoundEffect(CORRECT_SOUND, SOUND_VOLUME.cue);
  const playTick = useSoundEffect(TICK_SOUND, SOUND_VOLUME.soft);
  const rule = useRoundRule(session.round);
  const slip = slipById(session, session.currentSlipId);

  useSessionKeepAwake(!paused);

  const { leftMs, leftSeconds, getLeftMs } = useCountdown({
    durationMs: session.turnMs,
    running: !paused,
    resetKey: 0,
    onExpire: () => apply(expireTurn),
  });

  useEffect(() => {
    if (paused) return;
    if (leftSeconds > 0 && leftSeconds <= 3) playTick();
  }, [leftSeconds, paused, playTick]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') apply(pauseTurn);
    });
    return () => subscription.remove();
  }, [apply]);

  const urgent = leftSeconds <= 10;
  const progress = `${Math.max(0, Math.min(100, (leftMs / session.turnMs) * 100))}%` as const;

  return (
    <SessionShell
      eyebrow={paused ? t('mesob.paused') : t('mesob.roundRule', { round: session.round, rule: rule.title })}
      instruction={paused ? t('mesob.hiddenPaused') : rule.rule}
      stage="play"
      stages={STAGES}
      accent={urgent ? color.dangerUrgency : ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('mesob.gotIt')}
            disabled={paused || !slip}
            onPress={() => {
              playCorrect();
              hapticSuccess();
              apply((current) => markCorrect(current, getLeftMs()));
            }}
            haptic="none"
            scaleTo={0.97}
            style={[styles.correctButton, paused && styles.dim]}
          >
            <Icon name="check" size={22} color={color.void} strokeWidth={2.8} />
            <Text style={[type.button, styles.correctLabel]}>{t('mesob.gotIt')}</Text>
          </PressableScale>
          <View style={styles.row}>
            <View style={styles.half}>
              <SecondaryButton
                label={t('mesob.skip')}
                icon="shuffle"
                disabled={paused || session.basket.length < 2}
                onPress={() => apply(markSkip)}
              />
            </View>
            <View style={styles.half}>
              <SecondaryButton
                label={t(paused ? 'mesob.resume' : 'mesob.pause')}
                onPress={() => apply(paused ? resumeTurn : pauseTurn)}
              />
            </View>
          </View>
        </>
      }
    >
      <View style={styles.timerRow}>
        <Text style={[styles.timerDigits, urgent && { color: color.dangerUrgency }]}>
          {String(leftSeconds).padStart(2, '0')}
        </Text>
        <Text style={[type.mono, styles.secondary]}>
          {t('mesob.turnProgress', { guessed: session.turnGuessed.length, left: session.basket.length })}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: progress, backgroundColor: urgent ? color.dangerUrgency : ACCENT },
          ]}
        />
      </View>

      <ScrollView style={styles.flex} showsVerticalScrollIndicator={false} contentContainerStyle={styles.slipArea}>
        <Surface accent={ACCENT} active contentStyle={styles.slipCard}>
          {paused ? (
            <Text style={[type.body, styles.secondary]}>{t('mesob.pausedHidden')}</Text>
          ) : (
            <>
              <Text style={[type.eyebrow, { color: ACCENT }]}>{rule.title}</Text>
              <Text style={styles.slipText} numberOfLines={3} adjustsFontSizeToFit>
                {slip?.text ?? ''}
              </Text>
            </>
          )}
        </Surface>
      </ScrollView>
    </SessionShell>
  );
}

function TurnSummaryPhase({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMesobSession();
  const playTimeUp = useSoundEffect(TIME_UP_SOUND, SOUND_VOLUME.result);
  const team = t(session.activeTeam === 'a' ? 'common.teamA' : 'common.teamB');

  useEffect(() => playTimeUp(), [playTimeUp]);

  return (
    <SessionShell
      eyebrow={t('mesob.time')}
      stage="summary"
      stages={STAGES}
      title={t('mesob.teamGot', { team, count: session.turnGuessed.length })}
      subtitle={
        session.turnGuessed.length
          ? t('mesob.fixSlip')
          : t('mesob.noneGuessed')
      }
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('mesob.nextTeam')} icon="chevronRight" onPress={() => apply(confirmTurn)} />}
    >
      <MesobScores session={session} activeTeam={session.activeTeam} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.guessList}>
        {session.turnGuessed.map((slipId) => (
          <PressableScale
            key={slipId}
            accessibilityRole="button"
            accessibilityLabel={`${slipById(session, slipId)?.text ?? ''}. Tap to put back.`}
            onPress={() => apply((current) => undoGuess(current, slipId))}
            haptic="selection"
            scaleTo={0.98}
            style={styles.guessRow}
          >
            <Icon name="checkCircle" size={20} color={color.success} />
            <Text style={[type.titleMd, styles.guessText]} numberOfLines={2}>
              {slipById(session, slipId)?.text ?? ''}
            </Text>
            <Text style={[type.label, styles.secondary]}>{t('mesob.undo')}</Text>
          </PressableScale>
        ))}
      </ScrollView>
    </SessionShell>
  );
}

function FinalPhase({ session }: { session: MesobSession }) {
  const { t } = useT();
  const { rematch, clearSession } = useMesobSession();
  const playWin = useSoundEffect(WIN_SOUND, SOUND_VOLUME.result);
  const headline =
    session.winner === 'tie'
      ? t('mesob.tie')
      : session.winner
        ? t('mesob.teamWins', { team: t(session.winner === 'a' ? 'common.teamA' : 'common.teamB') })
        : t('mesob.gameOver');

  useEffect(() => playWin(), [playWin]);

  return (
    <SessionShell
      eyebrow={t('mesob.empty')}
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="mesob" onPlayAgain={() => rematch()} onLeave={clearSession} replayHint={t('mesob.replayHint')} />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
        <ResultHero scene="celebrate" accent={ACCENT} title={headline} detail={session.winner === 'tie'
          ? t('mesob.tieDetail', { score: session.scores.a })
          : t('mesob.winDetail', { team: session.winner === 'a' || session.winner === 'b' ? t(session.winner === 'a' ? 'common.teamA' : 'common.teamB') : '', a: session.scores.a, b: session.scores.b })} />
        <MesobScores session={session} activeTeam={null} />
        <Surface contentStyle={styles.card}>
          <Text style={[type.eyebrow, styles.secondary]}>{t('mesob.contents')}</Text>
          <Text style={[type.body, styles.secondary]}>
            {session.slips.map((slip) => slip.text).join(' · ')}
          </Text>
        </Surface>
      </ScrollView>
    </SessionShell>
  );
}

export function MesobSessionView({ session }: { session: MesobSession }) {
  switch (session.phase) {
    case 'entry_handoff':
      return <EntryHandoff session={session} />;
    case 'entry':
      return <PrivateScreenGuard key={session.entryIndex} name={getMesobPlayerName(session, currentWriterId(session) ?? '')} accent={ACCENT}><EntryPhase session={session} /></PrivateScreenGuard>;
    case 'round_intro':
      return <RoundIntroPhase session={session} />;
    case 'turn_ready':
      return <TurnReadyPhase session={session} />;
    case 'playing':
    case 'paused':
      return <PlayingPhase session={session} />;
    case 'turn_summary':
      return <TurnSummaryPhase session={session} />;
    case 'final':
      return <FinalPhase session={session} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  stack: {
    gap: space[4],
    paddingBottom: space[4],
  },
  card: {
    padding: space[5],
    gap: space[3],
  },
  secondary: {
    color: color.textSecondary,
  },
  title: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  entryList: {
    gap: space[3],
    paddingBottom: space[6],
  },
  entryItem: {
    gap: space[1],
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: overlay.glass,
    paddingHorizontal: space[3],
    minHeight: 60,
  },
  inputIndex: {
    color: color.textMuted,
    width: 28,
    textAlign: 'center',
  },
  input: {
    flex: 1,
    color: color.textPrimary,
    paddingVertical: space[3],
  },
  problem: {
    color: color.dangerUrgency,
    paddingHorizontal: space[2],
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  timerDigits: {
    color: color.textPrimary,
    fontFamily: family.mono.bold,
    fontSize: 32,
    lineHeight: 38,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: alpha(color.textPrimary, 0.08),
    overflow: 'hidden',
    marginTop: space[2],
    marginBottom: space[4],
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  slipArea: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: space[2],
  },
  slipCard: {
    minHeight: 180,
    padding: space[6],
    gap: space[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  slipText: {
    ...type.brushHero,
    color: color.textPrimary,
    fontSize: 44,
    lineHeight: 54,
    textAlign: 'center',
  },
  correctButton: {
    minHeight: 64,
    borderRadius: radius.medium,
    backgroundColor: color.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    ...glow(color.success, 0.3, 16),
  },
  correctLabel: {
    color: color.void,
  },
  dim: {
    opacity: 0.4,
  },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
  guessList: {
    gap: space[2],
    paddingTop: space[4],
    paddingBottom: space[4],
  },
  guessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: alpha(color.success, 0.35),
    backgroundColor: alpha(color.success, 0.08),
  },
  guessText: {
    color: color.textPrimary,
    flex: 1,
  },
  finalHead: {
    alignItems: 'center',
    gap: space[3],
    paddingTop: space[2],
  },
});
