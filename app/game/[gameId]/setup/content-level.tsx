import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Dialog } from '../../../../src/components/ui/Dialog';
import type { IconName } from '../../../../src/components/ui/Icon';
import { OptionRow } from '../../../../src/components/ui/Selectable';
import { SetupScreen } from '../../../../src/components/ui/SetupScreen';
import { countBombCards } from '../../../../src/content/bomb';
import { countImpostorWords } from '../../../../src/content/impostor';
import { countLiarPairs } from '../../../../src/content/liar';
import { countMostLikelyPrompts } from '../../../../src/content/mostLikely';
import { countTabooCards } from '../../../../src/content/taboo';
import { countWouldRatherDilemmas } from '../../../../src/content/wouldRather';
import { featureFlags } from '../../../../src/config/features';
import { useGameSetup } from '../../../../src/domain/useGameSetup';
import { useSettings } from '../../../../src/domain/settings/SettingsContext';
import type { ContentLevel } from '../../../../src/domain/impostor/types';
import { useEnterAnimation } from '../../../../src/theme/motion';
import { color, space } from '../../../../src/theme/tokens';
import { useT } from '../../../../src/i18n';
import { usesPreviewLook } from '../../../../src/theme/previewLook';

const LEVELS: {
  id: ContentLevel;
  icon: IconName;
  accent: string;
}[] = [
  {
    id: 'family',
    icon: 'home',
    accent: color.success,
  },
  {
    id: 'friends',
    icon: 'users',
    accent: color.brandPrimary,
  },
  {
    id: 'spicy',
    icon: 'flame',
    accent: color.dangerUrgency,
  },
];

export default function ContentLevelScreen() {
  const { t } = useT();
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const {
    setup,
    toggleContentLevel,
    acknowledgeSpicy,
    validation,
    accent,
    isLiar,
    isTaboo,
    isMostLikely,
    isWouldRather,
    isBomb,
    isQuiz,
    spec,
  } = useGameSetup(gameId);
  const { settings } = useSettings();
  const [spicyPromptVisible, setSpicyPromptVisible] = useState(false);

  if (isQuiz) return <Redirect href="/game/quiz/setup/review" />;

  const lang = settings.contentLanguage;
  const countFor = (contentLevels: ContentLevel[]) =>
    spec
      ? spec.countCards({ categoryIds: setup.categoryIds, contentLevels, contentLanguage: lang })
      : isBomb
      ? countBombCards({
          categoryIds: setup.categoryIds,
          contentLevels,
          contentLanguage: lang,
        })
      : isWouldRather
        ? countWouldRatherDilemmas({
          categoryIds: setup.categoryIds,
          contentLevels,
          contentLanguage: lang,
        })
      : isMostLikely
        ? countMostLikelyPrompts({
            categoryIds: setup.categoryIds,
            contentLevels,
            contentLanguage: lang,
          })
        : isTaboo
          ? countTabooCards({
              categoryIds: setup.categoryIds,
              contentLevels,
              contentLanguage: lang,
            })
          : isLiar
            ? countLiarPairs({
                categoryIds: setup.categoryIds,
                contentLevels,
                contentLanguage: lang,
              })
            : countImpostorWords({
                categoryIds: setup.categoryIds,
                contentLevels,
                contentLanguage: lang,
              });
  const selectedCount = countFor(setup.contentLevels);

  const onToggle = (level: ContentLevel) => {
    if (level === 'spicy' && !featureFlags.spicyContent) return;
    if (
      level === 'spicy' &&
      !setup.contentLevels.includes('spicy') &&
      !setup.spicyAcknowledged
    ) {
      setSpicyPromptVisible(true);
      return;
    }
    toggleContentLevel(level);
  };

  return (
    <SetupScreen
      stepLabel={t('setup.content')}
      title={t('setup.contentTitle')}
      subtitle={
        featureFlags.spicyContent
          ? t('setup.contentIntro')
          : t('setup.contentIntroSoon')
      }
      accent={accent}
      quiet={usesPreviewLook(gameId)}
      primaryLabel={t('setup.done')}
      primaryDisabled={!validation.contentOk || !validation.spicyOk || selectedCount === 0}
      footerNote={
        !validation.contentOk
          ? t('setup.pickLevel')
          : !validation.spicyOk
            ? t('setup.confirmSpicy')
            : selectedCount === 0
              ? t('setup.noCombination')
              : t('setup.cardsAvailable', { count: selectedCount })
      }
      onPrimary={() => router.back()}
    >
      <View style={styles.list}>
        {LEVELS.map((level, index) => {
          const comingSoon = level.id === 'spicy' && !featureFlags.spicyContent;
          return (
            <LevelRow
              key={level.id}
              index={index}
              title={comingSoon ? t('setup.spicySoon') : t(`setup.${level.id}` as 'setup.family' | 'setup.friends' | 'setup.spicy')}
              body={comingSoon ? t('setup.spicySoonBody') : t(`setup.${level.id}Body` as 'setup.familyBody' | 'setup.friendsBody' | 'setup.spicyBody')}
              icon={level.icon}
              accent={level.accent}
              selected={setup.contentLevels.includes(level.id) && !comingSoon}
              count={countFor([level.id])}
              comingSoon={comingSoon}
              onPress={() => onToggle(level.id)}
            />
          );
        })}
      </View>

      <Dialog
        visible={spicyPromptVisible}
        icon="flame"
        accent={color.dangerUrgency}
        title={t('setup.enableSpicyTitle')}
        message={t('setup.enableSpicyMessage')}
        confirmLabel={t('setup.enableSpicy')}
        confirmTone="danger"
        onConfirm={() => {
          acknowledgeSpicy();
          toggleContentLevel('spicy');
          setSpicyPromptVisible(false);
        }}
        cancelLabel={t('common.cancel')}
        onCancel={() => setSpicyPromptVisible(false)}
      />
    </SetupScreen>
  );
}

function LevelRow({
  index,
  title,
  body,
  icon,
  accent,
  selected,
  count,
  comingSoon,
  onPress,
}: {
  index: number;
  title: string;
  body: string;
  icon: IconName;
  accent: string;
  selected: boolean;
  count: number;
  comingSoon: boolean;
  onPress: () => void;
}) {
  const { t } = useT();
  const enter = useEnterAnimation(index);
  const meta = comingSoon
    ? undefined
    : count > 0
      ? t('setup.cardCount', { count })
      : t('setup.unavailableCategories');

  return (
    <Animated.View style={enter}>
      <OptionRow
        title={title}
        description={body}
        meta={meta}
        icon={icon}
        accent={accent}
        selected={selected}
        disabled={comingSoon || (count === 0 && !selected)}
        style={comingSoon ? styles.comingSoon : undefined}
        onPress={onPress}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: space[3],
  },
  comingSoon: {
    opacity: 0.72,
  },
});
