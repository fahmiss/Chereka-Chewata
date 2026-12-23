import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useEwnetSession } from '../../domain/ewnetWeysSaks/context';
import {
  castVote,
  currentBlufferId,
  currentQuestion,
  currentVoterId,
  ewnetPlayerName,
  ewnetStandings,
  fooledCount,
  nextRound,
  readyForPrivateStep,
  startBluffs,
  submitBluff,
  validateBluff,
  voteOptions,
} from '../../domain/ewnetWeysSaks/machine';
import type { EwnetSession } from '../../domain/ewnetWeysSaks/types';
import { alpha, color, overlay, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { PassPhoneHandoff } from '../session/PassPhoneHandoff';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { Standings } from '../session/Scoreboards';
import { SessionShell } from '../session/SessionShell';
import { MetaChip } from '../ui/Chip';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { Surface } from '../ui/Surface';
import { PrivateScreenGuard } from '../session/PrivateScreenGuard';
import { ReportCardButton } from '../session/ReportCardButton';
import { useT } from '../../i18n';

const ACCENT = color.gameEwnetWeysSaks;
const STAGES = ['bluff', 'vote', 'truth', 'result'] as const;

function endGame(clearSession: () => void) {
  router.replace('/home');
  clearSession();
}

function Intro({ session }: { session: EwnetSession }) {
  const { t } = useT();
  const { apply, clearSession } = useEwnetSession();
  const question = currentQuestion(session);
  return (
    <SessionShell
      eyebrow={t('ewnet.roundOf', { round: session.roundIndex + 1, total: session.deck.length })}
      stage="bluff"
      stages={STAGES}
      scrollable
      centerContent
      instruction={t('ewnet.introInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('ewnet.writeAnswers')} icon="pencil" onPress={() => apply(startBluffs)} />}
    >
      <Surface accent={ACCENT} active contentStyle={styles.questionCard}>
        <MetaChip icon="question" label={t('ewnet.question')} tint={ACCENT} />
        <Text style={[type.displayMd, styles.question]}>{question.question_en}</Text>
        <Text style={[type.bodySm, styles.muted]}>{t('ewnet.dontSay')}</Text>
      </Surface>
    </SessionShell>
  );
}

function Handoff({ session, kind }: { session: EwnetSession; kind: 'bluff' | 'vote' }) {
  const { t } = useT();
  const { apply, clearSession } = useEwnetSession();
  const playerId = kind === 'bluff' ? currentBlufferId(session) : currentVoterId(session);
  return (
    <PassPhoneHandoff
      name={ewnetPlayerName(session, playerId)}
      index={(kind === 'bluff' ? session.bluffIndex : session.voteIndex) + 1}
      total={kind === 'bluff' ? session.bluffOrder.length : session.voteOrder.length}
      accent={ACCENT}
      eyebrow={t(kind === 'bluff' ? 'ewnet.privateBluff' : 'ewnet.privateVote')}
      stage={kind === 'bluff' ? 'bluff' : 'vote'}
      stages={STAGES}
      note={t(kind === 'bluff' ? 'ewnet.keepAnswer' : 'ewnet.keepVote')}
      onReady={() => apply(readyForPrivateStep)}
      onEndGame={() => endGame(clearSession)}
    />
  );
}

function BluffEntry({ session }: { session: EwnetSession }) {
  const { t, uiFont } = useT();
  const { apply, clearSession } = useEwnetSession();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const playerId = currentBlufferId(session);
  const submit = () => {
    const issue = validateBluff(session, value);
    if (issue) {
      setError(issue === 'Write a believable answer first.' ? t('ewnet.emptyError') : t('ewnet.duplicateError'));
      return;
    }
    apply((current) => submitBluff(current, value));
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
    <SessionShell
      eyebrow={t('ewnet.yourAnswer')}
      stage="bluff"
      stages={STAGES}
      title={ewnetPlayerName(session, playerId)}
      headingStyle="context"
      instruction={t('ewnet.submitInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={<PrimaryButton label={t('ewnet.lockAnswer')} icon="lock" disabled={!value.trim()} onPress={submit} />}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.entryScroll}>
        <Surface contentStyle={styles.entryCard}>
          <Text style={[type.titleMd, styles.entryQuestion]}>{currentQuestion(session).question_en}</Text>
          <TextInput
            autoFocus
            value={value}
            onChangeText={(text) => {
              setValue(text);
              setError(null);
            }}
            onSubmitEditing={submit}
            placeholder={t('ewnet.placeholder')}
            placeholderTextColor={color.textMuted}
            maxLength={60}
            returnKeyType="done"
            style={[styles.input, uiFont ? { fontFamily: uiFont } : null]}
            accessibilityLabel={t('ewnet.yourAnswer')}
          />
          <View style={styles.inputMeta}>
            <Text style={[type.bodySm, { color: error ? color.dangerUrgency : color.textMuted }]}>
              {error ?? t('ewnet.revealCheck')}
            </Text>
            <Text style={[type.mono, styles.count]}>{value.length}/60</Text>
          </View>
        </Surface>
      </ScrollView>
    </SessionShell>
    </KeyboardAvoidingView>
  );
}

function Vote({ session }: { session: EwnetSession }) {
  const { t } = useT();
  const { apply, clearSession } = useEwnetSession();
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => setSelected(null), [session.voteIndex]);
  return (
    <SessionShell
      eyebrow={t('ewnet.findTruth')}
      stage="vote"
      stages={STAGES}
      title={ewnetPlayerName(session, currentVoterId(session))}
      headingStyle="context"
      instruction={t('ewnet.voteInstruction')}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t('ewnet.lockAnswer')}
          icon="lock"
          disabled={!selected}
          onPress={() => selected && apply((current) => castVote(current, selected))}
        />
      }
    >
      <ScrollView contentContainerStyle={styles.answerList} showsVerticalScrollIndicator={false}>
        <Text style={[type.titleMd, styles.voteQuestion]}>{currentQuestion(session).question_en}</Text>
        {voteOptions(session).map((answer, index) => (
          <PressableScale
            key={answer.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: selected === answer.id }}
            onPress={() => setSelected(answer.id)}
            haptic="selection"
            style={[
              styles.answerOption,
              selected === answer.id && {
                borderColor: alpha(ACCENT, 0.7),
                backgroundColor: alpha(ACCENT, 0.14),
              },
            ]}
          >
            <Text style={[type.numeric, { color: selected === answer.id ? ACCENT : color.textMuted }]}>
              {String.fromCharCode(65 + index)}
            </Text>
            <Text style={[type.titleMd, styles.answerText]}>{answer.text}</Text>
            {selected === answer.id ? <Icon name="checkCircle" color={ACCENT} /> : null}
          </PressableScale>
        ))}
      </ScrollView>
    </SessionShell>
  );
}

function RoundResult({ session }: { session: EwnetSession }) {
  const { t } = useT();
  const { apply, clearSession } = useEwnetSession();
  const question = currentQuestion(session);
  return (
    <SessionShell
      eyebrow={t('ewnet.roundReveal', { round: session.roundIndex + 1 })}
      stage="truth"
      stages={STAGES}
      title={t('ewnet.truthOut')}
      headingStyle="context"
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <PrimaryButton
          label={t(session.roundIndex + 1 >= session.deck.length ? 'ewnet.finalScores' : 'ewnet.nextRound')}
          icon={session.roundIndex + 1 >= session.deck.length ? 'trophy' : 'chevronRight'}
          onPress={() => apply(nextRound)}
        />
      }
    >
      <ScrollView contentContainerStyle={styles.resultList} showsVerticalScrollIndicator={false}>
        <Text style={[type.body, styles.resultQuestion]}>{question.question_en}</Text>
        {[...session.answers].sort((a, b) => Number(b.isTruth) - Number(a.isTruth)).map((answer) => {
          const fooled = fooledCount(session, answer.id);
          return (
            <Surface
              key={answer.id}
              accent={answer.isTruth ? color.success : ACCENT}
              active={answer.isTruth}
              contentStyle={styles.resultAnswer}
            >
              <View style={styles.resultTop}>
                <Text style={[type.titleMd, styles.answerText, answer.isTruth && styles.truthAnswer]}>{answer.text}</Text>
                <MetaChip
                  icon={answer.isTruth ? 'checkCircle' : 'users'}
                  label={answer.isTruth ? t('ewnet.true') : t('ewnet.fooled', { count: fooled })}
                  tint={answer.isTruth ? color.success : ACCENT}
                />
              </View>
              <Text style={[type.bodySm, styles.muted]}>
                {answer.isTruth ? t('ewnet.realAnswer') : t('ewnet.writtenBy', { name: ewnetPlayerName(session, answer.authorId), points: fooled })}
              </Text>
              {answer.isTruth ? <Text style={[type.body, styles.explanation]}>{question.explanation_en}</Text> : null}
            </Surface>
          );
        })}
        {session.knownTruthIds.length ? <Text style={[type.body, styles.resultQuestion]}>{t('ewnet.knewTruth', { names: session.knownTruthIds.map((id) => ewnetPlayerName(session, id)).join(', ') })}</Text> : null}
        <Text style={[type.eyebrow, styles.muted]}>{t('ewnet.standings')}</Text>
        <Standings rows={ewnetStandings(session).map((p) => ({ id: p.id, name: p.displayName, score: p.score }))} accent={ACCENT} />
        <ReportCardButton game="ewnet_weys_saks" cardId={question.id} />
        {question.source_url ? <SecondaryButton label={t('ewnet.source', { name: question.source_name ?? t('ewnet.readMore') })} quiet onPress={() => { void Linking.openURL(question.source_url!).catch(() => undefined); }} /> : null}
      </ScrollView>
    </SessionShell>
  );
}

function Final({ session }: { session: EwnetSession }) {
  const { t } = useT();
  const { rematch, clearSession } = useEwnetSession();
  const rows = ewnetStandings(session).map((row) => ({ id: row.id, name: row.displayName, score: row.score }));
  const top = rows[0]?.score ?? 0;
  const winners = rows.filter((row) => row.score === top).map((row) => row.name);
  return (
    <SessionShell
      eyebrow={t('ewnet.final')}
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      onEndGame={() => endGame(clearSession)}
      footer={
        <ResultActions gameId="ewnet_weys_saks" onPlayAgain={() => rematch()} onLeave={clearSession} />
      }
    >
      <ScrollView contentContainerStyle={styles.finalContent} showsVerticalScrollIndicator={false}>
        <ResultHero
          scene="celebrate"
          accent={ACCENT}
          title={winners.length > 1 ? t('ewnet.tie') : t('ewnet.wins', { name: winners[0] ?? t('ewnet.nobody') })}
          detail={t(winners.length > 1 ? 'ewnet.tieDetail' : 'ewnet.winDetail', { names: winners.join(', '), score: top, rounds: session.deck.length })}
        />
        <Standings rows={rows} accent={ACCENT} />
      </ScrollView>
    </SessionShell>
  );
}

export function EwnetWeysSaksSessionView({ session }: { session: EwnetSession }) {
  switch (session.phase) {
    case 'round_intro': return <Intro session={session} />;
    case 'bluff_handoff': return <Handoff session={session} kind="bluff" />;
    case 'bluff_entry': return <PrivateScreenGuard name={ewnetPlayerName(session, currentBlufferId(session))} accent={ACCENT}><BluffEntry session={session} /></PrivateScreenGuard>;
    case 'vote_handoff': return <Handoff session={session} kind="vote" />;
    case 'vote_select': return <PrivateScreenGuard name={ewnetPlayerName(session, currentVoterId(session))} accent={ACCENT}><Vote session={session} /></PrivateScreenGuard>;
    case 'round_result': return <RoundResult session={session} />;
    case 'final': return <Final session={session} />;
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  entryScroll: { paddingBottom: space[4] },
  questionCard: { padding: space[6], gap: space[5] },
  question: { color: color.textPrimary, lineHeight: 34 },
  muted: { color: color.textMuted },
  entryCard: { padding: space[5], gap: space[4] },
  entryQuestion: { color: color.textPrimary, fontSize: 22, lineHeight: 29 },
  input: {
    minHeight: 72,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: alpha(ACCENT, 0.45),
    backgroundColor: overlay.glass,
    paddingHorizontal: space[4],
    paddingVertical: space[4],
    color: color.textPrimary,
    fontFamily: family.body.regular,
    fontSize: 19,
  },
  inputMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: space[3] },
  count: { color: color.textMuted },
  answerList: { gap: space[3], paddingBottom: space[6] },
  voteQuestion: { color: color.textPrimary, fontSize: 22, lineHeight: 29, marginBottom: space[2] },
  answerOption: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    backgroundColor: overlay.glass,
  },
  answerText: { color: color.textPrimary, flex: 1 },
  resultList: { gap: space[3], paddingBottom: space[6] },
  resultQuestion: { color: color.textSecondary, marginBottom: space[2] },
  truthAnswer: { color: color.success, fontSize: 26, lineHeight: 33 },
  explanation: { color: color.textSecondary },
  resultAnswer: { padding: space[4], gap: space[2] },
  resultTop: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  finalContent: { gap: space[5], paddingBottom: space[6] },
  finalSubtitle: { color: color.textSecondary, textAlign: 'center' },
});
