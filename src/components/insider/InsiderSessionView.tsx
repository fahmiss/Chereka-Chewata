import { preload } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getCategoryName } from '../../content/categories';
import { useInsiderSession } from '../../domain/insider/context';
import {
  accusePlayer,
  castVote,
  currentRevealPlayerId,
  currentVoterId,
  getInsiderPlayerName,
  hideRevealAndContinue,
  insiderVoteSummary,
  insiderWordText,
  quizTimedOut,
  readyToReveal,
  resolveGroupDeadlock,
  roleOf,
  startReveals,
  startVoting,
  suspects,
  voteSuspectOptions,
  wordFound,
} from '../../domain/insider/machine';
import type { InsiderSession } from '../../domain/insider/types';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { insiderResult } from '../../domain/shared/resultReasons';
import { MetaChip } from '../ui/Chip';
import { HoldHint, HoldToReveal, useHoldReveal } from '../session/HoldToReveal';
import { PassPhoneHandoff } from '../session/PassPhoneHandoff';
import { PlayerPicker } from '../session/PlayerPicker';
import { ReportCardButton } from '../session/ReportCardButton';
import { SessionShell } from '../session/SessionShell';
import { PrivateScreenGuard } from '../session/PrivateScreenGuard';
import { useCountdown, useSessionKeepAwake } from '../session/useCountdown';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { GlyphDisk } from '../ui/GlyphDisk';
import { useT } from '../../i18n';

const ACCENT = color.gameInsider;
const STAGES = ['roles', 'quiz', 'vote', 'result'] as const;
const TICK_SOUND = require('../../../assets/sounds/taboo-last-three.m4a');
const TIME_UP_SOUND = require('../../../assets/sounds/taboo-time-up.m4a');
const VERDICT_SOUND = require('../../../assets/sounds/verdict-sting.m4a');
const WIN_SOUND = require('../../../assets/sounds/result-win.m4a');
const LOSS_SOUND = require('../../../assets/sounds/result-loss.m4a');

void preload(TICK_SOUND);
void preload(TIME_UP_SOUND);
void preload(VERDICT_SOUND);
void preload(WIN_SOUND);
void preload(LOSS_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function wordFont(session: InsiderSession) {
  return session.contentLanguage !== 'en' ? { fontFamily: family.ethiopic.bold } : null;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function MasterIntroPhase({ session }: { session: InsiderSession }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const enter = useEnterAnimation(1, 16);
  const master = getInsiderPlayerName(session, session.masterId);
  return (
    <SessionShell
      eyebrow={t('insider.master')}
      stage="roles"
      stages={STAGES}
      scrollable
      centerContent
      instruction={t('insider.masterInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('insider.dealRoles')} icon="eye" onPress={() => apply(startReveals)} />}
    >
      <Animated.View style={[styles.center, enter]}>
        <GlyphDisk icon="search" accent={ACCENT} size={72} />
        <Text style={[type.brushHero, styles.focusHeadline]}>{master}</Text>
        <Text style={[type.titleMd, styles.primary]}>{t('insider.isMaster')}</Text>
        <Text style={[type.body, styles.secondaryCenter]}>
          {t('insider.everyoneRole')}
        </Text>
      </Animated.View>
    </SessionShell>
  );
}

function HandoffPhase({ session, kind }: { session: InsiderSession; kind: 'reveal' | 'vote' }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const playerId = kind === 'reveal' ? currentRevealPlayerId(session) : currentVoterId(session);
  return (
    <PassPhoneHandoff
      name={playerId ? getInsiderPlayerName(session, playerId) : t('insider.player')}
      index={(kind === 'reveal' ? session.revealIndex : session.voteIndex) + 1}
      total={kind === 'reveal' ? session.revealOrder.length : session.voteOrder.length}
      accent={ACCENT}
      eyebrow={t(kind === 'reveal' ? 'insider.secretRole' : session.runoffRound > 0 ? 'insider.runoffVote' : 'insider.privateVote')}
      stage={kind === 'reveal' ? 'roles' : 'vote'}
      stages={STAGES}
      onReady={() => apply(readyToReveal)}
      onEndGame={() => endGame(clearSession)}
    />
  );
}

function RevealPhase({ session }: { session: InsiderSession }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const { unlocked, unlock } = useHoldReveal(session.revealIndex);
  const playerId = currentRevealPlayerId(session) ?? '';
  const role = roleOf(session, playerId);
  const word = insiderWordText(session);

  return (
    <SessionShell
      eyebrow={t('insider.privateReveal', { n: session.revealIndex + 1, total: session.revealOrder.length })}
      stage="roles"
      stages={STAGES}
      title={getInsiderPlayerName(session, playerId)}
      headingStyle="context"
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        unlocked ? (
          <PrimaryButton
            label={t('insider.hideContinue')}
            icon="checkCircle"
            onPress={() => apply(hideRevealAndContinue)}
          />
        ) : (
          <HoldHint text={t('insider.holdRole')} />
        )
      }
    >
      <HoldToReveal
        accent={ACCENT}
        scrollable
        unlocked={unlocked}
        onUnlock={unlock}
        resetKey={session.revealIndex}
      >
        <Text style={[type.eyebrow, { color: color.brandPrimary }]}>
          {t(role === 'master' ? 'insider.youMaster' : role === 'insider' ? 'insider.youInsider' : 'insider.youCommon')}
        </Text>
        {role === 'common' ? (
          <>
            <Icon name="question" size={34} color={color.brandPrimary} strokeWidth={1.8} />
            <Text style={[type.body, styles.secretBody]}>
              {t('insider.commonRole')}
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.secretWord, wordFont(session)]} numberOfLines={2} adjustsFontSizeToFit>
              {word}
            </Text>
            <Text style={[type.body, styles.secretBody]}>
              {role === 'master'
                ? t('insider.masterRole')
                : t('insider.insiderRole')}
            </Text>
          </>
        )}
      </HoldToReveal>
    </SessionShell>
  );
}

function QuizPhase({ session }: { session: InsiderSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useInsiderSession();
  const master = getInsiderPlayerName(session, session.masterId);
  const playTick = useSoundEffect(TICK_SOUND, SOUND_VOLUME.soft);
  const playTimeUp = useSoundEffect(TIME_UP_SOUND, SOUND_VOLUME.result);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);

  useSessionKeepAwake();

  const { leftSeconds, getLeftMs } = useCountdown({
    durationMs: session.setup.timerSeconds * 1000,
    running: true,
    resetKey: 0,
    onExpire: () => {
      playTimeUp();
      apply(quizTimedOut);
    },
  });

  useEffect(() => {
    if (leftSeconds > 0 && leftSeconds <= 3) playTick();
  }, [leftSeconds, playTick]);

  const urgent = leftSeconds <= 30;

  return (
    <SessionShell
      eyebrow={t('insider.roleLabel')}
      stage="quiz"
      stages={STAGES}
      title={t('insider.masterTitle', { name: master })}
      headingStyle="context"
      scrollable
      centerContent
      instruction={t('insider.quizInstruction', { name: master })}
      accent={urgent ? color.dangerUrgency : ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <PrimaryButton
            label={t('insider.someoneSaid')}
            icon="checkCircle"
            onPress={() => apply((current) => wordFound(current, getLeftMs() / 1000))}
          />
          <SecondaryButton label={t('insider.giveUp')} quiet onPress={() => setConfirmGiveUp(true)} />
        </>
      }
    >
      <View style={styles.center}>
        <Text style={[type.brushHero, styles.focusHeadline, uiFont ? { fontFamily: uiFont } : null]}>{t('insider.findWord')}</Text>
        <Text style={[styles.clock, urgent && { color: color.dangerUrgency }]}>
          {formatClock(leftSeconds)}
        </Text>
        <MetaChip
          icon="layers"
          label={t('insider.category', { category: getCategoryName(session.word.category_id, session.contentLanguage) })}
          tint={ACCENT}
        />
        <Text style={[type.bodySm, styles.secondaryCenter]}>
          {t('insider.timeout')}
        </Text>
      </View>

      <Dialog
        visible={confirmGiveUp}
        icon="alert"
        accent={color.dangerUrgency}
        title={t('insider.giveUpTitle')}
        message={t('insider.giveUpMessage')}
        confirmLabel={t('insider.giveUp')}
        confirmTone="danger"
        cancelLabel={t('insider.keepAsking')}
        onConfirm={() => {
          setConfirmGiveUp(false);
          apply(quizTimedOut);
        }}
        onCancel={() => setConfirmGiveUp(false)}
      />
    </SessionShell>
  );
}

function DiscussionPhase({ session }: { session: InsiderSession }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const privateVotes = session.setup.votingMode === 'private';
  const enter = useEnterAnimation(1, 16);
  return (
    <SessionShell
      eyebrow={t('insider.wordFound')}
      stage="vote"
      stages={STAGES}
      title={t('insider.whoKnew')}
      headingStyle="context"
      scrollable
      centerContent
      instruction={t('insider.discuss')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t(privateVotes ? 'insider.startPrivate' : 'insider.chooseInsider')}
          icon="target"
          onPress={() => apply(startVoting)}
        />
      }
    >
      <Animated.View style={[styles.center, enter]}>
        <Text style={[type.eyebrow, { color: ACCENT }]}>{t('insider.wordWas')}</Text>
        <Text style={[styles.secretWord, wordFont(session)]} numberOfLines={2} adjustsFontSizeToFit>
          {insiderWordText(session)}
        </Text>
        {session.solvedWithSeconds !== null ? (
          <Text style={[type.mono, styles.secondary]}>
            {t('insider.foundWith', { time: formatClock(session.solvedWithSeconds) })}
          </Text>
        ) : null}
      </Animated.View>
    </SessionShell>
  );
}

function GroupAccusePhase({ session }: { session: InsiderSession }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <SessionShell
      eyebrow={t('insider.groupDecision')}
      stage="vote"
      stages={STAGES}
      title={t('insider.whoInsider')}
      headingStyle="context"
      instruction={t('insider.selectSuspect')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <PrimaryButton
            label={t('insider.accuse')}
            icon="target"
            disabled={!selected}
            onPress={() => {
              if (selected) apply((current) => accusePlayer(current, selected));
            }}
          />
          <SecondaryButton
            label={t('insider.deadlock')}
            quiet
            onPress={() => apply(resolveGroupDeadlock)}
          />
        </>
      }
    >
      <PlayerPicker
        players={suspects(session)}
        selectedId={selected}
        onSelect={setSelected}
        accent={ACCENT}
      />
    </SessionShell>
  );
}

function VotingSelectPhase({ session }: { session: InsiderSession }) {
  const { t } = useT();
  const { apply, clearSession } = useInsiderSession();
  const [selected, setSelected] = useState<string | null>(null);
  const voterId = currentVoterId(session);

  useEffect(() => {
    setSelected(null);
  }, [session.voteIndex, session.runoffRound]);

  return (
    <SessionShell
      eyebrow={t(session.runoffRound > 0 ? 'insider.runoffVote' : 'insider.yourVote')}
      stage="vote"
      stages={STAGES}
      title={voterId ? getInsiderPlayerName(session, voterId) : t('insider.player')}
      headingStyle="context"
      instruction={t('insider.voteInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t('insider.lockVote')}
          icon="lock"
          disabled={!selected}
          onPress={() => {
            if (selected) apply((current) => castVote(current, selected));
          }}
        />
      }
    >
      <PlayerPicker
        players={voteSuspectOptions(session)}
        selectedId={selected}
        onSelect={setSelected}
        accent={ACCENT}
      />
    </SessionShell>
  );
}

function ResultPhase({ session }: { session: InsiderSession }) {
  const { t, language } = useT();
  const { rematch, clearSession } = useInsiderSession();
  const [deckError, setDeckError] = useState(false);
  const playVerdict = useSoundEffect(VERDICT_SOUND, SOUND_VOLUME.result);
  const playWin = useSoundEffect(WIN_SOUND, SOUND_VOLUME.result);
  const playLoss = useSoundEffect(LOSS_SOUND, SOUND_VOLUME.result);
  const insider = getInsiderPlayerName(session, session.insiderId);
  const caught = session.winner === 'commons';
  const summary = insiderVoteSummary(session);
  const topVotes = summary.reduce((max, row) => Math.max(max, row.count), 0);

  useEffect(() => {
    const stopVerdict = playVerdict();
    let stopResult: (() => void) | undefined;
    const id = setTimeout(() => {
      stopResult = caught ? playWin() : playLoss();
    }, 500);
    return () => {
      clearTimeout(id);
      stopVerdict?.();
      stopResult?.();
    };
  }, [caught, playLoss, playVerdict, playWin]);

  const { title: headline, detail } = insiderResult(session, language);

  return (
    <SessionShell
      eyebrow={t('insider.result')}
      stage="result"
      stages={STAGES}
      accent={caught ? color.success : ACCENT}
      footer={
        <ResultActions gameId="insider" onPlayAgain={() => { if (!rematch()) setDeckError(true); }} onLeave={clearSession} replayHint={t('insider.replayHint')} />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
        <ResultHero scene={caught ? 'caught' : 'celebrate'} accent={ACCENT} title={headline} detail={detail} />

        <Surface accent={ACCENT} active contentStyle={styles.card}>
          <Text style={[type.eyebrow, { color: ACCENT }]}>{t('insider.roleLabel')}</Text>
          <Text style={[type.titleMd, styles.primary]}>{insider}</Text>
          <Text style={[type.eyebrow, { color: color.brandPrimary }]}>{t('insider.wordLabel')}</Text>
          <Text style={[type.titleMd, styles.primary, wordFont(session)]}>{insiderWordText(session)}</Text>
          <ReportCardButton game="insider" cardId={session.word.id} />
        </Surface>

        {summary.length > 0 ? (
          <Surface contentStyle={styles.card}>
            <Text style={[type.eyebrow, styles.muted]}>{t('insider.votes')}</Text>
            {summary.map((row) => (
              <View key={row.name} style={styles.voteRow}>
                <Text style={[type.label, styles.voteName]} numberOfLines={1}>
                  {row.name}
                </Text>
                <View style={styles.voteTrack}>
                  <View
                    style={[
                      styles.voteFill,
                      {
                        width: `${topVotes ? (row.count / topVotes) * 100 : 0}%`,
                        backgroundColor: row.count === topVotes ? ACCENT : alpha(color.textPrimary, 0.2),
                      },
                    ]}
                  />
                </View>
                <Text style={[type.numeric, styles.muted]}>{row.count}</Text>
              </View>
            ))}
          </Surface>
        ) : null}
      </ScrollView>

      <Dialog
        visible={deckError}
        moon="caught"
        accent={color.brandPrimary}
        title={t('insider.rematchError')}
        message={t('insider.noWords')}
        confirmLabel={t('common.gotIt')}
        confirmTone="honey"
        onConfirm={() => setDeckError(false)}
      />
    </SessionShell>
  );
}

export function InsiderSessionView({ session }: { session: InsiderSession }) {
  switch (session.phase) {
    case 'master_intro':
      return <MasterIntroPhase session={session} />;
    case 'handoff':
      return <HandoffPhase session={session} kind="reveal" />;
    case 'reveal':
      return <RevealPhase session={session} />;
    case 'quiz':
      return <QuizPhase session={session} />;
    case 'discussion':
      return <DiscussionPhase session={session} />;
    case 'group_accuse':
      return <GroupAccusePhase session={session} />;
    case 'voting_handoff':
      return <HandoffPhase session={session} kind="vote" />;
    case 'voting_select':
      return <PrivateScreenGuard name={getInsiderPlayerName(session, currentVoterId(session) ?? '')} accent={ACCENT}><VotingSelectPhase session={session} /></PrivateScreenGuard>;
    case 'result':
      return <ResultPhase session={session} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  stack: {
    gap: space[4],
    paddingBottom: space[4],
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
  },
  card: {
    padding: space[4],
    gap: space[2],
  },
  primary: {
    color: color.textPrimary,
  },
  secondary: {
    color: color.textSecondary,
  },
  secondaryCenter: {
    color: color.textSecondary,
    textAlign: 'center',
  },
  muted: {
    color: color.textMuted,
  },
  titleCenter: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  secretWord: {
    color: color.textPrimary,
    fontFamily: family.display.black,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  secretBody: {
    color: color.textSecondary,
    textAlign: 'center',
  },
  clock: {
    color: color.textPrimary,
    fontFamily: family.mono.bold,
    fontSize: 48,
    lineHeight: 56,
  },
  focusHeadline: { color: ACCENT, fontSize: 40, lineHeight: 49, textAlign: 'center', paddingHorizontal: space[1], paddingVertical: space[2] },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
  voteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  voteName: {
    color: color.textPrimary,
    width: 88,
  },
  voteTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: alpha(color.textPrimary, 0.08),
    overflow: 'hidden',
  },
  voteFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});
