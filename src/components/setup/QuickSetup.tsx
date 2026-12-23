import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameExample, type ExampleGame } from './GameExample';
import { SecondaryButton } from '../ui/SecondaryButton';
import { StyleSheet, Text, View } from 'react-native';
import { alpha, color, radius, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { Dialog } from '../ui/Dialog';
import { Icon, type IconName } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { SetupScreen } from '../ui/SetupScreen';
import { Surface } from '../ui/Surface';
import { useT } from '../../i18n';
import { useOfflinePlay } from '../../offline/useOfflinePlay';
import { usesPreviewLook } from '../../theme/previewLook';

export type QuickLink = {
  icon: IconName;
  title: string;
  /** The current answer, in the group's words. */
  value: string;
  detail: string;
  href: Href;
};

type Props = {
  accent: string;
  /** Game name — this screen is the game's front door, not a step in a journey. */
  title: string;
  subtitle?: string;
  links: QuickLink[];
  /** Inline controls a table actually changes between rounds. */
  controls?: ReactNode;
  /** Advanced settings that stay one tap away. */
  more?: QuickLink;
  canStart: boolean;
  footerNote?: string;
  onStart: () => void;
  startError: string | null;
  onClearError: () => void;
  example?: ExampleGame;
};

/**
 * One ready-to-play overview per game, replacing the mandatory
 * players → categories → content → options → review journey.
 *
 * Defaults are already playable, so the only required action is Start game.
 * Everything else is a drill-down that returns here.
 */
export function QuickSetup({
  accent,
  title,
  subtitle,
  links,
  controls,
  more,
  canStart,
  footerNote,
  onStart,
  startError,
  onClearError,
  example,
}: Props) {
  const { t } = useT();
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const quiet = usesPreviewLook(String(gameId ?? ''));
  const { blocked, setBlocked, guard } = useOfflinePlay(String(gameId ?? ''));
  const [seenExample, setSeenExample] = useState(false);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [startAfterExample, setStartAfterExample] = useState(false);
  useEffect(() => {
    let active = true;
    if (example) void AsyncStorage.getItem(`chereka.example.${example}.v1`).then((value) => { if (active) setSeenExample(value === 'seen'); }).catch(() => undefined);
    return () => { active = false; };
  }, [example]);
  const begin = () => {
    if (example && !seenExample) { setStartAfterExample(true); setExampleOpen(true); }
    else onStart();
  };
  const start = () => {
    void guard(begin);
  };
  return (
    <SetupScreen
      stepLabel={t('setup.quick')}
      title={title}
      brushTitle
      subtitle={subtitle ?? t('setup.readyDefault')}
      accent={accent}
      primaryLabel={t('setup.startGame')}
      primaryDisabled={!canStart}
      footerNote={footerNote}
      onPrimary={start}
      quiet={quiet}
    >
      {quiet ? (
        <View style={styles.quietLinks}>
          {links.map((link, index) => (
            <View key={link.title}>
              {index > 0 ? <QuickDivider quiet /> : null}
              <QuickLinkRow link={link} accent={accent} quiet />
            </View>
          ))}
        </View>
      ) : (
        <Surface contentStyle={styles.links}>
          {links.map((link, index) => (
            <View key={link.title}>
              {index > 0 ? <QuickDivider /> : null}
              <QuickLinkRow link={link} accent={accent} />
            </View>
          ))}
        </Surface>
      )}

      {controls}
      {example ? <SecondaryButton label={t('setup.practice')} icon="book" onPress={() => { setStartAfterExample(false); setExampleOpen(true); }} /> : null}
      {example && exampleOpen ? <GameExample game={example} accent={accent} startAfter={startAfterExample} onDismiss={() => setExampleOpen(false)} onComplete={() => {
        setExampleOpen(false);
        setSeenExample(true);
        void AsyncStorage.setItem(`chereka.example.${example}.v1`, 'seen').catch(() => undefined);
        if (startAfterExample) void guard(onStart);
      }} /> : null}

      {more ? (
        quiet ? (
          <View style={styles.quietLinks}>
            <QuickLinkRow link={more} accent={accent} quiet />
          </View>
        ) : (
          <Surface contentStyle={styles.links}>
            <QuickLinkRow link={more} accent={accent} />
          </Surface>
        )
      ) : null}

      <Dialog
        visible={!!startError}
        icon="alert"
        accent={color.dangerUrgency}
        title={t('setup.couldNotStart')}
        message={startError ?? undefined}
        confirmLabel={t('common.gotIt')}
        confirmTone="danger"
        onConfirm={onClearError}
      />
      <Dialog
        visible={blocked}
        icon="alert"
        accent={accent}
        title={t('offline.playBlockedTitle')}
        message={t('offline.playBlockedBody')}
        confirmLabel={t('common.gotIt')}
        onConfirm={() => setBlocked(false)}
      />
    </SetupScreen>
  );
}

function QuickLinkRow({
  link,
  accent,
  quiet = false,
}: {
  link: QuickLink;
  accent: string;
  quiet?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${link.title}. ${link.value}. ${link.detail}`}
      onPress={() => router.push(link.href)}
      haptic="selection"
      scaleTo={0.985}
      style={quiet ? styles.quietLink : styles.link}
    >
      {quiet ? (
        <Icon name={link.icon} size={20} color={color.textPrimary} />
      ) : (
        <View style={[styles.linkIcon, { backgroundColor: alpha(accent, 0.12) }]}>
          <Icon name={link.icon} size={20} color={accent} />
        </View>
      )}
      <View style={styles.linkCopy}>
        <Text style={[type.bodyStrong, styles.linkTitle]}>{link.title}</Text>
        <Text style={[type.body, styles.linkValue]} numberOfLines={1}>
          {link.value}
        </Text>
        <Text style={[type.bodySm, styles.linkDetail]} numberOfLines={1}>
          {link.detail}
        </Text>
      </View>
      <Icon name="chevronRight" size={20} color={color.textMuted} />
    </PressableScale>
  );
}

/** Card wrapping the inline controls for a game. */
export function QuickControls({ children }: { children: ReactNode }) {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const quiet = usesPreviewLook(String(gameId ?? ''));
  if (quiet) return <View style={styles.quietControls}>{children}</View>;
  return <Surface contentStyle={styles.controls}>{children}</Surface>;
}

/** A labelled control (heading + hint) sitting above its input. */
export function QuickControlBlock({
  icon,
  title,
  hint,
  accent,
  children,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  accent: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.block}>
      <View style={styles.blockHeading}>
        <Icon name={icon} size={20} color={accent} />
        <View style={styles.blockCopy}>
          <Text style={[type.bodyStrong, styles.linkTitle]}>{title}</Text>
          {hint ? <Text style={[type.bodySm, styles.linkDetail]}>{hint}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

export function QuickDivider({ quiet }: { quiet?: boolean }) {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const preview = quiet ?? usesPreviewLook(String(gameId ?? ''));
  return <View style={preview ? styles.quietDivider : styles.divider} />;
}

const styles = StyleSheet.create({
  links: {
    paddingVertical: space[1],
  },
  quietLinks: {
    paddingVertical: space[1],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
  },
  link: {
    minHeight: 76,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  quietLink: {
    minHeight: 76,
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkCopy: {
    flex: 1,
    gap: 1,
  },
  linkTitle: {
    color: color.textPrimary,
  },
  linkValue: {
    color: color.textPrimary,
  },
  linkDetail: {
    color: color.textMuted,
  },
  divider: {
    height: 1,
    marginHorizontal: space[4],
    backgroundColor: color.borderSubtle,
  },
  quietDivider: {
    height: 1,
    backgroundColor: color.borderSubtle,
  },
  controls: {
    padding: space[4],
    gap: space[4],
  },
  quietControls: {
    paddingVertical: space[2],
    gap: space[4],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: color.borderSubtle,
  },
  block: {
    gap: space[3],
  },
  blockHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  blockCopy: {
    flex: 1,
    gap: 2,
  },
});
