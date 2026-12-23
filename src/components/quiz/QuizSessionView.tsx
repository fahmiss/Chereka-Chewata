import { router } from 'expo-router';
import { preload } from 'expo-audio';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { getCategoryName } from '../../content/categories';
import { localizeText } from '../../content/localize';
import {
  currentQuizPlayer,
  currentQuizQuestion,
  selectedQuizAnswer,
} from '../../domain/quiz/machine';
import { useQuizSession } from '../../domain/quiz/SessionContext';
import type { QuizAnswer, QuizSession } from '../../domain/quiz/types';
import { hapticImpact, hapticSuccess } from '../../theme/haptics';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { SOUND_VOLUME } from '../../theme/soundLevels';
import { useSoundEffect } from '../../theme/useSoundEffect';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { ReportCardButton } from '../session/ReportCardButton';
import { SessionShell } from '../session/SessionShell';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { GlyphDisk } from '../ui/GlyphDisk';
import { useT } from '../../i18n';

const ACCENT = color.gameQuiz;
const STAGES = ['ready', 'question', 'reveal', 'result'] as const;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
/** Quiz-show colour per answer slot, so the table can call "the green one". */
const LETTER_COLORS = [
  color.gameImpostor,
  color.gameWouldRather,
  color.gameMostLikely,
  color.gameTaboo,
] as const;
const CORRECT_SOUND = require('../../../assets/sounds/quiz-correct.wav');
const INCORRECT_SOUND = require('../../../assets/sounds/quiz-incorrect.wav');

void preload(CORRECT_SOUND);
void preload(INCORRECT_SOUND);

function leaveQuiz(clear: () => void) {
  router.replace('/home');
  clear();
}

function Ready({ session }: { session: QuizSession }) {
  const { dispatch, clearSession } = useQuizSession();
  const { t, uiFont, uiFontBold } = useT();
  const enter = useEnterAnimation(0, 18);
  const compete = session.setup.playMode === 'compete';

  return (
    <SessionShell
      eyebrow={compete ? t('quiz.compete') : t('quiz.passPlay')}
      scrollable
      centerContent
      stage="ready"
      stages={STAGES}
      accent={ACCENT}
      onEndGame={() => leaveQuiz(clearSession)}
      footer={<PrimaryButton label={t('quiz.begin')} icon="checkCircle" onPress={dispatch.begin} />}
    >
      <Animated.View style={[styles.center, enter]}>
        <GlyphDisk icon="question" accent={ACCENT} size={108} />
        <Text style={[type.displayLg, styles.centerTitle, uiFontBold ? { fontFamily: uiFontBold } : null]}>{t('quiz.ready')}</Text>
        <Text style={[type.body, styles.centerBody, uiFont ? { fontFamily: uiFont } : null]}>
          {compete
            ? t('quiz.competeIntro', { n: session.setup.players.length, rounds: session.setup.roundsPerPlayer })
            : t('quiz.casualIntro', { n: session.questions.length })}
        </Text>
      </Animated.View>
    </SessionShell>
  );
}

function Question({ session }: { session: QuizSession }) {
  const { dispatch, clearSession } = useQuizSession();
  const { t, uiFont } = useT();
  const question = currentQuizQuestion(session);
  const player = currentQuizPlayer(session);
  const selected = selectedQuizAnswer(session);
  const revealed = session.phase === 'answer_reveal';
  const last = session.questionIndex + 1 >= session.questions.length;
  const enter = useEnterAnimation(session.questionIndex, 12);
  const playCorrect = useSoundEffect(CORRECT_SOUND, SOUND_VOLUME.cue);
  const playIncorrect = useSoundEffect(INCORRECT_SOUND, SOUND_VOLUME.cue);

  if (!question) return null;

  const select = (answer: QuizAnswer) => {
    if (revealed) return;
    if (answer.correct) {
      hapticSuccess();
      playCorrect();
    } else {
      hapticImpact('medium');
      playIncorrect();
    }
    dispatch.selectAnswer(answer.id);
  };

  const explanation = localizeText(session.contentLanguage, {
    en: question.explanation_en ?? undefined,
    am: question.explanation_am ?? undefined,
  });

  return (
    <SessionShell
      eyebrow={t('quiz.progress', { n: session.questionIndex + 1, total: session.questions.length })}
      instruction={revealed ? undefined : t('quiz.tapAnswer')}
      stage={revealed ? 'reveal' : 'question'}
      stages={STAGES}
      accent={ACCENT}
      onEndGame={() => leaveQuiz(clearSession)}
      footer={revealed ? (
        <View style={styles.footer}>
          <PrimaryButton
            label={last ? t('quiz.seeResults') : t('quiz.nextQuestion')}
            icon={last ? 'trophy' : 'chevronRight'}
            onPress={dispatch.continueAfterReveal}
          />
          <ReportCardButton
            game="quiz"
            cardId={question.id}
            onReported={dispatch.continueAfterReveal}
          />
        </View>
      ) : undefined}
    >
      <Animated.ScrollView style={[styles.questionWrap, enter]} contentContainerStyle={styles.questionContent} showsVerticalScrollIndicator={false}>
        {player ? (
          <View style={styles.turnRow}>
            <Text style={[styles.turn, uiFont ? { fontFamily: uiFont } : null]}>{t('quiz.playerTurn', { name: player.displayName })}</Text>
            <Text style={[type.numeric, styles.meta, uiFont ? { fontFamily: uiFont } : null]}>{t('quiz.points', { score: session.scores[player.id] ?? 0 })}</Text>
          </View>
        ) : null}
        <Text style={[type.label, styles.meta, uiFont ? { fontFamily: uiFont } : null]}>
          {getCategoryName(question.category_id, session.contentLanguage)} · {t(`quiz.${question.difficulty}` as 'quiz.easy' | 'quiz.medium' | 'quiz.hard')}
        </Text>
        <Text
          style={[
            type.titleLg,
            styles.questionText,
            session.contentLanguage !== 'en' ? { fontFamily: family.ethiopic.bold } : null,
          ]}
        >
          {localizeText(session.contentLanguage, {
            en: question.question_en,
            am: question.question_am,
          })}
        </Text>

        <View style={styles.answers}>
          {session.currentAnswers.map((answer, index) => (
            <AnswerCard
              key={answer.id}
              answer={answer}
              letter={LETTERS[index]!}
              slotColor={LETTER_COLORS[index % LETTER_COLORS.length]!}
              language={session.contentLanguage}
              revealed={revealed}
              selected={selected?.id === answer.id}
              onPress={() => select(answer)}
            />
          ))}

          {revealed ? (
            <View style={styles.feedback}>
              <View style={styles.feedbackTitle}>
                <Icon
                  name={selected?.correct ? 'checkCircle' : 'close'}
                  size={22}
                  color={selected?.correct ? color.success : color.dangerUrgency}
                  strokeWidth={2.5}
                />
                <Text
                  style={[
                    type.titleMd,
                    { color: selected?.correct ? color.success : color.textPrimary },
                  ]}
                >
                  {selected?.correct
                    ? session.setup.playMode === 'compete'
                      ? t('quiz.nicePoint')
                      : t('quiz.nice')
                    : t('quiz.notThisTime')}
                </Text>
              </View>
              {explanation ? (
                <Text
                  style={[
                    type.bodySm,
                    styles.explanation,
                    session.contentLanguage !== 'en'
                      ? { fontFamily: family.ethiopic.regular }
                      : null,
                  ]}
                >
                  {explanation}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>
    </SessionShell>
  );
}

function AnswerCard({
  answer,
  letter,
  slotColor,
  language,
  revealed,
  selected,
  onPress,
}: {
  answer: QuizAnswer;
  letter: string;
  slotColor: string;
  language: QuizSession['contentLanguage'];
  revealed: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const correct = revealed && answer.correct;
  const incorrectSelection = revealed && selected && !answer.correct;
  const tint = correct ? color.success : incorrectSelection ? color.dangerUrgency : slotColor;

  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: revealed }}
      disabled={revealed}
      haptic="none"
      onPress={onPress}
      scaleTo={0.985}
      style={[
        styles.answer,
        { borderColor: alpha(tint, correct || incorrectSelection || selected ? 0.85 : 0.32) },
        (correct || incorrectSelection || selected) && { backgroundColor: alpha(tint, 0.13) },
        revealed && !correct && !selected ? styles.dimmed : null,
      ]}
    >
      <View
        style={[
          styles.letter,
          selected || correct || incorrectSelection
            ? { backgroundColor: tint, borderColor: tint }
            : { backgroundColor: alpha(tint, 0.16), borderColor: alpha(tint, 0.6) },
        ]}
      >
        <Text
          style={[
            styles.letterText,
            { color: selected || correct || incorrectSelection ? color.void : tint },
          ]}
        >
          {letter}
        </Text>
      </View>
      <Text
        style={[
          type.bodyStrong,
          styles.answerText,
          language !== 'en' ? { fontFamily: family.ethiopic.medium } : null,
        ]}
      >
        {localizeText(language, { en: answer.text_en, am: answer.text_am })}
      </Text>
      {correct || incorrectSelection ? (
        <Icon
          name={correct ? 'check' : 'close'}
          size={19}
          color={tint}
          strokeWidth={2.8}
        />
      ) : null}
    </PressableScale>
  );
}

function Result({ session }: { session: QuizSession }) {
  const { dispatch, clearSession } = useQuizSession();
  const { t, uiFont } = useT();
  const compete = session.setup.playMode === 'compete';
  const played = session.correctCount + session.incorrectCount;
  const accuracy = played ? Math.round((session.correctCount / played) * 100) : 0;
  const leaderboard = session.setup.players
    .map((player) => ({ ...player, score: session.scores[player.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);
  const topScore = leaderboard[0]?.score ?? 0;
  const winners = leaderboard.filter((player) => player.score === topScore);

  return (
    <SessionShell
      eyebrow={t('quiz.complete')}
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="quiz" onPlayAgain={dispatch.rematch} onLeave={clearSession} />
      }
    >
      <Animated.ScrollView
        contentContainerStyle={styles.result}
        showsVerticalScrollIndicator={false}
      >
        <ResultHero
          scene="celebrate"
          accent={ACCENT}
          title={
            compete
              ? winners.length > 1
                ? t('quiz.tie')
                : t('quiz.wins', { name: winners[0]?.displayName ?? t('quiz.winner') })
              : t('quiz.roundDone')
          }
          detail={compete
            ? winners.length > 1
              ? t('quiz.tieDetail', { names: winners.map((player) => player.displayName).join(', '), score: topScore })
              : t('quiz.winDetail', { name: winners[0]?.displayName ?? t('quiz.winner'), score: topScore })
            : t('quiz.groupDetail', { correct: session.correctCount, played, accuracy })}
          uiFont={uiFont}
        />

        {compete ? (
          <View style={styles.leaderboard}>
            {leaderboard.map((player, index) => {
              const rank =
                leaderboard.findIndex((other) => other.score === player.score) + 1;
              const isWinner = player.score === topScore;
              return (
                <View
                  key={player.id}
                  style={[styles.scoreRow, isWinner && styles.winnerRow]}
                >
                  <View style={[styles.rank, isWinner && { backgroundColor: alpha(ACCENT, 0.18) }]}>
                    {rank === 1 ? (
                      <Icon name="trophy" size={19} color={ACCENT} />
                    ) : (
                      <Text style={[type.numeric, styles.rankText]}>{rank}</Text>
                    )}
                  </View>
                  <Text style={[type.bodyStrong, styles.playerName]}>{player.displayName}</Text>
                  <Text style={[type.numeric, { color: isWinner ? ACCENT : color.textPrimary }]}>
                    {player.score}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.summaryRow}>
            <SummaryStat value={String(played)} label={t('quiz.questions')} uiFont={uiFont} />
            <SummaryStat value={`${accuracy}%`} label={t('quiz.groupAccuracy')} uiFont={uiFont} />
          </View>
        )}
      </Animated.ScrollView>
    </SessionShell>
  );
}

function SummaryStat({ value, label, uiFont }: { value: string; label: string; uiFont?: string }) {
  return (
    <View style={styles.summaryStat}>
      <Text style={[type.displayMd, { color: ACCENT }]}>{value}</Text>
      <Text style={[type.bodySm, styles.summaryLabel, uiFont ? { fontFamily: uiFont } : null]}>{label}</Text>
    </View>
  );
}

export function QuizSessionView({ session }: { session: QuizSession }) {
  if (session.phase === 'ready') return <Ready session={session} />;
  if (session.phase === 'result') return <Result session={session} />;
  return <Question session={session} />;
}

const styles = StyleSheet.create({
  footer: {
    gap: space[2],
  },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  centerTitle: {
    color: color.textPrimary,
    textAlign: 'center',
  },
  centerBody: {
    color: color.textSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  questionWrap: {
    flex: 1,
    minHeight: 0,
  },
  questionContent: { paddingBottom: space[4] },
  turnRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[3] },
  turn: {
    ...type.titleMd,
    color: color.textPrimary,
    marginBottom: space[2],
    flex: 1,
  },
  meta: {
    color: color.textMuted,
    textTransform: 'capitalize',
    marginBottom: space[3],
  },
  questionText: {
    color: color.textPrimary,
    fontFamily: family.display.extrabold,
    fontSize: 26,
    lineHeight: 34,
    marginBottom: space[4],
  },
  answers: {
    gap: space[3],
    paddingBottom: space[3],
  },
  answer: {
    minHeight: 64,
    borderRadius: radius.medium,
    borderWidth: 1,
    backgroundColor: alpha(color.surfaceRaised, 0.72),
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  letter: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    ...type.brushTitle,
    fontSize: 20,
    lineHeight: 26,
    // Knewave leans right; nudge back to the optical centre.
    marginLeft: -2,
  },
  answerText: {
    color: color.textPrimary,
    flex: 1,
  },
  dimmed: {
    opacity: 0.48,
  },
  feedback: {
    borderRadius: radius.medium,
    backgroundColor: alpha(color.surfaceRaised, 0.65),
    padding: space[4],
    gap: space[2],
  },
  feedbackTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  explanation: {
    color: color.textSecondary,
    lineHeight: 21,
  },
  result: {
    alignItems: 'center',
    gap: space[4],
    paddingBottom: space[5],
  },
  leaderboard: {
    width: '100%',
    gap: space[2],
  },
  scoreRow: {
    minHeight: 58,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: alpha(color.surfaceRaised, 0.62),
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[3],
  },
  winnerRow: {
    borderColor: alpha(ACCENT, 0.55),
    backgroundColor: alpha(ACCENT, 0.11),
  },
  rank: {
    width: 36,
    height: 36,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    color: color.textMuted,
  },
  playerName: {
    color: color.textPrimary,
    flex: 1,
  },
  summaryRow: {
    width: '100%',
    flexDirection: 'row',
    gap: space[3],
  },
  summaryStat: {
    flex: 1,
    minHeight: 108,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: alpha(ACCENT, 0.28),
    backgroundColor: alpha(ACCENT, 0.09),
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
  },
  summaryLabel: {
    color: color.textMuted,
    textAlign: 'center',
  },
});
