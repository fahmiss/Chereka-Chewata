import { preload } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMizanSession } from '../../domain/mizan/context';
import {
  answerTurnPending,
  beginPeek,
  currentPsychicId,
  finishPeek,
  getMizanPlayerName,
  lockGuess,
  makeCall,
  nextTurn,
  setGuess,
  skipSpectrum,
  spectrumEnds,
  teamIds,
  tiedAtTarget,
  togetherMaxScore,
} from '../../domain/mizan/machine';
import { MIZAN_MAX_POINTS, type MizanSession } from '../../domain/mizan/types';
import { otherTeam } from '../../domain/shared/utils';
import { hapticImpact, hapticSuccess } from '../../theme/haptics';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, radius, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { HoldHint, HoldToReveal, useHoldReveal } from '../session/HoldToReveal';
import { PassPhoneHandoff } from '../session/PassPhoneHandoff';
import { TeamScoreStrip } from '../session/Scoreboards';
import { ReportCardButton } from '../session/ReportCardButton';
import { SessionShell } from '../session/SessionShell';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { MizanDial } from './MizanDial';
import { useT } from '../../i18n';

const ACCENT = color.gameMizan;
const STAGES = ['peek', 'guess', 'reveal', 'result'] as const;
const REVEAL_SOUND = require('../../../assets/sounds/mizan-reveal.m4a');
const WIN_SOUND = require('../../../assets/sounds/result-win.m4a');

void preload(REVEAL_SOUND);
void preload(WIN_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function SpectrumLabels({ session }: { session: MizanSession }) {
  const { left, right } = spectrumEnds(session);
  return (
    <View style={styles.ends}>
      <Text style={[styles.end, styles.endLeft]} numberOfLines={3}>
        ← {left}
      </Text>
      <Text style={[styles.end, styles.endRight]} numberOfLines={3}>
        {right} →
      </Text>
    </View>
  );
}

/** "Abel", "Abel and Leila", "Abel, Leila and Yonas". */
function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function ScoreLine({ session, compact = false }: { session: MizanSession; compact?: boolean }) {
  const { t } = useT();
  if (session.setup.mode === 'teams') {
    const names = (team: 'a' | 'b') =>
      teamIds(session, team).map((id) => getMizanPlayerName(session, id));
    return (
      <TeamScoreStrip
        scores={session.scores}
        activeTeam={session.activeTeam}
        accent={ACCENT}
        compact={compact}
        // Who's on which side, so the table knows whose turn it is to guess.
        members={{ a: names('a'), b: names('b') }}
        highlightName={getMizanPlayerName(session, currentPsychicId(session))}
      />
    );
  }
  return (
    <Text style={[type.mono, styles.secondary]}>
      {t('mizan.roundPoints', { round: session.turnNumber + 1, total: session.setup.rounds, points: session.scores.a })}
    </Text>
  );
}

function HandoffPhase({ session }: { session: MizanSession }) {
  const { t, language } = useT();
  const teamName = (team: 'a' | 'b') => t(team === 'a' ? 'common.teamA' : 'common.teamB');
  const { apply, clearSession } = useMizanSession();
  const psychic = getMizanPlayerName(session, currentPsychicId(session));
  const teams = session.setup.mode === 'teams';
  const team = teamIds(session, session.activeTeam);
  const psychicId = currentPsychicId(session);
  const teammates = team.filter((id) => id !== psychicId).map((id) => getMizanPlayerName(session, id));
  // Teams: say who's on the guessing side, so nobody has to remember the split.
  const note =
    teams && teammates.length
      ? t('mizan.teamNote', { psychic, team: teamName(session.activeTeam), names: language === 'am' ? teammates.join('፣ ') : listNames(teammates) })
      : t('mizan.everyoneNote');
  return (
    <PassPhoneHandoff
      name={psychic}
      // Teams: which teammate is psychic. Together: which round this is.
      index={teams ? (session.psychicIndex[session.activeTeam] % team.length) + 1 : session.turnNumber + 1}
      total={teams ? team.length : session.setup.rounds}
      accent={ACCENT}
      eyebrow={teams ? t('mizan.teamPsychic', { team: teamName(session.activeTeam) }) : t('mizan.psychic')}
      stage="peek"
      stages={STAGES}
      note={note}
      readyLabel={t('mizan.imPsychic')}
      onReady={() => apply(beginPeek)}
      onEndGame={() => endGame(clearSession)}
    />
  );
}

function PeekPhase({ session }: { session: MizanSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMizanSession();
  const { unlocked, unlock } = useHoldReveal(`${session.turnNumber}-${session.spectrum.id}`);
  const psychic = getMizanPlayerName(session, currentPsychicId(session));

  return (
    <SessionShell
      eyebrow={t('mizan.privatePeek')}
      stage="peek"
      stages={STAGES}
      title={psychic}
      headingStyle="context"
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        unlocked ? (
          <>
            <PrimaryButton label={t('mizan.hideClue')} icon="eye" onPress={() => apply(finishPeek)} />
            <SecondaryButton label={t('mizan.newCard')} quiet onPress={() => apply(skipSpectrum)} />
          </>
        ) : (
          <HoldHint text={t('mizan.holdTarget')} />
        )
      }
    >
      <HoldToReveal
        accent={ACCENT}
        unlocked={unlocked}
        onUnlock={unlock}
        resetKey={`${session.turnNumber}-${session.spectrum.id}`}
      >
        <ScrollView style={styles.peekScroll} contentContainerStyle={styles.peekInner} showsVerticalScrollIndicator={false}>
          <MizanDial accent={ACCENT} target={session.target} />
          <SpectrumLabels session={session} />
          <Text style={[type.bodySm, styles.secondaryCenter]}>
            {t('mizan.clueHint')}
          </Text>
        </ScrollView>
      </HoldToReveal>
    </SessionShell>
  );
}

function GuessPhase({ session }: { session: MizanSession }) {
  const { t } = useT();
  const teamName = (team: 'a' | 'b') => t(team === 'a' ? 'common.teamA' : 'common.teamB');
  const { apply, clearSession } = useMizanSession();
  const psychic = getMizanPlayerName(session, currentPsychicId(session));
  const teams = session.setup.mode === 'teams';

  return (
    <SessionShell
      eyebrow={teams ? t('mizan.teamGuessing', { team: teamName(session.activeTeam) }) : t('mizan.everyoneGuessing')}
      stage="guess"
      stages={STAGES}
      title={t('mizan.giveClue', { name: psychic })}
      headingStyle="context"
      scrollable
      centerContent
      instruction={
        teams
          ? t('mizan.teamGuessInstruction')
          : t('mizan.togetherInstruction')
      }
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <View style={styles.row}>
            <View style={styles.half}>
              <SecondaryButton
                label="−1"
                onPress={() => apply((current) => setGuess(current, current.guess - 1))}
              />
            </View>
            <View style={styles.half}>
              <SecondaryButton
                label="+1"
                onPress={() => apply((current) => setGuess(current, current.guess + 1))}
              />
            </View>
          </View>
          <PrimaryButton label={t('mizan.lock')} icon="lock" onPress={() => apply(lockGuess)} />
        </>
      }
    >
      <View style={styles.stack}>
        <ScoreLine session={session} compact />
        <MizanDial
          accent={ACCENT}
          needle={session.guess}
          onChange={(value) => apply((current) => setGuess(current, value))}
        />
        <SpectrumLabels session={session} />
        <ReportCardButton game="mizan" cardId={session.spectrum.id} onReported={() => apply(skipSpectrum)} />
      </View>
    </SessionShell>
  );
}

function CallPhase({ session }: { session: MizanSession }) {
  const { t } = useT();
  const { apply, clearSession } = useMizanSession();
  const opponentId = otherTeam(session.activeTeam);
  const opponents = t(opponentId === 'a' ? 'common.teamA' : 'common.teamB');

  return (
    <SessionShell
      eyebrow={t('mizan.teamCall', { team: opponents })}
      stage="guess"
      stages={STAGES}
      title={t('mizan.leftRight')}
      headingStyle="context"
      instruction={t('mizan.callInstruction', { team: opponents })}
      scrollable
      centerContent
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <View style={styles.row}>
          <View style={styles.half}>
            <SecondaryButton
              label={t('mizan.left')}
              onPress={() => apply((current) => makeCall(current, 'left'))}
            />
          </View>
          <View style={styles.half}>
            <SecondaryButton
              label={t('mizan.right')}
              onPress={() => apply((current) => makeCall(current, 'right'))}
            />
          </View>
        </View>
      }
    >
      <View style={styles.stack}>
        <ScoreLine session={session} compact />
        <MizanDial accent={ACCENT} needle={session.guess} />
        <SpectrumLabels session={session} />
      </View>
    </SessionShell>
  );
}

function RevealPhase({ session }: { session: MizanSession }) {
  const { t } = useT();
  const teamName = (team: 'a' | 'b') => t(team === 'a' ? 'common.teamA' : 'common.teamB');
  const { apply, clearSession } = useMizanSession();
  const playReveal = useSoundEffect(REVEAL_SOUND, SOUND_VOLUME.result);
  const enter = useEnterAnimation(1, 12);
  const points = session.result?.points ?? 0;
  const teams = session.setup.mode === 'teams';

  useEffect(() => {
    if (points === MIZAN_MAX_POINTS) hapticSuccess();
    else hapticImpact('medium');
    return playReveal();
  }, [playReveal, points]);

  const headline =
    points === MIZAN_MAX_POINTS
      ? t('mizan.bullseye')
      : points > 0
        ? t('mizan.points', { points })
        : t('mizan.missed');
  const detail = teams
    ? `${t('mizan.teamScore', { team: teamName(session.activeTeam), points })}${
        session.result?.opponentPoint
          ? t('mizan.callPoint', { team: teamName(otherTeam(session.activeTeam)) })
          : ''
      }`
    : t('mizan.pointsSoFar', { points: session.scores.a });
  const status = answerTurnPending(session)
    ? t('mizan.answerTurn', { team: teamName('b') })
    : tiedAtTarget(session)
      ? t('mizan.tiedTarget')
      : null;

  return (
    <SessionShell
      eyebrow={t('mizan.reveal')}
      scrollable
      centerContent
      stage="reveal"
      stages={STAGES}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('mizan.nextTurn')} icon="chevronRight" onPress={() => apply(nextTurn)} />}
    >
      <View style={styles.stack}>
        <Animated.View style={[styles.revealHead, enter]}>
          <Text style={[type.displayLg, styles.title]}>{headline}</Text>
          <Text style={[type.body, styles.secondaryCenter]}>{detail}</Text>
          {status ? <Text style={[type.bodyStrong, { color: ACCENT }]}>{status}</Text> : null}
        </Animated.View>
        <MizanDial accent={ACCENT} target={session.target} needle={session.guess} />
        <SpectrumLabels session={session} />
        {teams ? <ScoreLine session={session} compact /> : null}
      </View>
    </SessionShell>
  );
}

function FinalPhase({ session }: { session: MizanSession }) {
  const { t } = useT();
  const teamName = (team: 'a' | 'b') => t(team === 'a' ? 'common.teamA' : 'common.teamB');
  const { rematch, clearSession } = useMizanSession();
  const [deckError, setDeckError] = useState(false);
  const playWin = useSoundEffect(WIN_SOUND, SOUND_VOLUME.result);
  const teams = session.setup.mode === 'teams';
  const max = togetherMaxScore(session);

  useEffect(() => playWin(), [playWin]);

  const headline = teams
    ? session.winner === 'a' || session.winner === 'b'
      ? t('mizan.teamWins', { team: teamName(session.winner) })
      : t('mizan.gameOver')
    : `${session.scores.a} / ${max}`;
  const verdict = teams
    ? t('mizan.inSync')
    : session.scores.a >= max * 0.75
      ? t('mizan.remarkable')
      : session.scores.a >= max * 0.5
        ? t('mizan.mostlySync')
        : t('mizan.argue');

  return (
    <SessionShell
      eyebrow={t('mizan.final')}
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="mizan" onPlayAgain={() => { if (!rematch()) setDeckError(true); }} onLeave={clearSession} />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
        <ResultHero scene="celebrate" accent={ACCENT} title={headline} detail={teams
          ? t('mizan.teamFinal', { a: session.scores.a, b: session.scores.b, target: session.setup.pointsToWin })
          : t('mizan.togetherFinal', { score: session.scores.a, max, rounds: session.setup.rounds, verdict })} />
        {teams ? (
          <>
            <TeamScoreStrip scores={session.scores} activeTeam={null} accent={ACCENT} />
            <Surface contentStyle={styles.card}>
              {(['a', 'b'] as const).map((team) => (
                <Text key={team} style={[type.bodySm, styles.secondary]}>
                  {teamName(team)}:{' '}
                  {teamIds(session, team)
                    .map((id) => getMizanPlayerName(session, id))
                    .join(', ')}
                </Text>
              ))}
            </Surface>
          </>
        ) : null}
      </ScrollView>

      {deckError ? (
        <Text style={[type.bodySm, styles.error]}>{t('mizan.noCards')}</Text>
      ) : null}
    </SessionShell>
  );
}

export function MizanSessionView({ session }: { session: MizanSession }) {
  switch (session.phase) {
    case 'handoff':
      return <HandoffPhase session={session} />;
    case 'peek':
      return <PeekPhase session={session} />;
    case 'guess':
      return <GuessPhase session={session} />;
    case 'call':
      return <CallPhase session={session} />;
    case 'reveal':
      return <RevealPhase session={session} />;
    case 'final':
      return <FinalPhase session={session} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  peekScroll: { flex: 1, width: '100%' },
  stack: {
    gap: space[4],
    paddingBottom: space[4],
  },
  peekInner: {
    width: '100%',
    gap: space[3],
  },
  ends: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space[4],
  },
  end: {
    ...type.brushTitle,
    fontSize: 19,
    lineHeight: 25,
    flex: 1,
  },
  endLeft: {
    color: color.textPrimary,
  },
  endRight: {
    color: ACCENT,
    textAlign: 'right',
    paddingRight: 3,
  },
  secondary: {
    color: color.textSecondary,
  },
  secondaryCenter: {
    color: color.textSecondary,
    textAlign: 'center',
  },
  title: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  revealHead: {
    alignItems: 'center',
    gap: space[2],
  },
  card: {
    padding: space[4],
    gap: space[2],
  },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
  error: {
    color: color.dangerUrgency,
    textAlign: 'center',
    padding: space[2],
    borderRadius: radius.medium,
    backgroundColor: alpha(color.dangerUrgency, 0.1),
  },
});
