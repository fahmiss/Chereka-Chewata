import { router, useLocalSearchParams } from 'expo-router';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../../../src/components/ui/Icon';
import { PressableScale } from '../../../src/components/ui/PressableScale';
import { IconButton, Screen } from '../../../src/components/ui/Screen';
import { useQuizSetup } from '../../../src/domain/quiz/SetupContext';
import type { QuizPlayMode } from '../../../src/domain/quiz/types';
import { useEnterAnimation } from '../../../src/theme/motion';
import { color, space } from '../../../src/theme/tokens';
import { family, type } from '../../../src/theme/typography';
import { GlyphDisk } from '../../../src/components/ui/GlyphDisk';
import { useT } from '../../../src/i18n';

export default function QuizModeScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const { patchOptions } = useQuizSetup();
  const enter = useEnterAnimation(0, 16);
  const { t, uiFont } = useT();
  const modes: { id: QuizPlayMode; title: string; description: string; details: string; icon: IconName }[] = [
    { id: 'pass_play', title: t('quiz.passPlay'), description: t('setup.quizCasualSubtitle'), details: t('setup.quizCasualDetails'), icon: 'phone' },
    { id: 'compete', title: t('quiz.compete'), description: t('setup.quizCompeteDescription'), details: t('setup.quizCompeteDetails'), icon: 'trophy' },
  ];

  if (gameId !== 'quiz') {
    router.replace(`/game/${String(gameId)}/setup/review`);
    return null;
  }

  const choose = (playMode: QuizPlayMode) => {
    patchOptions({ playMode });
    router.push('/game/quiz/setup/review');
  };

  return (
    <Screen accent={color.gameQuiz}>
      <View style={styles.nav}>
        <IconButton name="arrowLeft" label={t('setup.back')} onPress={() => router.back()} />
      </View>
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        style={enter}
      >
        <GlyphDisk icon="question" accent={color.gameQuiz} size={92} />
        <View style={styles.heading}>
          <Text style={[styles.modeLabel, uiFont ? { fontFamily: uiFont } : null]}>{t('quiz.name')}</Text>
          <Text style={[type.displayLg, styles.title, uiFont ? { fontFamily: uiFont } : null]}>{t('setup.quizModeTitle')}</Text>
          <Text style={[type.body, styles.subtitle, uiFont ? { fontFamily: uiFont } : null]}>{t('setup.quizModeBody')}</Text>
        </View>

        <View style={styles.modes}>
          {modes.map((mode) => (
            <PressableScale
              key={mode.id}
              accessibilityRole="button"
              accessibilityLabel={`${mode.title}. ${mode.description}. ${mode.details}`}
              haptic="medium"
              onPress={() => choose(mode.id)}
              scaleTo={0.98}
              style={[styles.card, mode.id === 'compete' ? styles.cardLast : null]}
            >
              <Icon name={mode.icon} size={22} color={color.textPrimary} />
              <View style={styles.copy}>
                <Text style={[type.titleLg, styles.modeTitle]}>{mode.title}</Text>
                <Text style={[type.body, styles.description]}>{mode.description}</Text>
                <Text style={[type.mono, styles.details]}>{mode.details}</Text>
              </View>
              <Icon name="chevronRight" size={22} color={color.textSecondary} />
            </PressableScale>
          ))}
        </View>
      </Animated.ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: {
    paddingHorizontal: space[6],
    paddingTop: space[2],
  },
  content: {
    paddingHorizontal: space[6],
    paddingTop: space[5],
    paddingBottom: space[10],
    gap: space[6],
  },
  heading: {
    gap: space[2],
  },
  modeLabel: {
    color: color.textSecondary,
    fontFamily: family.grotesque.semibold,
    fontSize: 14,
    lineHeight: 18,
  },
  title: {
    color: color.textPrimary,
  },
  subtitle: {
    color: color.textSecondary,
    fontSize: 17,
    lineHeight: 26,
  },
  modes: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
  },
  card: {
    minHeight: 88,
    paddingVertical: space[4],
    gap: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: color.borderSubtle,
  },
  cardLast: {
    borderBottomWidth: 0,
  },
  copy: {
    flex: 1,
    gap: space[2],
  },
  modeTitle: {
    color: color.textPrimary,
  },
  description: {
    color: color.textSecondary,
  },
  details: {
    color: color.textMuted,
    fontSize: 12,
  },
});
