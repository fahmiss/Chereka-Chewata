import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Segmented, Toggle } from '../../../../src/components/ui/Selectable';
import { SetupScreen } from '../../../../src/components/ui/SetupScreen';
import { Surface } from '../../../../src/components/ui/Surface';
import { getGame } from '../../../../src/domain/games';
import { useSetup } from '../../../../src/domain/impostor/SetupContext';
import { useTabooSetup } from '../../../../src/domain/taboo/SetupContext';
import { color, overlay, space } from '../../../../src/theme/tokens';
import { family, type } from '../../../../src/theme/typography';
import { useT } from '../../../../src/i18n';

function Group({
  label,
  children,
  quiet = false,
}: {
  label: string;
  children: ReactNode;
  quiet?: boolean;
}) {
  if (quiet) {
    return (
      <View style={styles.quietGroup}>
        <Text style={styles.quietGroupLabel}>{label}</Text>
        {children}
      </View>
    );
  }
  return (
    <Surface contentStyle={styles.group}>
      <Text style={[type.eyebrow, styles.groupLabel]}>{label}</Text>
      {children}
    </Surface>
  );
}

function Note({ text }: { text: string }) {
  return (
    <View style={styles.note}>
      <Text style={[type.bodySm, styles.noteText]}>{text}</Text>
    </View>
  );
}

/**
 * Advanced settings only. Everything a table changes between rounds now lives
 * inline on the quick-setup overview — Who's the Liar?, Who's Most Likely To
 * and Would You Rather have nothing left here, so they bounce back.
 */
export default function OptionsScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const id = String(gameId);
  const accent = getGame(id)?.accent ?? color.gameImpostor;

  if (id === 'taboo') return <TabooOptions accent={accent} />;
  if (id === 'impostor') return <ImpostorOptions accent={accent} />;
  return <Redirect href={`/game/${id}/setup/review`} />;
}

function ImpostorOptions({ accent }: { accent: string }) {
  const { t } = useT();
  const { setup, patchOptions } = useSetup();

  return (
    <SetupScreen
      stepLabel={t('setup.moreOptions')}
      title={t('setup.advanced')}
      subtitle={t('setup.impostorAdvanced')}
      accent={accent}
      quiet
      primaryLabel={t('setup.done')}
      onPrimary={() => router.back()}
    >
      <Group label={t('setup.voting')} quiet>
        <Segmented<'group' | 'private'>
          accent={accent}
          value={setup.votingMode}
          onChange={(votingMode) => patchOptions({ votingMode })}
          options={[
            { value: 'group', label: t('setup.groupDecides') },
            { value: 'private', label: t('setup.privateInApp') },
          ]}
        />
        <Note
          text={
            setup.votingMode === 'group'
              ? t('setup.groupDefault')
              : t('setup.privateVoteDetail')
          }
        />
      </Group>

      <Group label={t('setup.round')} quiet>
        <Toggle
          accent={accent}
          label={t('setup.randomStarter')}
          value={setup.randomStartPlayer}
          onPress={() => patchOptions({ randomStartPlayer: !setup.randomStartPlayer })}
        />
      </Group>
    </SetupScreen>
  );
}

function TabooOptions({ accent }: { accent: string }) {
  const { t } = useT();
  const { setup, patchOptions } = useTabooSetup();

  return (
    <SetupScreen
      stepLabel={t('setup.moreOptions')}
      title={t('setup.advanced')}
      subtitle={t('setup.tabooAdvanced')}
      accent={accent}
      primaryLabel={t('setup.done')}
      onPrimary={() => router.back()}
    >
      <Group label={t('setup.rules')}>
        <Toggle
          accent={accent}
          label={t('setup.skipCosts')}
          hint={t('setup.skipOffHint')}
          value={setup.skipPenalty}
          onPress={() => patchOptions({ skipPenalty: !setup.skipPenalty })}
        />
        <View style={styles.divider} />
        <Note text={t('setup.tabooRulesNote')} />
      </Group>
    </SetupScreen>
  );
}

const styles = StyleSheet.create({
  group: {
    padding: space[5],
    gap: space[4],
  },
  groupLabel: {
    color: color.textMuted,
  },
  quietGroup: {
    gap: space[4],
    paddingVertical: space[2],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
  },
  quietGroupLabel: {
    color: color.textSecondary,
    fontFamily: family.grotesque.semibold,
    fontSize: 14,
    lineHeight: 18,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noteText: {
    color: color.textMuted,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: overlay.hairline,
  },
});
