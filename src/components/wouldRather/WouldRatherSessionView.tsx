import { router } from 'expo-router';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { localizeText } from '../../content/localize';
import { currentDilemma } from '../../domain/wouldRather/machine';
import { useWouldRatherSession } from '../../domain/wouldRather/SessionContext';
import type { WouldRatherSession, WouldRatherSide } from '../../domain/wouldRather/types';
import { useEnterAnimation } from '../../theme/motion';
import { alpha, color, glow, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';
import { ReportCardButton } from '../session/ReportCardButton';
import { SessionShell } from '../session/SessionShell';
import { ResultHero } from '../session/ResultHero';
import { ResultActions } from '../session/ResultActions';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SecondaryButton } from '../ui/SecondaryButton';
import { useT } from '../../i18n';

const ACCENT = color.gameWouldRather;
const OPTION_B = color.brandPrimary;
const STAGES = ['choose', 'discuss', 'result'] as const;

function endGame(clear: () => void) {
  router.replace('/home');
  clear();
}

/**
 * One card, two states: read → agreed.
 *
 * The room argues out loud and someone taps the option they landed on — there
 * is no per-player input, so no pass-the-phone and no countdown ceremony. The
 * card never moves between states; only the verdict styling changes.
 */
function DilemmaCard({ session }: { session: WouldRatherSession }) {
  const { dispatch, clearSession } = useWouldRatherSession();
  const { t, uiFontBold } = useT();
  const dilemma = currentDilemma(session);
  const chosen = session.chosen;
  const last = session.index + 1 >= session.deck.length;
  const enter = useEnterAnimation(1, 16);

  return (
    <SessionShell
      eyebrow={t('wouldRather.progress', { n: session.index + 1, total: session.deck.length })}
      stage={chosen ? 'discuss' : 'choose'}
      stages={STAGES}
      accent={ACCENT}
      scrollable
      centerContent
      instruction={chosen ? t('wouldRather.changeInstruction') : t('wouldRather.chooseInstruction')}
      onEndGame={() => endGame(clearSession)}
      // Same slots in both states so the card above never shifts once tapped.
      footer={
        <View style={styles.footer}>
          <PrimaryButton
            label={chosen ? (last ? t('wouldRather.finish') : t('wouldRather.next')) : t('wouldRather.tapChoice')}
            icon={chosen ? 'chevronRight' : undefined}
            disabled={!chosen}
            onPress={dispatch.nextDilemma}
          />
          <SecondaryButton label={t('wouldRather.skip')} onPress={dispatch.skipDilemma} />
          {dilemma ? (
            <ReportCardButton
              game="would_you_rather"
              cardId={dilemma.id}
              onReported={dispatch.skipDilemma}
            />
          ) : null}
        </View>
      }
    >
      <Animated.View style={[styles.body, enter]}>
        <Option
          side="a"
          label={t('wouldRather.optionA')}
          text={
            dilemma
              ? localizeText(session.contentLanguage, {
                  en: dilemma.option_a_en,
                  am: dilemma.option_a_am,
                })
              : undefined
          }
          ethiopic={session.contentLanguage !== 'en'}
          tint={ACCENT}
          chosen={chosen}
          onPress={() => dispatch.chooseSide('a')}
        />
        <View style={styles.orBadge} accessibilityElementsHidden>
          <Text style={[styles.orText, uiFontBold ? { fontFamily: uiFontBold } : null]}>{t('wouldRather.or')}</Text>
        </View>
        <Option
          side="b"
          label={t('wouldRather.optionB')}
          text={
            dilemma
              ? localizeText(session.contentLanguage, {
                  en: dilemma.option_b_en,
                  am: dilemma.option_b_am,
                })
              : undefined
          }
          ethiopic={session.contentLanguage !== 'en'}
          tint={OPTION_B}
          chosen={chosen}
          onPress={() => dispatch.chooseSide('b')}
        />
      </Animated.View>
    </SessionShell>
  );
}

function Option({
  side,
  label,
  text,
  ethiopic,
  tint,
  chosen,
  onPress,
}: {
  side: WouldRatherSide;
  label: string;
  text?: string;
  ethiopic?: boolean;
  tint: string;
  chosen: WouldRatherSide | null;
  onPress: () => void;
}) {
  const { uiFont } = useT();
  const isChosen = chosen === side;
  const isRejected = chosen !== null && !isChosen;

  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected: isChosen }}
      accessibilityLabel={`${label}. ${text ?? ''}`}
      onPress={onPress}
      haptic="medium"
      scaleTo={0.98}
      style={[
        styles.option,
        { borderColor: alpha(tint, isChosen ? 0.85 : 0.45) },
        isChosen && { backgroundColor: alpha(tint, 0.14) },
        isChosen ? glow(tint, 0.35, 20) : null,
        isRejected && styles.rejected,
      ]}
    >
      <View style={styles.optionHead}>
        <Text style={[type.eyebrow, { color: tint }, uiFont ? { fontFamily: uiFont } : null]}>{label}</Text>
        {isChosen ? (
          <View style={[styles.tick, { backgroundColor: tint }]}>
            <Icon name="check" size={14} color={color.void} strokeWidth={3.2} />
          </View>
        ) : null}
      </View>
      <Text
        style={[
          type.titleLg,
          styles.optionText,
          ethiopic ? { fontFamily: family.ethiopic.bold } : null,
        ]}
      >
        {text}
      </Text>
    </PressableScale>
  );
}

function Result({ session }: { session: WouldRatherSession }) {
  const { dispatch, clearSession } = useWouldRatherSession();
  const { t, uiFont } = useT();
  const detail = session.playedCount === 0
    ? t('wouldRather.summaryEmpty')
    : session.playedCount === 1
      ? t('wouldRather.summaryOne')
      : t('wouldRather.summaryMany', { n: session.playedCount });

  return (
    <SessionShell
      eyebrow={t('wouldRather.complete')}
      scrollable
      centerContent
      stage="result"
      stages={STAGES}
      accent={ACCENT}
      footer={
        <ResultActions gameId="would_you_rather" onPlayAgain={dispatch.rematch} onLeave={clearSession} />
      }
    >
      <View style={styles.ended}>
        <ResultHero scene="celebrate" accent={ACCENT} title={t('wouldRather.wrap')} detail={detail} uiFont={uiFont} />
      </View>
    </SessionShell>
  );
}

export function WouldRatherSessionView({ session }: { session: WouldRatherSession }) {
  if (session.phase === 'ended') return <Result session={session} />;
  return <DilemmaCard session={session} />;
}

const styles = StyleSheet.create({
  footer: {
    gap: space[3],
  },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space[3],
  },
  option: {
    padding: space[5],
    borderWidth: 1,
    borderRadius: radius.large,
    backgroundColor: alpha(color.surfaceRaised, 0.72),
    gap: space[3],
    minHeight: 150,
    justifyContent: 'center',
  },
  optionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    // Reserve the tick's height so the body text below doesn't shift the
    // moment a choice is tapped — the row is 24pt tall with or without it.
    minHeight: 24,
  },
  optionText: {
    color: color.textPrimary,
    fontFamily: family.display.extrabold,
    fontSize: 26,
    lineHeight: 33,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejected: {
    opacity: 0.45,
  },
  orBadge: {
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: alpha(color.textPrimary, 0.2),
    backgroundColor: color.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    // Overlap both option cards so the badge reads as the hinge between them.
    marginVertical: -space[5],
    zIndex: 1,
    ...glow(color.void, 0.6, 14),
  },
  orText: {
    ...type.brushTitle,
    color: color.textPrimary,
    paddingRight: 2,
  },
  hint: {
    color: color.textSecondary,
    textAlign: 'center',
  },
  ended: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  endedBadge: {
    width: 72,
    height: 72,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: alpha(ACCENT, 0.4),
    backgroundColor: alpha(ACCENT, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  endedTitle: {
    color: color.textPrimary,
  },
});
