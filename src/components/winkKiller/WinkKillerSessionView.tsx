import { preload } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useWinkKillerSession } from '../../domain/winkKiller/context';
import {
  accuse,
  accuseTargets,
  alivePlayers,
  cancelAction,
  chooseAccuser,
  currentRevealPlayerId,
  detectiveId,
  getWinkPlayerName,
  hideRevealAndContinue,
  killerIds,
  markWinked,
  openAccusation,
  openMarkOut,
  readyToReveal,
  roleOf,
  startPlay,
  restoreWinked,
  winkablePlayers,
} from '../../domain/winkKiller/machine';
import type { WinkKillerSession } from '../../domain/winkKiller/types';
import { useEnterAnimation } from '../../theme/motion';
import { color, overlay, radius, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { winkResultReason } from '../../domain/shared/resultReasons';
import { HoldHint, HoldToReveal, useHoldReveal } from '../session/HoldToReveal';
import { PassPhoneHandoff } from '../session/PassPhoneHandoff';
import { PlayerPicker } from '../session/PlayerPicker';
import { SessionShell } from '../session/SessionShell';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { GlyphDisk } from '../ui/GlyphDisk';
import { useT } from '../../i18n';

const ACCENT = color.gameWinkKiller;
const STAGES = ['roles', 'play', 'result'] as const;
const VERDICT_SOUND = require('../../../assets/sounds/verdict-sting.m4a');
const WIN_SOUND = require('../../../assets/sounds/result-win.m4a');
const LOSS_SOUND = require('../../../assets/sounds/result-loss.m4a');

void preload(VERDICT_SOUND);
void preload(WIN_SOUND);
void preload(LOSS_SOUND);

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function HandoffPhase({ session }: { session: WinkKillerSession }) {
  const { t } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const playerId = currentRevealPlayerId(session);
  return (
    <PassPhoneHandoff
      name={playerId ? getWinkPlayerName(session, playerId) : t('wink.player')}
      index={session.revealIndex + 1}
      total={session.revealOrder.length}
      accent={ACCENT}
      eyebrow={t('wink.secretRole')}
      stage="roles"
      stages={STAGES}
      onReady={() => apply(readyToReveal)}
      onEndGame={() => endGame(clearSession)}
    />
  );
}

function RevealPhase({ session }: { session: WinkKillerSession }) {
  const { t } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const { unlocked, unlock } = useHoldReveal(session.revealIndex);
  const playerId = currentRevealPlayerId(session) ?? '';
  const role = roleOf(session, playerId);
  const partners = killerIds(session)
    .filter((id) => id !== playerId)
    .map((id) => getWinkPlayerName(session, id));

  const copy =
    role === 'killer'
      ? {
          icon: 'eyeOff' as const,
          label: t(partners.length ? 'wink.youKillers' : 'wink.youKiller'),
          body: partners.length
            ? t('wink.killerPartners', { names: partners.join(', ') })
            : t('wink.killerSolo'),
        }
      : role === 'detective'
        ? {
            icon: 'search' as const,
            label: t('wink.youDetective'),
            body: t('wink.detectiveRole'),
          }
        : {
            icon: 'users' as const,
            label: t('wink.youCitizen'),
            body: t('wink.citizenRole'),
          };

  return (
    <SessionShell
      eyebrow={t('wink.privateReveal', { n: session.revealIndex + 1, total: session.revealOrder.length })}
      stage="roles"
      stages={STAGES}
      title={getWinkPlayerName(session, playerId)}
      headingStyle="context"
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        unlocked ? (
          <PrimaryButton
            label={t('wink.hideContinue')}
            icon="checkCircle"
            onPress={() => apply(hideRevealAndContinue)}
          />
        ) : (
          <HoldHint text={t('wink.holdRole')} />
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
        <Icon
          name={copy.icon}
          size={34}
          color={role === 'killer' ? color.dangerUrgency : color.brandPrimary}
          strokeWidth={1.8}
        />
        <Text style={[type.displayMd, styles.secretTitle]}>{copy.label}</Text>
        <Text style={[type.body, styles.secretBody]}>{copy.body}</Text>
      </HoldToReveal>
    </SessionShell>
  );
}

function DetectiveAnnouncePhase({ session }: { session: WinkKillerSession }) {
  const { t } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const id = detectiveId(session);
  const enter = useEnterAnimation(1, 16);
  return (
    <SessionShell
      eyebrow={t('wink.open')}
      stage="play"
      stages={STAGES}
      scrollable
      centerContent
      instruction={t('wink.detectiveInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('wink.start')} icon="eye" onPress={() => apply(startPlay)} />}
    >
      <Animated.View style={[styles.center, enter]}>
        <GlyphDisk icon="search" accent={ACCENT} size={72} />
        <Text style={[type.brushHero, styles.focusHeadline]}>{id ? getWinkPlayerName(session, id) : t('wink.player')}</Text>
        <Text style={[type.titleMd, styles.primary]}>{t('wink.isDetective')}</Text>
      </Animated.View>
    </SessionShell>
  );
}

function PlayPhase({ session }: { session: WinkKillerSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const alive = alivePlayers(session);
  const detective = session.setup.detective;

  return (
    <SessionShell
      eyebrow={t('wink.name')}
      stage="play"
      stages={STAGES}
      title={`${t('wink.stillIn', { count: alive.length })}${detective ? t('wink.detectiveLeft', { count: session.detectiveGuessesLeft }) : ''}`}
      headingStyle="context"
      instruction={
        detective
          ? t('wink.playDetective')
          : t('wink.playAll')
      }
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <PrimaryButton label={t('wink.someoneOut')} icon="eyeOff" onPress={() => apply(openMarkOut)} />
          <SecondaryButton
            label={t(detective ? 'wink.detectiveAccuses' : 'wink.makeAccusation')}
            icon="target"
            onPress={() => apply(openAccusation)}
          />
        </>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
        <Text style={[type.brushHero, styles.focusHeadline, uiFont ? { fontFamily: uiFont } : null]}>{t('wink.keepEyes')}</Text>
        <Text style={[type.bodySm, styles.secondaryCenter]}>{t('wink.phoneDown')}</Text>
        <Surface accent={ACCENT} active contentStyle={styles.card}>
          <Text style={[type.eyebrow, { color: ACCENT }]}>{t('wink.stillInLabel')}</Text>
          <Text style={[type.body, styles.primary]}>
            {alive.map((player) => player.displayName).join(' · ')}
          </Text>
        </Surface>
        {session.outIds.length ? (
          <Surface contentStyle={styles.card}>
            <Text style={[type.eyebrow, styles.muted]}>{t('wink.out')}</Text>
            {session.outIds.map((id) =>
              session.outReasons[id] === 'winked' ? (
                <View key={id} style={styles.outRow}>
                  <Text style={[type.bodySm, styles.secondary, styles.outName]}>
                    {getWinkPlayerName(session, id)} · {t('wink.winked')}
                  </Text>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={t('wink.restore', { name: getWinkPlayerName(session, id) })}
                    onPress={() => apply((current) => restoreWinked(current, id))}
                    haptic="selection"
                    scaleTo={0.95}
                    style={styles.backIn}
                  >
                    <Icon name="refresh" size={14} color={color.textSecondary} />
                    <Text style={[type.label, styles.secondary]}>{t('wink.backIn')}</Text>
                  </PressableScale>
                </View>
              ) : (
                <Text key={id} style={[type.bodySm, styles.secondary]}>
                  {getWinkPlayerName(session, id)} ·{' '}
                  {t(session.outReasons[id] === 'caught' ? 'wink.caught' : 'wink.wrongAccusation')}
                </Text>
              ),
            )}
            <Text style={[type.bodySm, styles.muted]}>{t('wink.backHint')}</Text>
          </Surface>
        ) : null}
      </ScrollView>
    </SessionShell>
  );
}

function PickPhase({
  session,
  eyebrow,
  title,
  subtitle,
  options,
  confirmLabel,
  onConfirm,
}: {
  session: WinkKillerSession;
  eyebrow: string;
  title: string;
  subtitle: string;
  options: { id: string; displayName: string }[];
  confirmLabel: string;
  onConfirm: (playerId: string) => void;
}) {
  const { t } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <SessionShell
      eyebrow={eyebrow}
      stage="play"
      stages={STAGES}
      title={title}
      headingStyle="context"
      instruction={subtitle}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <>
          <PrimaryButton
            label={confirmLabel}
            icon="target"
            disabled={!selected}
            onPress={() => {
              if (selected) onConfirm(selected);
            }}
          />
          <SecondaryButton label={t('wink.cancel')} quiet onPress={() => apply(cancelAction)} />
        </>
      }
    >
      <PlayerPicker
        players={options}
        selectedId={selected}
        onSelect={setSelected}
        accent={ACCENT}
      />
    </SessionShell>
  );
}

function AccuseResultPhase({ session }: { session: WinkKillerSession }) {
  const { t } = useT();
  const { apply, clearSession } = useWinkKillerSession();
  const playVerdict = useSoundEffect(VERDICT_SOUND, SOUND_VOLUME.result);
  const enter = useEnterAnimation(1, 16);
  const accusation = session.lastAccusation;

  useEffect(() => playVerdict(), [playVerdict]);

  if (!accusation) return null;
  const accused = getWinkPlayerName(session, accusation.accusedId);
  const accuser = accusation.accuserId ? getWinkPlayerName(session, accusation.accuserId) : null;
  const detective = session.setup.detective;

  const title = t(accusation.correct ? 'wink.killerCaught' : 'wink.innocent', { name: accused });
  const body = accusation.correct
    ? t('wink.caughtBody')
    : detective
      ? t('wink.wrongDetective', { count: session.detectiveGuessesLeft })
      : t('wink.wrongAccuser', { name: accuser ?? '' });

  return (
    <SessionShell
      eyebrow={t('wink.accusation')}
      stage="play"
      stages={STAGES}
      accent={accusation.correct ? color.success : color.dangerUrgency}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t(session.winner ? 'wink.seeResult' : 'wink.keepPlaying')}
          icon="chevronRight"
          onPress={() => apply(startPlay)}
        />
      }
    >
      <Animated.View style={[styles.center, enter]}>
        <GlyphDisk
          icon={accusation.correct ? 'target' : 'close'}
          accent={accusation.correct ? ACCENT : color.dangerUrgency}
        />
        <Text style={[type.displayLg, styles.titleCenter]}>{title}</Text>
        <Text style={[type.body, styles.secondaryCenter]}>{body}</Text>
      </Animated.View>
    </SessionShell>
  );
}

function ResultPhase({ session }: { session: WinkKillerSession }) {
  const { t, language } = useT();
  const { rematch, clearSession } = useWinkKillerSession();
  const citizensWon = session.winner === 'citizens';
  const playWin = useSoundEffect(WIN_SOUND, SOUND_VOLUME.result);
  const playLoss = useSoundEffect(LOSS_SOUND, SOUND_VOLUME.result);
  const killers = killerIds(session).map((id) => getWinkPlayerName(session, id));

  useEffect(() => (citizensWon ? playWin() : playLoss()), [citizensWon, playLoss, playWin]);

  return (
    <SessionShell
      eyebrow={t('wink.result')}
      stage="result"
      stages={STAGES}
      accent={citizensWon ? color.success : ACCENT}
      footer={
        <ResultActions gameId="wink_killer" onPlayAgain={() => rematch()} onLeave={clearSession} />
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stack}>
        <View style={styles.resultHead}>
          <ResultHero
            scene={citizensWon ? 'caught' : 'celebrate'}
            accent={ACCENT}
            title={t(citizensWon ? 'wink.citizensWin' : killers.length > 1 ? 'wink.killersWin' : 'wink.killerWins')}
            detail={winkResultReason(session, language)}
          />
          <Text style={[type.body, styles.secondaryCenter]}>
            {t(killers.length > 1 ? 'wink.killersLabel' : 'wink.killerLabel')}:{' '}
            <Text style={{ color: color.dangerUrgency }}>{killers.join(' & ')}</Text>
          </Text>
        </View>
        {session.outIds.length ? (
          <Surface contentStyle={styles.card}>
            <Text style={[type.eyebrow, styles.muted]}>{t('wink.outOrder')}</Text>
            {session.outIds.map((id) => (
              <Text key={id} style={[type.bodySm, styles.secondary]}>
                {getWinkPlayerName(session, id)} ·{' '}
                {session.outReasons[id] === 'caught'
                  ? t('wink.caught')
                  : session.outReasons[id] === 'wrong_accusation'
                    ? t('wink.wrongAccusation')
                    : t('wink.winked')}
              </Text>
            ))}
          </Surface>
        ) : null}
      </ScrollView>
    </SessionShell>
  );
}

export function WinkKillerSessionView({ session }: { session: WinkKillerSession }) {
  const { apply } = useWinkKillerSession();
  const { t } = useT();

  switch (session.phase) {
    case 'handoff':
      return <HandoffPhase session={session} />;
    case 'reveal':
      return <RevealPhase session={session} />;
    case 'detective_announce':
      return <DetectiveAnnouncePhase session={session} />;
    case 'play':
      return <PlayPhase session={session} />;
    case 'mark_out':
      return (
        <PickPhase
          key="mark_out"
          session={session}
          eyebrow={t('wink.markEyebrow')}
          title={t('wink.whoFell')}
          subtitle={t('wink.pickFell')}
          options={winkablePlayers(session)}
          confirmLabel={t('wink.markOut')}
          onConfirm={(playerId) => apply((current) => markWinked(current, playerId))}
        />
      );
    case 'accuse_accuser':
      return (
        <PickPhase
          key="accuse_accuser"
          session={session}
          eyebrow={t('wink.accusation')}
          title={t('wink.whoAccusing')}
          subtitle={t('wink.wrongOut')}
          options={alivePlayers(session)}
          confirmLabel={t('wink.next')}
          onConfirm={(playerId) => apply((current) => chooseAccuser(current, playerId))}
        />
      );
    case 'accuse_target':
      return (
        <PickPhase
          key="accuse_target"
          session={session}
          eyebrow={t('wink.accusation')}
          title={
            session.accuserId
              ? t('wink.nameAccuses', { name: getWinkPlayerName(session, session.accuserId) })
              : t('wink.whoAccused')
          }
          subtitle={t('wink.pickKillerWinked')}
          options={accuseTargets(session)}
          confirmLabel={t('wink.accuse')}
          onConfirm={(playerId) => apply((current) => accuse(current, playerId))}
        />
      );
    case 'accuse_result':
      return <AccuseResultPhase session={session} />;
    case 'result':
      return <ResultPhase session={session} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  resultHead: { gap: space[3], alignItems: 'center' },
  focusHeadline: { color: ACCENT, fontSize: 36, lineHeight: 44, textAlign: 'center', paddingHorizontal: space[1], paddingVertical: space[3] },
  stack: {
    gap: space[4],
    paddingBottom: space[4],
  },
  card: {
    padding: space[4],
    gap: space[2],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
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
  secretTitle: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  secretBody: {
    color: color.textSecondary,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
  outRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  outName: {
    flex: 1,
  },
  backIn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    minHeight: 36,
    paddingHorizontal: space[3],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: overlay.glass,
  },
});
