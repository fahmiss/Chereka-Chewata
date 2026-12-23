import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  QuickControlBlock,
  QuickControls,
  QuickDivider,
  QuickSetup,
  type QuickLink,
} from '../../../../src/components/setup/QuickSetup';
import { Segmented, Toggle } from '../../../../src/components/ui/Selectable';
import { countBombCards, getBombCategories } from '../../../../src/content/bomb';
import {
  countImpostorWords,
  getImpostorCategories,
} from '../../../../src/content/impostor';
import { countLiarPairs, getLiarCategories } from '../../../../src/content/liar';
import {
  countMostLikelyPrompts,
  getMostLikelyCategories,
} from '../../../../src/content/mostLikely';
import { countTabooCards, getTabooCategories } from '../../../../src/content/taboo';
import {
  countWouldRatherDilemmas,
  getWouldRatherCategories,
} from '../../../../src/content/wouldRather';
import { countQuizQuestions, getQuizCategories } from '../../../../src/content/quiz';
import { getGame } from '../../../../src/domain/games';
import { featureFlags, isContentLevelAvailable } from '../../../../src/config/features';
import { useBombSession } from '../../../../src/domain/bomb/SessionContext';
import { useBombSetup } from '../../../../src/domain/bomb/SetupContext';
import { useSession } from '../../../../src/domain/impostor/SessionContext';
import { useSetup } from '../../../../src/domain/impostor/SetupContext';
import { IMPOSTOR_TWO_MIN_PLAYERS } from '../../../../src/domain/impostor/types';
import { useLiarSession } from '../../../../src/domain/liar/SessionContext';
import { useLiarSetup } from '../../../../src/domain/liar/SetupContext';
import { useMostLikelySession } from '../../../../src/domain/mostLikely/SessionContext';
import { useMostLikelySetup } from '../../../../src/domain/mostLikely/SetupContext';
import { useTabooSession } from '../../../../src/domain/taboo/SessionContext';
import { useTabooSetup } from '../../../../src/domain/taboo/SetupContext';
import { useWouldRatherSession } from '../../../../src/domain/wouldRather/SessionContext';
import { useWouldRatherSetup } from '../../../../src/domain/wouldRather/SetupContext';
import { useQuizSession } from '../../../../src/domain/quiz/SessionContext';
import { useQuizSetup } from '../../../../src/domain/quiz/SetupContext';
import type { QuizDifficultyFilter } from '../../../../src/domain/quiz/types';
import { useSettings } from '../../../../src/domain/settings/SettingsContext';
import { saveLastPlayedGame } from '../../../../src/storage/lastPlayedGame';
import { color } from '../../../../src/theme/tokens';
import { countGimbarCards, getGimbarCategories } from '../../../../src/content/gimbar';
import { countInsiderWords } from '../../../../src/content/insider';
import { countMizanSpectra } from '../../../../src/content/mizan';
import {
  GIMBAR_TILT_SUPPORTED,
  useGimbarSession,
  useGimbarSetup,
} from '../../../../src/domain/gimbar/context';
import { useInsiderSession, useInsiderSetup } from '../../../../src/domain/insider/context';
import { useMesobSession, useMesobSetup } from '../../../../src/domain/mesob/context';
import { useMizanSession, useMizanSetup } from '../../../../src/domain/mizan/context';
import { MIZAN_TEAMS_MIN_PLAYERS, type MizanMode } from '../../../../src/domain/mizan/types';
import {
  useWinkKillerSession,
  useWinkKillerSetup,
} from '../../../../src/domain/winkKiller/context';
import {
  WINK_DETECTIVE_MIN_PLAYERS,
  WINK_TWO_KILLERS_MIN_PLAYERS,
} from '../../../../src/domain/winkKiller/types';
import { countEwnetQuestions, getEwnetCategories } from '../../../../src/content/ewnetWeysSaks';
import { useEwnetSession, useEwnetSetup } from '../../../../src/domain/ewnetWeysSaks/context';
import { countManNegnIdentities, getManNegnCategories } from '../../../../src/content/manNegn';
import { useManNegnSession, useManNegnSetup } from '../../../../src/domain/manNegn/context';
import { useT } from '../../../../src/i18n';

type Player = { id: string; displayName: string };

export default function ReviewScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const id = String(gameId);

  if (id === 'whos_the_liar') return <LiarQuickSetup gameId={id} />;
  if (id === 'taboo') return <TabooQuickSetup gameId={id} />;
  if (id === 'most_likely') return <MostLikelyQuickSetup gameId={id} />;
  if (id === 'would_you_rather') return <WouldRatherQuickSetup gameId={id} />;
  if (id === 'bomb') return <BombQuickSetup gameId={id} />;
  if (id === 'quiz') return <QuizQuickSetup gameId={id} />;
  if (id === 'gimbar') return <GimbarQuickSetup gameId={id} />;
  if (id === 'mesob') return <MesobQuickSetup gameId={id} />;
  if (id === 'mizan') return <MizanQuickSetup gameId={id} />;
  if (id === 'wink_killer') return <WinkKillerQuickSetup gameId={id} />;
  if (id === 'insider') return <InsiderQuickSetup gameId={id} />;
  if (id === 'ewnet_weys_saks') return <EwnetQuickSetup gameId={id} />;
  if (id === 'man_negn') return <ManNegnQuickSetup gameId={id} />;
  return <ImpostorQuickSetup gameId={id} />;
}

/* ------------------------------------------------------------------ *
 * Shared helpers
 * ------------------------------------------------------------------ */

/**
 * Only one session may be live at a time — starting a game clears every
 * other game's in-memory state, secrets included.
 */
function useStartGame() {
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

  return (
    keep:
      | 'impostor'
      | 'liar'
      | 'taboo'
      | 'mostLikely'
      | 'wouldRather'
      | 'bomb'
      | 'quiz'
      | 'gimbar'
      | 'mesob'
      | 'mizan'
      | 'winkKiller'
      | 'insider'
      | 'ewnet'
      | 'manNegn',
  ) => {
    if (keep !== 'impostor') impostor.clearSession();
    if (keep !== 'liar') liar.clearSession();
    if (keep !== 'taboo') taboo.clearSession();
    if (keep !== 'mostLikely') mostLikely.clearSession();
    if (keep !== 'wouldRather') wouldRather.clearSession();
    if (keep !== 'bomb') bomb.clearSession();
    if (keep !== 'quiz') quiz.clearSession();
    if (keep !== 'gimbar') gimbar.clearSession();
    if (keep !== 'mesob') mesob.clearSession();
    if (keep !== 'mizan') mizan.clearSession();
    if (keep !== 'winkKiller') winkKiller.clearSession();
    if (keep !== 'insider') insider.clearSession();
    if (keep !== 'ewnet') ewnet.clearSession();
    if (keep !== 'manNegn') manNegn.clearSession();
  };
}

/* ------------------------------------------------------------------ *
 * Man Negn?
 * ------------------------------------------------------------------ */

function ManNegnQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameManNegn;
  const { setup, validation, persistPlayers } = useManNegnSetup();
  const { startSession, clearError } = useManNegnSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);
  const totalCategories = getManNegnCategories().length;
  const cardCount = countManNegnIdentities({ categoryIds: setup.categoryIds, contentLevels: setup.contentLevels, contentLanguage: settings.contentLanguage });
  const canStart = validation.playersOk && validation.categoriesOk && cardCount >= setup.players.length;

  const onStart = async () => {
    clearError();
    clearOthers('manNegn');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) { setStartError(result.error); return; }
    void saveLastPlayedGame('man_negn');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('manNegn.name')}
      subtitle={t('setup.manNegnSubtitle')}
      canStart={canStart}
      footerNote={canStart ? t('setup.manNegnReady') : t('setup.manNegnBlocked')}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => { void onStart(); }}
      links={[usePlayersLink(gameId, setup.players), useCategoriesLink(gameId, setup.categoryIds.length, totalCategories, cardCount, 'identities')]}
    />
  );
}

/* ------------------------------------------------------------------ *
 * Ewnet weys Saks
 * ------------------------------------------------------------------ */

function EwnetQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameEwnetWeysSaks;
  const { setup, validation, persistPlayers, patchOptions } = useEwnetSetup();
  const { startSession, clearError } = useEwnetSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);
  const totalCategories = getEwnetCategories().length;
  const cardCount = countEwnetQuestions({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart = validation.playersOk && validation.categoriesOk && cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('ewnet');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('ewnet_weys_saks');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('ewnet.name')}
      subtitle={t('setup.ewnetSubtitle')}
      canStart={canStart}
      footerNote={canStart && cardCount < setup.roundCount ? t('setup.availableRounds', { count: cardCount }) : useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => { void onStart(); }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(gameId, setup.categoryIds.length, totalCategories, cardCount, 'questions'),
      ]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="layers"
            title={t('setup.rounds')}
            hint={t('setup.roundHint')}
            accent={accent}
          >
            <Segmented<3 | 5 | 7 | 10>
              accent={accent}
              value={setup.roundCount}
              onChange={(roundCount) => patchOptions({ roundCount })}
              options={[
                { value: 3, label: `3 · ${t('setup.quickLabel')}` },
                { value: 5, label: '5' },
                { value: 7, label: '7' },
                { value: 10, label: '10' },
              ]}
            />
          </QuickControlBlock>
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Quiz
 * ------------------------------------------------------------------ */

function QuizQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameQuiz;
  const { setup, validation, persistPlayers, patchOptions } = useQuizSetup();
  const { startSession, clearError } = useQuizSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getQuizCategories().length;
  const questionCount = countQuizQuestions({
    categoryIds: setup.categoryIds,
    difficulty: setup.difficulty,
    contentLanguage: settings.contentLanguage,
  });
  const plannedQuestions = setup.playMode === 'compete' ? setup.players.length * setup.roundsPerPlayer : setup.questionCount;
  const canStart = validation.playersOk && validation.categoriesOk && questionCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('quiz');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('quiz');
    router.replace(`/session/${result.session.sessionId}`);
  };

  const links: QuickLink[] = [
    {
      icon: setup.playMode === 'compete' ? 'trophy' : 'phone',
      title: t('setup.quizPlayMode'),
      value: t(setup.playMode === 'compete' ? 'quiz.compete' : 'quiz.passPlay'),
      detail:
        setup.playMode === 'compete'
          ? t('setup.quizCompeteDetail')
          : t('setup.quizCasualDetail'),
      href: '/game/quiz/mode',
    },
    ...(setup.playMode === 'compete' ? [usePlayersLink(gameId, setup.players)] : []),
    useCategoriesLink(
      gameId,
      setup.categoryIds.length,
      totalCategories,
      questionCount,
      'questions',
    ),
  ];

  return (
    <QuickSetup
      accent={accent}
      title={t('quiz.name')}
      subtitle={
        setup.playMode === 'compete'
          ? t('setup.quizCompeteSubtitle')
          : t('setup.quizCasualSubtitle')
      }
      canStart={canStart}
      footerNote={
        questionCount === 0
          ? t('setup.noQuestions')
          : !validation.playersOk
            ? t('setup.quizPlayersBlocked')
            : questionCount < plannedQuestions
              ? t('setup.quizRecycle', { count: questionCount })
              : undefined
      }
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => { void onStart(); }}
      links={links}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="question"
            title={t('setup.difficulty')}
            hint={t('setup.difficultyHint')}
            accent={accent}
          >
            <Segmented<QuizDifficultyFilter>
              accent={accent}
              value={setup.difficulty}
              onChange={(difficulty) => patchOptions({ difficulty })}
              options={[
                { value: 'easy', label: t('quiz.easy') },
                { value: 'medium', label: t('quiz.medium') },
                { value: 'hard', label: t('quiz.hard') },
                { value: 'mixed', label: t('setup.mixed') },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <QuickControlBlock
            icon="layers"
            title={t(setup.playMode === 'compete' ? 'setup.roundsPerPlayer' : 'setup.questionsTotal')}
            hint={setup.playMode === 'compete' ? t('setup.quizRoundHint', { each: setup.roundsPerPlayer, total: setup.roundsPerPlayer * setup.players.length }) : t('setup.quizTotalHint')}
            accent={accent}
          >
            {setup.playMode === 'compete' ? <Segmented<3 | 5 | 10>
              accent={accent}
              value={setup.roundsPerPlayer}
              onChange={(roundsPerPlayer) => patchOptions({ roundsPerPlayer })}
              options={[{ value: 3, label: '3' }, { value: 5, label: '5' }, { value: 10, label: '10' }]}
            /> : <Segmented<10 | 20 | 30>
              accent={accent}
              value={setup.questionCount}
              onChange={(questionCount) => patchOptions({ questionCount })}
              options={[
                { value: 10, label: '10' },
                { value: 20, label: '20' },
                { value: 30, label: '30' },
              ]}
            />}
          </QuickControlBlock>
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Tikus Dinich
 * ------------------------------------------------------------------ */

function BombQuickSetup({ gameId }: { gameId: string }) {
  const accent = getGame(gameId)?.accent ?? color.gameBomb;
  const { t } = useT();
  const { setup, validation, persistPlayers } = useBombSetup();
  const { startSession, clearError } = useBombSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getBombCategories().length;
  const cardCount = countBombCards({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('bomb');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('bomb');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('bomb.name')}
      subtitle={t('setup.bombSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => { void onStart(); }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(gameId, setup.categoryIds.length, totalCategories, cardCount, 'categories'),
        useContentLink(gameId, setup.contentLevels),
      ]}
    />
  );
}

function usePlayersLink(
  gameId: string,
  players: Player[],
  { optional = false }: { optional?: boolean } = {},
): QuickLink {
  const { t } = useT();
  const names = players
    .map((player, index) => player.displayName.trim() || `${t('manNegn.player')} ${index + 1}`)
    .join(', ');
  return {
    icon: 'users',
    title: optional ? t('setup.namesOptional') : t('setup.players'),
    value: players.length
      ? t('setup.atTable', { count: players.length })
      : t('setup.noNames'),
    detail: names || t('setup.addNames'),
    href: `/game/${gameId}/setup/players`,
  };
}

function useCategoriesLink(
  gameId: string,
  selected: number,
  total: number,
  cardCount: number,
  noun: string,
): QuickLink {
  const { t } = useT();
  const nounKey = (`setup.${noun}`) as Parameters<typeof t>[0];
  return {
    icon: 'layers',
    title: t('setup.categories'),
    value: selected === total ? `${total}` : `${selected}/${total}`,
    detail: t('setup.categoriesAvailable', { count: cardCount, noun: t(nounKey) }),
    href: `/game/${gameId}/setup/categories`,
  };
}

function useContentLink(gameId: string, levels: string[]): QuickLink {
  const { t } = useT();
  const availableLevels = levels.filter(isContentLevelAvailable);
  return {
    icon: 'lock',
    title: 'Content',
    value: availableLevels.length
      ? availableLevels.map((level) => t(`setup.${level}` as Parameters<typeof t>[0])).join(' + ')
      : t('setup.chooseContent'),
    detail: featureFlags.spicyContent
      ? t('setup.contentLevels')
      : t('setup.contentLevelsSoon'),
    href: `/game/${gameId}/setup/content-level`,
  };
}

function useStartNote(canStart: boolean, cardCount: number): string | undefined {
  const { t } = useT();
  if (canStart) return undefined;
  return cardCount === 0
    ? t('setup.noCards')
    : t('setup.finishHighlighted');
}

/* ------------------------------------------------------------------ *
 * Impostor
 * ------------------------------------------------------------------ */

function ImpostorQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameImpostor;
  const { setup, validation, persistPlayers, patchOptions } = useSetup();
  const { startSession, clearError } = useSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getImpostorCategories().length;
  const cardCount = countImpostorWords({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('impostor');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('impostor');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('impostor.name')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(
          gameId,
          setup.categoryIds.length,
          totalCategories,
          cardCount,
          'cards',
        ),
        useContentLink(gameId, setup.contentLevels),
      ]}
      more={{
        icon: 'sliders',
        title: t('setup.moreOptions'),
        value: t(setup.votingMode === 'private' ? 'setup.privateVotingValue' : 'setup.groupDecides'),
        detail: t('setup.randomStart', { state: t(setup.randomStartPlayer ? 'setup.on' : 'setup.off') }),
        href: `/game/${gameId}/setup/options`,
      }}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="mask"
            title={t('setup.impostors')}
            hint={
              setup.players.length < IMPOSTOR_TWO_MIN_PLAYERS
                ? t('setup.twoImpostorsLocked')
                : t('setup.twoImpostorsHint')
            }
            accent={accent}
          >
            <Segmented<1 | 2>
              options={[
                { value: 1, label: t('setup.oneImpostor') },
                {
                  value: 2,
                  label: t('setup.twoImpostors'),
                  disabled: setup.players.length < IMPOSTOR_TWO_MIN_PLAYERS,
                },
              ]}
              value={setup.impostorCount}
              onChange={(impostorCount) => patchOptions({ impostorCount })}
              accent={accent}
            />
          </QuickControlBlock>
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.categoryHint')}
            hint={t('setup.categoryHintHint')}
            value={setup.showCategoryToImpostor}
            onPress={() =>
              patchOptions({ showCategoryToImpostor: !setup.showCategoryToImpostor })
            }
          />
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.discussionTimer')}
            hint={t('setup.discussionTimerHint')}
            value={setup.discussionTimerSeconds === 120}
            onPress={() =>
              patchOptions({
                discussionTimerSeconds: setup.discussionTimerSeconds === 120 ? null : 120,
              })
            }
          />
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Who's the Liar?
 * ------------------------------------------------------------------ */

function LiarQuickSetup({ gameId }: { gameId: string }) {
  const accent = getGame(gameId)?.accent ?? color.gameLiar;
  const { t } = useT();
  const { setup, validation, persistPlayers, patchOptions } = useLiarSetup();
  const { startSession, clearError } = useLiarSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getLiarCategories().length;
  const cardCount = countLiarPairs({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('liar');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('whos_the_liar');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('liar.name')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(
          gameId,
          setup.categoryIds.length,
          totalCategories,
          cardCount,
          'pairs',
        ),
        useContentLink(gameId, setup.contentLevels),
      ]}
      controls={
        <QuickControls>
          <Toggle
            accent={accent}
            label={t('setup.randomOrder')}
            hint={t('setup.randomOrderHint')}
            value={setup.randomAnswerOrder}
            onPress={() => patchOptions({ randomAnswerOrder: !setup.randomAnswerOrder })}
          />
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.privateVoting')}
            hint={t('setup.privateVotingHint')}
            value={setup.votingMode === 'private'}
            onPress={() =>
              patchOptions({
                votingMode: setup.votingMode === 'private' ? 'group' : 'private',
              })
            }
          />
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Taboo
 * ------------------------------------------------------------------ */

function TabooQuickSetup({ gameId }: { gameId: string }) {
  const accent = getGame(gameId)?.accent ?? color.gameTaboo;
  const { t } = useT();
  const { setup, validation, persistPlayers, patchOptions } = useTabooSetup();
  const { startSession, clearError } = useTabooSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getTabooCategories().length;
  const cardCount = countTabooCards({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('taboo');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('taboo');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('taboo.name')}
      subtitle={t('setup.tabooSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(
          gameId,
          setup.categoryIds.length,
          totalCategories,
          cardCount,
          'cards',
        ),
        useContentLink(gameId, setup.contentLevels),
      ]}
      more={{
        icon: 'sliders',
        title: t('setup.moreOptions'),
        value: t(setup.skipPenalty ? 'setup.skipCosts' : 'setup.freeSkips'),
        detail: t('setup.tabooMoreHint'),
        href: `/game/${gameId}/setup/options`,
      }}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="clock"
            title={t('setup.turnLength')}
            hint={t('setup.suddenDeathHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.roundSeconds}
              onChange={(roundSeconds) => patchOptions({ roundSeconds })}
              options={[
                { value: 45, label: '45s' },
                { value: 60, label: '60s' },
                { value: 90, label: '90s' },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <QuickControlBlock
            icon="trophy"
            title={t('setup.playTo')}
            hint={t('setup.equalTurnsHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.pointsToWin}
              onChange={(pointsToWin) => patchOptions({ pointsToWin })}
              options={[
                { value: 10, label: '10 pts' },
                { value: 15, label: '15 pts' },
                { value: 25, label: '25 pts' },
              ]}
            />
          </QuickControlBlock>
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Who's Most Likely To
 * ------------------------------------------------------------------ */

function MostLikelyQuickSetup({ gameId }: { gameId: string }) {
  const accent = getGame(gameId)?.accent ?? color.gameMostLikely;
  const { t } = useT();
  const { setup, validation, persistPlayers, patchOptions } = useMostLikelySetup();
  const { startSession, clearError } = useMostLikelySession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getMostLikelyCategories().length;
  const cardCount = countMostLikelyPrompts({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('mostLikely');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('most_likely');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('mostLikely.name')}
      subtitle={t('setup.mostLikelySubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players, { optional: true }),
        useCategoriesLink(
          gameId,
          setup.categoryIds.length,
          totalCategories,
          cardCount,
          'prompts',
        ),
        useContentLink(gameId, setup.contentLevels),
      ]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="layers"
            title={t('setup.sessionLength')}
            hint={t('setup.promptCountHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.cardCount}
              onChange={(cardCount) => patchOptions({ cardCount })}
              options={[
                { value: 10, label: '10' },
                { value: 20, label: '20' },
                { value: 30, label: '30' },
              ]}
            />
          </QuickControlBlock>
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Would You Rather
 * ------------------------------------------------------------------ */

function WouldRatherQuickSetup({ gameId }: { gameId: string }) {
  const accent = getGame(gameId)?.accent ?? color.gameWouldRather;
  const { t } = useT();
  const { setup, validation, patchOptions } = useWouldRatherSetup();
  const { startSession, clearError } = useWouldRatherSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getWouldRatherCategories().length;
  const cardCount = countWouldRatherDilemmas({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.categoriesOk && validation.contentOk && validation.spicyOk && cardCount > 0;

  const onStart = () => {
    clearError();
    clearOthers('wouldRather');
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('would_you_rather');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('wouldRather.name')}
      subtitle={t('setup.wouldSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={onStart}
      links={[
        useCategoriesLink(
          gameId,
          setup.categoryIds.length,
          totalCategories,
          cardCount,
          'dilemmas',
        ),
        useContentLink(gameId, setup.contentLevels),
      ]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="layers"
            title={t('setup.sessionLength')}
            hint={t('setup.dilemmaCountHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.cardCount}
              onChange={(cardCount) => patchOptions({ cardCount })}
              options={[
                { value: 10, label: '10' },
                { value: 20, label: '20' },
                { value: 30, label: '30' },
              ]}
            />
          </QuickControlBlock>
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Gimbar
 * ------------------------------------------------------------------ */

function GimbarQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameGimbar;
  const { setup, validation, persistPlayers, patchOptions } = useGimbarSetup();
  const { startSession, clearError } = useGimbarSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getGimbarCategories().length;
  const cardCount = countGimbarCards({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('gimbar');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('gimbar');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('gimbar.name')}
      subtitle={t('setup.gimbarSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(gameId, setup.categoryIds.length, totalCategories, cardCount, 'cards'),
        useContentLink(gameId, setup.contentLevels),
      ]}
      controls={
        <QuickControls>
          <QuickControlBlock icon="clock" title={t('setup.turnLength')} accent={accent}>
            <Segmented<number>
              accent={accent}
              value={setup.turnSeconds}
              onChange={(turnSeconds) => patchOptions({ turnSeconds })}
              options={[
                { value: 45, label: '45s' },
                { value: 60, label: '60s' },
                { value: 90, label: '90s' },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <QuickControlBlock
            icon="refresh"
            title={t('setup.turnsEach')}
            hint={t('setup.turnsEachHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.roundsPerPlayer}
              onChange={(roundsPerPlayer) => patchOptions({ roundsPerPlayer })}
              options={[
                { value: 1, label: '1' },
                { value: 2, label: '2' },
                { value: 3, label: '3' },
              ]}
            />
          </QuickControlBlock>
          {GIMBAR_TILT_SUPPORTED ? (
            <>
              <QuickDivider />
              <Toggle
                accent={accent}
                label={t('setup.tiltAnswer')}
                hint={t('setup.tiltHint')}
                value={setup.control === 'tilt'}
                onPress={() =>
                  patchOptions({ control: setup.control === 'tilt' ? 'tap' : 'tilt' })
                }
              />
            </>
          ) : null}
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Mesob
 * ------------------------------------------------------------------ */

function MesobQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameMesob;
  const { setup, validation, persistPlayers, patchOptions } = useMesobSetup();
  const { startSession, clearError } = useMesobSession();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);
  const canStart = validation.playersOk && validation.contentOk && validation.spicyOk;

  const onStart = async () => {
    clearError();
    clearOthers('mesob');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('mesob');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('mesob.name')}
      example="mesob"
      subtitle={t('setup.mesobSubtitle')}
      canStart={canStart}
      footerNote={canStart ? undefined : t('setup.addPlayers420')}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[usePlayersLink(gameId, setup.players), useContentLink(gameId, setup.contentLevels)]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="pencil"
            title={t('setup.slipsEach')}
            hint={t('setup.slipsEachHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.wordsPerPlayer}
              onChange={(wordsPerPlayer) => patchOptions({ wordsPerPlayer })}
              options={[
                { value: 2, label: '2' },
                { value: 3, label: '3' },
                { value: 4, label: '4' },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <QuickControlBlock icon="clock" title={t('setup.turnLength')} accent={accent}>
            <Segmented<number>
              accent={accent}
              value={setup.turnSeconds}
              onChange={(turnSeconds) => patchOptions({ turnSeconds })}
              options={[
                { value: 30, label: '30s' },
                { value: 45, label: '45s' },
                { value: 60, label: '60s' },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.addDeckSlips')}
            hint={t('setup.addDeckSlipsHint')}
            value={setup.deckTopUp}
            onPress={() => patchOptions({ deckTopUp: !setup.deckTopUp })}
          />
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Mizan
 * ------------------------------------------------------------------ */

function MizanQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameMizan;
  const { setup, validation, persistPlayers, patchOptions } = useMizanSetup();
  const { startSession, clearError } = useMizanSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const teamsAllowed = setup.players.length >= MIZAN_TEAMS_MIN_PLAYERS;
  const mode: MizanMode = teamsAllowed ? setup.mode : 'together';
  const cardCount = countMizanSpectra({
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk && validation.contentOk && validation.spicyOk && cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('mizan');
    await persistPlayers();
    const result = startSession({ ...setup, mode });
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('mizan');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('mizan.name')}
      example="mizan"
      subtitle={t('setup.mizanSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[usePlayersLink(gameId, setup.players), useContentLink(gameId, setup.contentLevels)]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="users"
            title={t('setup.mode')}
            hint={
              teamsAllowed
                ? t('setup.modeTeamsHint')
                : t('setup.modeLockedHint')
            }
            accent={accent}
          >
            <Segmented<MizanMode>
              accent={accent}
              value={mode}
              onChange={(next) => patchOptions({ mode: next })}
              options={[
                { value: 'teams', label: t('setup.teams'), disabled: !teamsAllowed },
                { value: 'together', label: t('setup.together') },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          {mode === 'teams' ? (
            <QuickControlBlock icon="trophy" title={t('setup.playTo')} accent={accent}>
              <Segmented<number>
                accent={accent}
                value={setup.pointsToWin}
                onChange={(pointsToWin) => patchOptions({ pointsToWin })}
                options={[
                  { value: 8, label: '8 pts' },
                  { value: 10, label: '10 pts' },
                  { value: 15, label: '15 pts' },
                ]}
              />
            </QuickControlBlock>
          ) : (
            <QuickControlBlock icon="layers" title={t('setup.rounds')} accent={accent}>
              <Segmented<number>
                accent={accent}
                value={setup.rounds}
                onChange={(rounds) => patchOptions({ rounds })}
                options={[
                  { value: 5, label: '5' },
                  { value: 8, label: '8' },
                  { value: 12, label: '12' },
                ]}
              />
            </QuickControlBlock>
          )}
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Wink Killer
 * ------------------------------------------------------------------ */

function WinkKillerQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameWinkKiller;
  const { setup, validation, persistPlayers, patchOptions } = useWinkKillerSetup();
  const { startSession, clearError } = useWinkKillerSession();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);
  const twoAllowed = setup.players.length >= WINK_TWO_KILLERS_MIN_PLAYERS;
  const detectiveAllowed = setup.players.length >= WINK_DETECTIVE_MIN_PLAYERS;
  const canStart = validation.playersOk;

  const onStart = async () => {
    clearError();
    clearOthers('winkKiller');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('wink_killer');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('wink.name')}
      subtitle={t('setup.winkSubtitle')}
      canStart={canStart}
      footerNote={canStart ? undefined : t('setup.addPlayers430')}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[usePlayersLink(gameId, setup.players)]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="eyeOff"
            title={t('setup.killers')}
            hint={
              twoAllowed ? t('setup.twoKillersHint') : t('setup.twoKillersLocked')
            }
            accent={accent}
          >
            <Segmented<1 | 2>
              accent={accent}
              value={twoAllowed ? setup.killerCount : 1}
              onChange={(killerCount) => patchOptions({ killerCount })}
              options={[
                { value: 1, label: t('setup.oneKiller') },
                { value: 2, label: t('setup.twoKillers'), disabled: !twoAllowed },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.detective')}
            hint={
              detectiveAllowed
                ? t('setup.detectiveHint')
                : t('setup.detectiveLocked')
            }
            value={detectiveAllowed && setup.detective}
            onPress={() => {
              if (detectiveAllowed) patchOptions({ detective: !setup.detective });
            }}
          />
        </QuickControls>
      }
    />
  );
}

/* ------------------------------------------------------------------ *
 * Insider
 * ------------------------------------------------------------------ */

function InsiderQuickSetup({ gameId }: { gameId: string }) {
  const { t } = useT();
  const accent = getGame(gameId)?.accent ?? color.gameInsider;
  const { setup, validation, persistPlayers, patchOptions } = useInsiderSetup();
  const { startSession, clearError } = useInsiderSession();
  const { settings } = useSettings();
  const clearOthers = useStartGame();
  const [startError, setStartError] = useState<string | null>(null);

  const totalCategories = getImpostorCategories().length;
  const cardCount = countInsiderWords({
    categoryIds: setup.categoryIds,
    contentLevels: setup.contentLevels,
    contentLanguage: settings.contentLanguage,
  });
  const canStart =
    validation.playersOk &&
    validation.categoriesOk &&
    validation.contentOk &&
    validation.spicyOk &&
    cardCount > 0;

  const onStart = async () => {
    clearError();
    clearOthers('insider');
    await persistPlayers();
    const result = startSession(setup);
    if ('error' in result) {
      setStartError(result.error);
      return;
    }
    void saveLastPlayedGame('insider');
    router.replace(`/session/${result.session.sessionId}`);
  };

  return (
    <QuickSetup
      accent={accent}
      title={t('insider.name')}
      example="insider"
      subtitle={t('setup.insiderSubtitle')}
      canStart={canStart}
      footerNote={useStartNote(canStart, cardCount)}
      startError={startError}
      onClearError={() => setStartError(null)}
      onStart={() => {
        void onStart();
      }}
      links={[
        usePlayersLink(gameId, setup.players),
        useCategoriesLink(gameId, setup.categoryIds.length, totalCategories, cardCount, 'words'),
        useContentLink(gameId, setup.contentLevels),
      ]}
      controls={
        <QuickControls>
          <QuickControlBlock
            icon="clock"
            title={t('setup.findTime')}
            hint={t('setup.findTimeHint')}
            accent={accent}
          >
            <Segmented<number>
              accent={accent}
              value={setup.timerSeconds}
              onChange={(timerSeconds) => patchOptions({ timerSeconds })}
              options={[
                { value: 180, label: '3 min' },
                { value: 300, label: '5 min' },
                { value: 420, label: '7 min' },
              ]}
            />
          </QuickControlBlock>
          <QuickDivider />
          <Toggle
            accent={accent}
            label={t('setup.privateVoting')}
            hint={t('setup.privateVotingHint')}
            value={setup.votingMode === 'private'}
            onPress={() =>
              patchOptions({ votingMode: setup.votingMode === 'private' ? 'group' : 'private' })
            }
          />
        </QuickControls>
      }
    />
  );
}
