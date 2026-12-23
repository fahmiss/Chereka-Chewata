import { preload } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GIMBAR_TILT_SUPPORTED, useGimbarSession } from '../../domain/gimbar/context';
import {
  beginTurn,
  cardText,
  confirmSummary,
  currentGuesserId,
  currentRound,
  expireTurn,
  getGimbarPlayerName,
  gimbarStandings,
  markCard,
  pauseTurn,
  resumeTurn,
  togglePlay,
  turnCorrectCount,
} from '../../domain/gimbar/machine';
import type { GimbarResult, GimbarSession } from '../../domain/gimbar/types';
import { hapticImpact, hapticSuccess } from '../../theme/haptics';
import { useAppLayout } from '../../theme/layout';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, mix, overlay, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { leaders, Standings } from '../session/Scoreboards';
import { ReportCardButton } from '../session/ReportCardButton';
import { SessionShell } from '../session/SessionShell';
import { useCountdown, useSessionKeepAwake } from '../session/useCountdown';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { useMotionAvailable, useTilt } from './useTilt';
import { GlyphDisk } from '../ui/GlyphDisk';
import { useT } from '../../i18n';
import { ScreenFrame } from '../ui/ScreenFrame';

const ACCENT = color.gameGimbar;
const STAGES = ['ready', 'play', 'summary', 'result'] as const;
const FLASH_MS = 650;
const CORRECT_SOUND = require('../../../assets/sounds/taboo-correct.m4a');
const PASS_SOUND = require('../../../assets/sounds/gimbar-pass.m4a');
const COUNT_SOUND = require('../../../assets/sounds/most-likely-count.m4a');
const GO_SOUND = require('../../../assets/sounds/most-likely-point.m4a');
const TICK_SOUND = require('../../../assets/sounds/taboo-last-three.m4a');
const TIME_UP_SOUND = require('../../../assets/sounds/taboo-time-up.m4a');

void preload(CORRECT_SOUND);
void preload(PASS_SOUND);
void preload(COUNT_SOUND);
void preload(GO_SOUND);
void preload(TICK_SOUND);
void preload(TIME_UP_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function useTiltActive(session: GimbarSession): boolean {
  const wantsTilt = session.setup.control === 'tilt' && GIMBAR_TILT_SUPPORTED;
  return useMotionAvailable(wantsTilt) === true;
}

/**
 * Lays its children out landscape. On a portrait stage the block is turned a
 * quarter clockwise, so the room reads it with the phone held sideways.
 * Wide screens keep that stage inside the same content column as the rest of
 * the app, so a laptop does not stretch the forehead card across the window.
 */
function LandscapeStage({ background, children }: { background: string; children: ReactNode }) {
  const { contentWidth, windowHeight, windowWidth, wide } = useAppLayout();
  const width = wide ? contentWidth : windowWidth;
  const height = windowHeight;
  const rotate = height > width;
  return (
    <View style={[styles.stageRoot, { backgroundColor: background }]}>
      <ScreenFrame>
        <View style={styles.stage}>
          <View
            style={
              rotate
                ? { width: height, height: width, transform: [{ rotate: '90deg' }] }
                : { width, height }
            }
          >
            {children}
          </View>
        </View>
      </ScreenFrame>
    </View>
  );
}

function ControlsHint({ tilt }: { tilt: boolean }) {
  const { t, uiFont } = useT();
  return (
    <View style={styles.hintRow}>
      <View style={styles.hintItem}>
        <Icon name={tilt ? 'chevronDown' : 'chevronRight'} size={18} color={color.success} />
        <Text style={[type.bodySm, styles.hintText, uiFont ? { fontFamily: uiFont } : null]}>
          {t(tilt ? 'gimbar.tiltGotIt' : 'gimbar.tapGotIt')}
        </Text>
      </View>
      <View style={styles.hintItem}>
        <Icon name={tilt ? 'chevronUp' : 'arrowLeft'} size={18} color={color.brandPrimary} />
        <Text style={[type.bodySm, styles.hintText, uiFont ? { fontFamily: uiFont } : null]}>
          {t(tilt ? 'gimbar.tiltPass' : 'gimbar.tapPass')}
        </Text>
      </View>
    </View>
  );
}

function ReadyPhase({ session }: { session: GimbarSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useGimbarSession();
  const [placing, setPlacing] = useState(false);
  const tilt = useTiltActive(session);
  const name = getGimbarPlayerName(session, currentGuesserId(session));
  const rounds = session.setup.roundsPerPlayer;
  const enter = useEnterAnimation(1, 16);
  const standings = gimbarStandings(session);
  const wantedTilt = session.setup.control === 'tilt' && GIMBAR_TILT_SUPPORTED;

  if (placing) {
    return <PlacingCountdown name={name} onDone={() => apply(beginTurn)} />;
  }

  return (
    <SessionShell
      eyebrow={
        rounds > 1
          ? t('gimbar.roundTurn', { round: currentRound(session), rounds, turn: session.turnIndex + 1, total: session.totalTurns })
          : t('gimbar.turn', { turn: session.turnIndex + 1, total: session.totalTurns })
      }
      stage="ready"
      stages={STAGES}
      title={t('gimbar.nameGuesses', { name })}
      headingStyle="context"
      instruction={t('gimbar.roomInstruction')}
      scrollable
      centerContent
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t('gimbar.startSeconds', { seconds: session.setup.turnSeconds })}
          icon="clock"
          onPress={() => setPlacing(true)}
        />
      }
    >
      <Animated.View style={[styles.readyBody, enter]}>
        <Text style={[type.brushHero, styles.readyHeadline, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.phoneToForehead')}</Text>
        <Surface accent={ACCENT} active contentStyle={styles.readyCard}>
          <Text style={[type.eyebrow, { color: ACCENT }, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.controls')}</Text>
          <ControlsHint tilt={tilt} />
          {wantedTilt && !tilt ? (
            <Text style={[type.bodySm, styles.muted]}>
              {t('gimbar.motionFallback')}
            </Text>
          ) : null}
          <Text style={[type.bodySm, styles.muted]}>
            {t('gimbar.turnPhone')}
          </Text>
        </Surface>
        {session.turnIndex > 0 ? (
          <Standings rows={standings} accent={ACCENT} />
        ) : null}
      </Animated.View>
    </SessionShell>
  );
}

/** "Put it on your forehead" 3-2-1, shown sideways before the first card. */
function PlacingCountdown({ name, onDone }: { name: string; onDone: () => void }) {
  const { t, uiFont } = useT();
  const [count, setCount] = useState(3);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const playCount = useSoundEffect(COUNT_SOUND, SOUND_VOLUME.cue);
  const playGo = useSoundEffect(GO_SOUND, SOUND_VOLUME.result);
  useSessionKeepAwake();

  useEffect(() => {
    if (count <= 0) {
      playGo();
      onDoneRef.current();
      return;
    }
    playCount();
    hapticImpact(count === 1 ? 'medium' : 'light');
    const id = setTimeout(() => setCount((value) => value - 1), 1000);
    return () => clearTimeout(id);
  }, [count, playCount, playGo]);

  return (
    <LandscapeStage background={color.background}>
      <View style={styles.centerFill}>
        <Text style={[type.eyebrow, { color: ACCENT }, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.onForehead', { name })}</Text>
        <Text style={styles.countdown}>{Math.max(count, 1)}</Text>
        <Text style={[type.body, styles.muted, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.screenRoom')}</Text>
      </View>
    </LandscapeStage>
  );
}

function PlayingPhase({ session }: { session: GimbarSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useGimbarSession();
  const paused = session.phase === 'paused';
  const tilt = useTiltActive(session);
  const [flash, setFlash] = useState<GimbarResult | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playCorrect = useSoundEffect(CORRECT_SOUND, SOUND_VOLUME.cue);
  const playPass = useSoundEffect(PASS_SOUND, SOUND_VOLUME.soft);
  const playTick = useSoundEffect(TICK_SOUND, SOUND_VOLUME.soft);
  const name = getGimbarPlayerName(session, currentGuesserId(session));

  useSessionKeepAwake(!paused);

  const { leftSeconds } = useCountdown({
    durationMs: session.setup.turnSeconds * 1000,
    running: !paused,
    resetKey: session.turnIndex,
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

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  const mark = (result: GimbarResult) => {
    if (flash || paused || !session.currentCard) return;
    if (result === 'correct') {
      playCorrect();
      hapticSuccess();
    } else {
      playPass();
      hapticImpact('medium');
    }
    setFlash(result);
    apply((current) => markCard(current, result));
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  };

  useTilt(tilt && !paused && !flash, mark);

  if (paused) {
    return (
      <SessionShell
        eyebrow={t('gimbar.paused')}
        stage="play"
        stages={STAGES}
        title={t('gimbar.turnPaused', { name })}
        subtitle={t('gimbar.pauseStatus', { seconds: leftSeconds, count: turnCorrectCount(session) })}
        accent={ACCENT}
        onEndGame={() => endGame(clearSession)}
        footer={
          <>
            <PrimaryButton label={t('gimbar.resume')} icon="clock" onPress={() => apply(resumeTurn)} />
            <SecondaryButton label={t('gimbar.endTurn')} onPress={() => apply(expireTurn)} />
          </>
        }
      >
        <View style={styles.centerFill}>
          <GlyphDisk icon="pause" accent={ACCENT} size={96} />
          <Text style={[type.body, styles.muted, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.hiddenPaused')}</Text>
        </View>
      </SessionShell>
    );
  }

  const background =
    flash === 'correct'
      ? alpha(color.success, 0.92)
      : flash === 'pass'
        ? alpha(color.brandPrimary, 0.92)
        : mix(color.background, ACCENT, 0.2);
  const urgent = leftSeconds <= 10;
  const text = session.currentCard ? cardText(session, session.currentCard) : '';

  return (
    <LandscapeStage background={background}>
      <View style={styles.playFill}>
        {!tilt ? (
          <View style={styles.tapLayer} pointerEvents={flash ? 'none' : 'auto'}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('gimbar.pass')}
              onPress={() => mark('pass')}
              style={styles.tapZone}
            >
              <View style={[styles.tapLabel, styles.tapPass]}>
                <Icon name="arrowLeft" size={20} color={color.brandPrimary} />
                <Text style={[type.button, { color: color.brandPrimary }, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.pass')}</Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('gimbar.gotIt')}
              onPress={() => mark('correct')}
              style={styles.tapZone}
            >
              <View style={[styles.tapLabel, styles.tapCorrect]}>
                <Text style={[type.button, { color: color.success }, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.gotIt')}</Text>
                <Icon name="check" size={20} color={color.success} />
              </View>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.playTop} pointerEvents="box-none">
          <Text style={[styles.timer, urgent && !flash && { color: color.dangerUrgency }]}>
            {String(leftSeconds).padStart(2, '0')}
          </Text>
          <Text style={[type.eyebrow, styles.score, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.gotCount', { count: turnCorrectCount(session) })}</Text>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('gimbar.pauseTurn')}
            onPress={() => apply(pauseTurn)}
            haptic="selection"
            scaleTo={0.92}
            style={styles.pauseButton}
          >
            <Icon name="pause" size={20} color={color.textPrimary} strokeWidth={2.4} />
          </PressableScale>
        </View>

        <View style={styles.cardArea} pointerEvents="none">
          {flash ? (
            <Text style={[styles.flashText, uiFont ? { fontFamily: uiFont } : null]}>{t(flash === 'correct' ? 'gimbar.gotIt' : 'gimbar.pass')}</Text>
          ) : (
            <Text
              style={[
                styles.cardText,
                session.contentLanguage !== 'en' ? { fontFamily: family.ethiopic.bold } : null,
              ]}
              numberOfLines={3}
              adjustsFontSizeToFit
              minimumFontScale={0.4}
            >
              {text}
            </Text>
          )}
        </View>

        {tilt ? (
          <Text style={[type.eyebrow, styles.tiltNote, uiFont ? { fontFamily: uiFont } : null]}>{t('gimbar.tiltNote')}</Text>
        ) : null}
      </View>
    </LandscapeStage>
  );
}

function SummaryPhase({ session }: { session: GimbarSession }) {
  const { t } = useT();
  const { apply, clearSession } = useGimbarSession();
  const playTimeUp = useSoundEffect(TIME_UP_SOUND, SOUND_VOLUME.result);
  const name = getGimbarPlayerName(session, currentGuesserId(session));
  const last = session.turnIndex + 1 >= session.totalTurns;
  const correct = turnCorrectCount(session);

  useEffect(() => playTimeUp(), [playTimeUp]);

  return (
    <SessionShell
      eyebrow={t('gimbar.time')}
      stage="summary"
      stages={STAGES}
      title={t('gimbar.nameGot', { name, count: correct })}
      subtitle={
        session.plays.length ? t('gimbar.fixMistake') : t('gimbar.noCardsTurn')
      }
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t(last ? 'gimbar.seeResults' : 'gimbar.nextPlayer')}
          icon="chevronRight"
          onPress={() => apply(confirmSummary)}
        />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.playList}>
        {session.plays.map((play, index) => {
          const ok = play.result === 'correct';
          return (
            <PressableScale
              key={`${play.cardId}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={t('gimbar.cardA11y', { card: play.text, result: t(ok ? 'gimbar.gotIt' : 'gimbar.passed') })}
              onPress={() => apply((current) => togglePlay(current, index))}
              haptic="selection"
              scaleTo={0.98}
              style={[
                styles.playRow,
                ok && { borderColor: alpha(color.success, 0.45), backgroundColor: alpha(color.success, 0.1) },
              ]}
            >
              <Icon
                name={ok ? 'checkCircle' : 'close'}
                size={20}
                color={ok ? color.success : color.textMuted}
              />
              <Text
                style={[type.titleMd, ok ? styles.playText : styles.playTextMuted]}
                numberOfLines={2}
              >
                {play.text}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      {session.plays[0] ? <ReportCardButton game="gimbar" cardId={session.plays[session.plays.length - 1]!.cardId} /> : null}
    </SessionShell>
  );
}

function FinalPhase({ session }: { session: GimbarSession }) {
  const { t } = useT();
  const { rematch, clearSession } = useGimbarSession();
  const [deckError, setDeckError] = useState(false);
  const rows = gimbarStandings(session);
  const top = leaders(rows);
  const headline =
    top.length === 0
      ? t('gimbar.noPoints')
      : top.length === 1
        ? t('gimbar.wins', { name: top[0]!.name })
        : t('gimbar.tie');

  return (
    <SessionShell
      eyebrow={t('gimbar.final')}
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="gimbar" onPlayAgain={() => { if (!rematch()) setDeckError(true); }} onLeave={clearSession} />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.finalScroll}>
        <ResultHero scene="celebrate" accent={ACCENT} title={headline} detail={top.length
          ? t(top.length > 1 ? 'gimbar.sharedHighest' : 'gimbar.highest', { names: top.map((row) => row.name).join(', '), score: top[0]!.score })
          : t('gimbar.noneCorrect')} />
        <Standings rows={rows} accent={ACCENT} />
      </ScrollView>

      <Dialog
        visible={deckError}
        moon="caught"
        accent={color.brandPrimary}
        title={t('gimbar.rematchError')}
        message={t('gimbar.noMatchingCards')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setDeckError(false)}
      />
    </SessionShell>
  );
}

export function GimbarSessionView({ session }: { session: GimbarSession }) {
  switch (session.phase) {
    case 'ready':
      return <ReadyPhase session={session} />;
    case 'playing':
    case 'paused':
      return <PlayingPhase session={session} />;
    case 'summary':
      return <SummaryPhase session={session} />;
    case 'final':
      return <FinalPhase session={session} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  stageRoot: {
    ...StyleSheet.absoluteFill,
  },
  stage: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    padding: space[6],
  },
  countdown: {
    color: color.textPrimary,
    fontFamily: family.display.black,
    fontSize: 140,
    lineHeight: 150,
  },
  muted: {
    color: color.textMuted,
    textAlign: 'center',
  },
  readyBody: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space[4],
  },
  readyHeadline: { color: ACCENT, fontSize: 36, lineHeight: 44, textAlign: 'center', paddingHorizontal: space[1], paddingVertical: space[2] },
  readyCard: {
    padding: space[5],
    gap: space[3],
  },
  hintRow: {
    gap: space[2],
  },
  hintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  hintText: {
    color: color.textSecondary,
    flex: 1,
  },
  playFill: {
    flex: 1,
    paddingHorizontal: space[10],
    paddingVertical: space[5],
  },
  playTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  timer: {
    color: color.textPrimary,
    fontFamily: family.mono.bold,
    fontSize: 36,
    lineHeight: 40,
  },
  score: {
    color: color.textPrimary,
    flex: 1,
  },
  pauseButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: overlay.glassStrong,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[4],
  },
  cardText: {
    ...type.brushHero,
    color: color.textPrimary,
    fontSize: 76,
    lineHeight: 88,
    textAlign: 'center',
    paddingHorizontal: 6,
    textShadowColor: alpha(ACCENT, 0.45),
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  flashText: {
    ...type.brushHero,
    color: color.void,
    fontSize: 84,
    lineHeight: 96,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  tapLayer: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
  },
  tapZone: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: space[5],
  },
  tapLabel: {
    minHeight: 48,
    paddingHorizontal: space[5],
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  tapPass: {
    borderColor: alpha(color.brandPrimary, 0.4),
    backgroundColor: alpha(color.brandPrimary, 0.1),
  },
  tapCorrect: {
    borderColor: alpha(color.success, 0.45),
    backgroundColor: alpha(color.success, 0.12),
  },
  tiltNote: {
    color: color.textMuted,
    textAlign: 'center',
  },
  playList: {
    gap: space[2],
    paddingBottom: space[4],
  },
  playRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: overlay.glass,
  },
  playText: {
    color: color.textPrimary,
    flex: 1,
  },
  playTextMuted: {
    color: color.textMuted,
    flex: 1,
    textDecorationLine: 'line-through',
  },
  finalScroll: {
    gap: space[5],
    paddingBottom: space[4],
  },
  finalHead: {
    alignItems: 'center',
    gap: space[3],
    paddingTop: space[2],
  },
  title: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
});
