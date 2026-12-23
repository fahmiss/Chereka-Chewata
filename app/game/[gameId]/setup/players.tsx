import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '../../../../src/components/ui/Icon';
import { PressableScale } from '../../../../src/components/ui/PressableScale';
import { SecondaryButton } from '../../../../src/components/ui/SecondaryButton';
import { SetupScreen } from '../../../../src/components/ui/SetupScreen';
import { BOMB_MAX_PLAYERS, BOMB_MIN_PLAYERS } from '../../../../src/domain/bomb/types';
import { useGameSetup } from '../../../../src/domain/useGameSetup';
import { IMPOSTOR_MAX_PLAYERS, IMPOSTOR_MIN_PLAYERS } from '../../../../src/domain/impostor/types';
import { MOST_LIKELY_MAX_PLAYERS } from '../../../../src/domain/mostLikely/types';
import { TABOO_MAX_PLAYERS, TABOO_MIN_PLAYERS } from '../../../../src/domain/taboo/types';
import { QUIZ_MAX_PLAYERS, QUIZ_MIN_PLAYERS } from '../../../../src/domain/quiz/types';
import { useT } from '../../../../src/i18n';
import { useEnterAnimation } from '../../../../src/theme/motion';
import { alpha, color, overlay, radius, space } from '../../../../src/theme/tokens';
import { seatColor } from '../../../../src/theme/seats';
import { family, type } from '../../../../src/theme/typography';
import { usesPreviewLook } from '../../../../src/theme/previewLook';

type RowProps = {
  index: number;
  name: string;
  accent: string;
  canRemove: boolean;
  onChange: (text: string) => void;
  onRemove: () => void;
};

function PlayerRow({
  index,
  name,
  accent,
  canRemove,
  onChange,
  onRemove,
}: RowProps) {
  const { t, uiFont } = useT();
  const [focused, setFocused] = useState(false);
  const enter = useEnterAnimation(index);
  // Same colour this seat wears on the Players tab and the pass-the-phone screen.
  const seat = seatColor(index);

  return (
    <Animated.View
      style={[
        styles.playerRow,
        enter,
        {
          borderColor: focused ? alpha(accent, 0.6) : overlay.hairline,
          borderTopColor: focused ? alpha(accent, 0.6) : overlay.hairlineTop,
          backgroundColor: focused ? alpha(accent, 0.1) : overlay.glass,
        },
      ]}
    >
      <View
        style={[
          styles.seat,
          { backgroundColor: alpha(seat, 0.18), borderColor: alpha(seat, 0.45) },
        ]}
      >
        <Text style={[styles.seatText, { color: seat }]}>
          {name.trim().charAt(0).toUpperCase() || String(index + 1)}
        </Text>
      </View>

      <TextInput
        value={name}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={t('setup.playerPlaceholder', { n: index + 1 })}
        placeholderTextColor={color.textMuted}
        selectTextOnFocus
        style={[styles.input, uiFont ? { fontFamily: uiFont } : null]}
        autoCapitalize="words"
        maxLength={24}
        accessibilityLabel={t('setup.playerName', { n: index + 1 })}
      />

      <View style={styles.rowActions}>
        <MiniButton
          icon="close"
          label={t('setup.removePlayer', { n: index + 1 })}
          tint={color.dangerUrgency}
          disabled={!canRemove}
          onPress={onRemove}
        />
      </View>
    </Animated.View>
  );
}

function MiniButton({
  icon,
  label,
  onPress,
  disabled,
  tint,
}: {
  icon: 'close';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tint?: string;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      haptic="selection"
      scaleTo={0.9}
      style={[styles.mini, disabled && styles.miniDisabled]}
    >
      <Icon name={icon} size={16} color={tint ?? color.textSecondary} strokeWidth={2.4} />
    </PressableScale>
  );
}

export default function PlayerSetupScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const { t } = useT();
  const {
    setup,
    addPlayer,
    removePlayer,
    renamePlayer,
    fillDefaultNames,
    useLastGroup,
    validation,
    accent,
    isTaboo,
    isMostLikely,
    isBomb,
    isQuiz,
    spec,
  } = useGameSetup(gameId);
  const MIN = spec
    ? spec.minPlayers
    : isQuiz
    ? QUIZ_MIN_PLAYERS
    : isMostLikely
    ? 0
    : isBomb
      ? BOMB_MIN_PLAYERS
      : isTaboo
        ? TABOO_MIN_PLAYERS
        : IMPOSTOR_MIN_PLAYERS;
  const MAX = spec
    ? spec.maxPlayers
    : isQuiz
    ? QUIZ_MAX_PLAYERS
    : isMostLikely
    ? MOST_LIKELY_MAX_PLAYERS
    : isBomb
      ? BOMB_MAX_PLAYERS
    : isTaboo
      ? TABOO_MAX_PLAYERS
      : IMPOSTOR_MAX_PLAYERS;

  const names = setup.players.map((player) => player.displayName.trim().toLowerCase());
  const hasDuplicates = names.some(
    (name, index) => name.length > 0 && names.indexOf(name) !== index,
  );
  const atLimit = setup.players.length >= MAX;
  const quiet = usesPreviewLook(gameId);

  return (
    <SetupScreen
      stepLabel={t('setup.players')}
      title={t('setup.playersTitle')}
      quiet={quiet}
      subtitle={
        isQuiz
          ? t('setup.quizPlayers')
          : isMostLikely
          ? t('setup.optionalPlayers')
          : t('setup.playersSubtitle', { min: MIN, max: MAX })
      }
      accent={accent}
      primaryLabel={t('setup.done')}
      primaryDisabled={!validation.playersOk}
      footerNote={
        !validation.playersOk
          ? isMostLikely
            ? t('setup.clearBlank')
            : t('setup.addMinimum', { min: MIN })
          : hasDuplicates
            ? t('setup.duplicateNames')
            : isMostLikely && setup.players.length === 0
              ? t('setup.continueNoNames')
              : undefined
      }
      onPrimary={() => router.back()}
    >
      <View style={styles.quickRow}>
        <SecondaryButton
          label={t('setup.defaultNames')}
          icon="refresh"
          onPress={fillDefaultNames}
          style={styles.half}
        />
        <SecondaryButton
          label={t('setup.savedPlayers')}
          icon="users"
          onPress={() => {
            void useLastGroup();
          }}
          style={styles.half}
        />
      </View>

      <View style={styles.countRow}>
        <Text style={quiet ? styles.quietCountLabel : [type.eyebrow, styles.countLabel]}>
          {t('setup.atTableLabel')}
        </Text>
        <Text style={[type.numeric, { color: accent }]}>
          {setup.players.length}/{MAX}
        </Text>
      </View>

      {setup.players.map((player, index) => (
        <PlayerRow
          key={player.id}
          index={index}
          accent={accent}
          name={player.displayName}
          canRemove={isMostLikely ? setup.players.length > 0 : setup.players.length > MIN}
          onChange={(text) => renamePlayer(player.id, text)}
          onRemove={() => removePlayer(player.id)}
        />
      ))}

      <SecondaryButton
        label={atLimit ? t('setup.playerLimit') : t('players.add')}
        icon={atLimit ? 'lock' : 'plus'}
        onPress={addPlayer}
        disabled={atLimit}
      />
    </SetupScreen>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    gap: space[3],
  },
  half: {
    flex: 1,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space[2],
  },
  countLabel: {
    color: color.textMuted,
  },
  quietCountLabel: {
    color: color.textSecondary,
    fontFamily: family.grotesque.semibold,
    fontSize: 14,
    lineHeight: 18,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderRadius: radius.medium,
    borderWidth: 1,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    minHeight: 60,
  },
  seat: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatText: {
    fontFamily: family.grotesque.bold,
    fontSize: 15,
    lineHeight: 18,
  },
  input: {
    flex: 1,
    color: color.textPrimary,
    fontFamily: family.grotesque.medium,
    fontSize: 17,
    paddingVertical: space[3],
  },
  rowActions: {
    flexDirection: 'row',
    gap: 4,
  },
  mini: {
    width: 34,
    height: 34,
    borderRadius: radius.small,
    backgroundColor: overlay.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniDisabled: {
    opacity: 0.25,
  },
});
