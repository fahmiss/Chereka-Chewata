import { router, useLocalSearchParams } from 'expo-router';
import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { GameplayTracker } from '../../src/analytics/GameplayTracker';
import { snapshotSession } from '../../src/analytics/snapshot';
import { SessionControlsProvider } from '../../src/components/session/SessionControlsContext';
import { Icon } from '../../src/components/ui/Icon';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { Screen } from '../../src/components/ui/Screen';
import { useBombSession } from '../../src/domain/bomb/SessionContext';
import { useSession } from '../../src/domain/impostor/SessionContext';
import { useLiarSession } from '../../src/domain/liar/SessionContext';
import { useMostLikelySession } from '../../src/domain/mostLikely/SessionContext';
import { useTabooSession } from '../../src/domain/taboo/SessionContext';
import { useWouldRatherSession } from '../../src/domain/wouldRather/SessionContext';
import { useQuizSession } from '../../src/domain/quiz/SessionContext';
import { useGimbarSession } from '../../src/domain/gimbar/context';
import { useInsiderSession } from '../../src/domain/insider/context';
import { useMesobSession } from '../../src/domain/mesob/context';
import { useMizanSession } from '../../src/domain/mizan/context';
import { useWinkKillerSession } from '../../src/domain/winkKiller/context';
import { useEwnetSession } from '../../src/domain/ewnetWeysSaks/context';
import { useManNegnSession } from '../../src/domain/manNegn/context';
import type { GameId } from '../../src/domain/games';
import { getHowToPlay } from '../../src/domain/howToPlay';
import { useT } from '../../src/i18n';
import { saveLastPlayedGame } from '../../src/storage/lastPlayedGame';
import { SOUND_VOLUME } from '../../src/theme/soundLevels';
import { alpha, color, radius, space } from '../../src/theme/tokens';
import { useSoundEffect } from '../../src/theme/useSoundEffect';
import { type } from '../../src/theme/typography';
import { BRAND_MARK } from '../../src/components/brand/gameArt';

const BombSessionView = lazy(() =>
  import('../../src/components/bomb/BombSessionView').then((module) => ({
    default: module.BombSessionView,
  })),
);
const ImpostorSessionView = lazy(() =>
  import('../../src/components/impostor/ImpostorSessionView').then((module) => ({
    default: module.ImpostorSessionView,
  })),
);
const LiarSessionView = lazy(() =>
  import('../../src/components/liar/LiarSessionView').then((module) => ({
    default: module.LiarSessionView,
  })),
);
const MostLikelySessionView = lazy(() =>
  import('../../src/components/mostLikely/MostLikelySessionView').then((module) => ({
    default: module.MostLikelySessionView,
  })),
);
const TabooSessionView = lazy(() =>
  import('../../src/components/taboo/TabooSessionView').then((module) => ({
    default: module.TabooSessionView,
  })),
);
const WouldRatherSessionView = lazy(() =>
  import('../../src/components/wouldRather/WouldRatherSessionView').then((module) => ({
    default: module.WouldRatherSessionView,
  })),
);
const QuizSessionView = lazy(() =>
  import('../../src/components/quiz/QuizSessionView').then((module) => ({
    default: module.QuizSessionView,
  })),
);

const GimbarSessionView = lazy(() =>
  import('../../src/components/gimbar/GimbarSessionView').then((module) => ({
    default: module.GimbarSessionView,
  })),
);
const MesobSessionView = lazy(() =>
  import('../../src/components/mesob/MesobSessionView').then((module) => ({
    default: module.MesobSessionView,
  })),
);
const MizanSessionView = lazy(() =>
  import('../../src/components/mizan/MizanSessionView').then((module) => ({
    default: module.MizanSessionView,
  })),
);
const WinkKillerSessionView = lazy(() =>
  import('../../src/components/winkKiller/WinkKillerSessionView').then((module) => ({
    default: module.WinkKillerSessionView,
  })),
);
const InsiderSessionView = lazy(() =>
  import('../../src/components/insider/InsiderSessionView').then((module) => ({
    default: module.InsiderSessionView,
  })),
);
const EwnetWeysSaksSessionView = lazy(() =>
  import('../../src/components/ewnetWeysSaks/EwnetWeysSaksSessionView').then((module) => ({
    default: module.EwnetWeysSaksSessionView,
  })),
);
const ManNegnSessionView = lazy(() =>
  import('../../src/components/manNegn/ManNegnSessionView').then((module) => ({
    default: module.ManNegnSessionView,
  })),
);

/**
 * A short motif that opens each game, so every game is recognisable by ear.
 * Impostor stays silent by design (playtested: quiet reveals read better).
 */
const SIGNATURE_SOUNDS: Partial<Record<GameId, number>> = {
  whos_the_liar: require('../../assets/sounds/signature-whos-the-liar.m4a'),
  taboo: require('../../assets/sounds/signature-taboo.m4a'),
  most_likely: require('../../assets/sounds/signature-most-likely.m4a'),
  bomb: require('../../assets/sounds/signature-bomb.m4a'),
  would_you_rather: require('../../assets/sounds/signature-would-you-rather.m4a'),
  quiz: require('../../assets/sounds/signature-quiz.m4a'),
  gimbar: require('../../assets/sounds/signature-gimbar.m4a'),
  mesob: require('../../assets/sounds/signature-mesob.m4a'),
  mizan: require('../../assets/sounds/signature-mizan.m4a'),
  wink_killer: require('../../assets/sounds/signature-wink-killer.m4a'),
  insider: require('../../assets/sounds/signature-insider.m4a'),
};

/** Plays the game's signature once per session (restarts get it again). */
function SignatureCue({ source }: { source: number }) {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const play = useSoundEffect(source, SOUND_VOLUME.cue);
  const playedFor = useRef<string | null>(null);

  useEffect(() => {
    if (playedFor.current === sessionId) return;
    playedFor.current = sessionId;
    play();
  }, [play, sessionId]);

  return null;
}

type StartResult = { session: { sessionId: string } } | { error: string };

function withSessionControls<TSetup>(
  gameId: GameId,
  setup: TSetup,
  startSession: (setup: TSetup) => StartResult,
  child: ReactNode,
  rules: string[],
  session: { sessionId: string; phase: string; contentLanguage?: string; setup?: object },
) {
  const restart = () => {
    const result = startSession(setup);
    if ('error' in result) return;
    void saveLastPlayedGame(gameId);
    router.replace(`/session/${result.session.sessionId}`);
  };

  const signature = SIGNATURE_SOUNDS[gameId];
  return (
    <SessionControlsProvider rules={rules} onRestartRound={restart}>
      {signature ? <SignatureCue source={signature} /> : null}
      <GameplayTracker snapshot={snapshotSession(gameId, session)} />
      <SessionChunkBoundary>
        <Suspense fallback={<SessionLoading />}>{child}</Suspense>
      </SessionChunkBoundary>
    </SessionControlsProvider>
  );
}

class SessionChunkBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    void import('../../src/analytics/client').then(({ recordError }) => {
      void recordError(error.message || 'session-chunk', error.stack);
    });
  }

  render() {
    if (this.state.failed) return <SessionUnavailable />;
    return this.props.children;
  }
}

function SessionUnavailable() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  return (
    <Screen accent={color.brandPrimary} style={styles.fallback}>
      <Text style={[type.displayMd, styles.title, font]}>{t('offline.playBlockedTitle')}</Text>
      <Text style={[type.body, styles.body, font]}>{t('offline.playBlockedBody')}</Text>
      <PrimaryButton label={t('game.backHome')} icon="home" onPress={() => router.replace('/home')} />
    </Screen>
  );
}

function SessionLoading() {
  return (
    <Screen accent={color.brandPrimary} style={styles.loading}>
      <Image source={BRAND_MARK.source} style={{ width: 96, height: 96 }} resizeMode="contain" />
    </Screen>
  );
}

export default function SessionScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const impostor = useSession();
  const liar = useLiarSession();
  const taboo = useTabooSession();
  const mostLikely = useMostLikelySession();
  const wouldRather = useWouldRatherSession();
  const bomb = useBombSession();
  const quiz = useQuizSession();
  const gimbar = useGimbarSession();
  const mesob = useMesobSession();
  const mizan = useMizanSession();
  const winkKiller = useWinkKillerSession();
  const insider = useInsiderSession();
  const ewnet = useEwnetSession();
  const manNegn = useManNegnSession();
  const { t, language, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const rulesFor = (gameId: GameId) => getHowToPlay(gameId, language) ?? [];

  if (impostor.session && impostor.session.sessionId === sessionId) {
    return withSessionControls(
      'impostor',
      impostor.session.setup,
      impostor.startSession,
      <ImpostorSessionView session={impostor.session} />,
      rulesFor('impostor'),
      impostor.session,
    );
  }

  if (liar.session && liar.session.sessionId === sessionId) {
    return withSessionControls(
      'whos_the_liar',
      liar.session.setup,
      liar.startSession,
      <LiarSessionView session={liar.session} />,
      rulesFor('whos_the_liar'),
      liar.session,
    );
  }

  if (taboo.session && taboo.session.sessionId === sessionId) {
    return withSessionControls(
      'taboo',
      taboo.session.setup,
      taboo.startSession,
      <TabooSessionView session={taboo.session} />,
      rulesFor('taboo'),
      taboo.session,
    );
  }

  if (mostLikely.session && mostLikely.session.sessionId === sessionId) {
    return withSessionControls(
      'most_likely',
      mostLikely.session.setup,
      mostLikely.startSession,
      <MostLikelySessionView session={mostLikely.session} />,
      rulesFor('most_likely'),
      mostLikely.session,
    );
  }
  if (wouldRather.session && wouldRather.session.sessionId === sessionId) {
    return withSessionControls(
      'would_you_rather',
      wouldRather.session.setup,
      wouldRather.startSession,
      <WouldRatherSessionView session={wouldRather.session} />,
      rulesFor('would_you_rather'),
      wouldRather.session,
    );
  }
  if (bomb.session && bomb.session.sessionId === sessionId) {
    return withSessionControls(
      'bomb',
      bomb.session.setup,
      bomb.startSession,
      <BombSessionView session={bomb.session} />,
      rulesFor('bomb'),
      bomb.session,
    );
  }
  if (quiz.session && quiz.session.sessionId === sessionId) {
    return withSessionControls(
      'quiz',
      quiz.session.setup,
      quiz.startSession,
      <QuizSessionView session={quiz.session} />,
      rulesFor('quiz'),
      quiz.session,
    );
  }
  if (gimbar.session && gimbar.session.sessionId === sessionId) {
    return withSessionControls(
      'gimbar',
      gimbar.session.setup,
      gimbar.startSession,
      <GimbarSessionView session={gimbar.session} />,
      rulesFor('gimbar'),
      gimbar.session,
    );
  }
  if (mesob.session && mesob.session.sessionId === sessionId) {
    return withSessionControls(
      'mesob',
      mesob.session.setup,
      mesob.startSession,
      <MesobSessionView session={mesob.session} />,
      rulesFor('mesob'),
      mesob.session,
    );
  }
  if (mizan.session && mizan.session.sessionId === sessionId) {
    return withSessionControls(
      'mizan',
      mizan.session.setup,
      mizan.startSession,
      <MizanSessionView session={mizan.session} />,
      rulesFor('mizan'),
      mizan.session,
    );
  }
  if (winkKiller.session && winkKiller.session.sessionId === sessionId) {
    return withSessionControls(
      'wink_killer',
      winkKiller.session.setup,
      winkKiller.startSession,
      <WinkKillerSessionView session={winkKiller.session} />,
      rulesFor('wink_killer'),
      winkKiller.session,
    );
  }
  if (insider.session && insider.session.sessionId === sessionId) {
    return withSessionControls(
      'insider',
      insider.session.setup,
      insider.startSession,
      <InsiderSessionView session={insider.session} />,
      rulesFor('insider'),
      insider.session,
    );
  }
  if (ewnet.session && ewnet.session.sessionId === sessionId) {
    return withSessionControls(
      'ewnet_weys_saks',
      ewnet.session.setup,
      ewnet.startSession,
      <EwnetWeysSaksSessionView session={ewnet.session} />,
      rulesFor('ewnet_weys_saks'),
      ewnet.session,
    );
  }
  if (manNegn.session && manNegn.session.sessionId === sessionId) {
    return withSessionControls(
      'man_negn',
      manNegn.session.setup,
      manNegn.startSession,
      <ManNegnSessionView session={manNegn.session} />,
      rulesFor('man_negn'),
      manNegn.session,
    );
  }

  return (
    <Screen accent={color.brandPrimary} style={styles.fallback}>
      <View style={styles.badge}>
        <Icon name="lock" size={26} color={color.brandPrimary} strokeWidth={1.8} />
      </View>
      <Text style={[type.displayMd, styles.title, font]}>{t('session.unavailableTitle')}</Text>
      <Text style={[type.body, styles.body, font]}>{t('session.unavailableBody')}</Text>
      <PrimaryButton
        label={t('game.backHome')}
        icon="home"
        onPress={() => {
          impostor.clearSession();
          liar.clearSession();
          taboo.clearSession();
          mostLikely.clearSession();
          wouldRather.clearSession();
          bomb.clearSession();
          quiz.clearSession();
          gimbar.clearSession();
          mesob.clearSession();
          mizan.clearSession();
          winkKiller.clearSession();
          insider.clearSession();
          ewnet.clearSession();
          manNegn.clearSession();
          router.replace('/home');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    paddingHorizontal: space[6],
    justifyContent: 'center',
    gap: space[4],
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: alpha(color.brandPrimary, 0.35),
    backgroundColor: alpha(color.brandPrimary, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[2],
  },
  title: {
    color: color.textPrimary,
  },
  body: {
    color: color.textSecondary,
    marginBottom: space[2],
  },
});
