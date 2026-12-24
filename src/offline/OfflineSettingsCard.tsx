import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dialog } from '../components/ui/Dialog';
import { Icon } from '../components/ui/Icon';
import { PressableScale } from '../components/ui/PressableScale';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { Surface } from '../components/ui/Surface';
import { GAMES } from '../domain/games';
import { useT } from '../i18n';
import { localizedGame } from '../i18n/gameCatalog';
import { color, overlay, radius, space } from '../theme/tokens';
import { type } from '../theme/typography';
import { formatMegabytes } from './format';
import { useOffline } from './OfflineContext';

export function OfflineSettingsCard() {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const { status, progress, downloading, error, lastPack, download, cancel, removeOptional, applyUpdate, refresh } =
    useOffline();
  const [confirm, setConfirm] = useState<'essential' | 'full' | 'remove' | null>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void refresh({ checkUpdate: true });
  }, [refresh]);

  if (!status) {
    return (
      <Surface contentStyle={styles.card}>
        <Header
          title={t('offline.eyebrow')}
          subtitle={t('offline.checking')}
          font={font}
        />
      </Surface>
    );
  }

  const ready =
    status.nativeBundled ||
    status.packageReady === 'full' ||
    status.packageReady === 'essential';
  const size = status.storageBytes != null ? formatMegabytes(status.storageBytes) : null;
  const meta = status.nativeBundled
    ? t('offline.nativeBody')
    : size
      ? t('offline.gamesAndSize', {
          n: status.gamesReady.length,
          total: status.gamesTotal,
          size,
        })
      : t('offline.gamesReady', { n: status.gamesReady.length, total: status.gamesTotal });

  if (status.nativeBundled) {
    return (
      <Surface contentStyle={styles.card}>
        <Header
          title={t('offline.eyebrow')}
          subtitle={t('offline.title')}
          ready={t('offline.ready')}
          meta={meta}
          font={font}
        />
      </Surface>
    );
  }

  const percent =
    progress && progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <Surface contentStyle={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${t('offline.eyebrow')}. ${t('offline.title')}. ${meta}`}
        onPress={() => setOpen((value) => !value)}
        haptic="selection"
        scaleTo={0.99}
      >
        <Header
          title={t('offline.eyebrow')}
          subtitle={t('offline.title')}
          ready={ready ? t('offline.ready') : undefined}
          meta={meta}
          chevron={open ? 'chevronUp' : 'chevronRight'}
          font={font}
        />
      </PressableScale>

      {open || downloading || error ? (
        <View style={styles.details}>
          {downloading ? (
            <View style={styles.progressBlock}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${percent}%` }]} />
              </View>
              <Text style={[type.bodySm, styles.body, font]}>
                {t('offline.progress', {
                  percent,
                  done: formatMegabytes(progress?.bytes ?? 0),
                  total: formatMegabytes(progress?.totalBytes ?? 0),
                })}
              </Text>
              <SecondaryButton label={t('offline.cancel')} onPress={cancel} />
            </View>
          ) : (
            <>
              <View style={styles.option}>
                <Text style={[type.body, styles.title, font]}>
                  {t('offline.essential', {
                    size: formatMegabytes(
                      status.essentialRemainingBytes > 0
                        ? status.essentialRemainingBytes
                        : status.essentialBytes,
                    ),
                  })}
                </Text>
                <Text style={[type.bodySm, styles.body, font]}>{t('offline.essentialBody')}</Text>
                <PrimaryButton
                  label={
                    status.packageReady === 'essential' || status.packageReady === 'full'
                      ? t('offline.essentialReady')
                      : t('offline.downloadEssential')
                  }
                  disabled={
                    status.packageReady === 'essential' ||
                    status.packageReady === 'full' ||
                    !status.online
                  }
                  onPress={() => setConfirm('essential')}
                />
              </View>
              <View style={styles.option}>
                <Text style={[type.body, styles.title, font]}>
                  {t('offline.full', {
                    size: formatMegabytes(
                      status.fullRemainingBytes > 0 ? status.fullRemainingBytes : status.fullBytes,
                    ),
                  })}
                </Text>
                <Text style={[type.bodySm, styles.body, font]}>{t('offline.fullBody')}</Text>
                <PrimaryButton
                  label={status.packageReady === 'full' ? t('offline.fullReady') : t('offline.downloadFull')}
                  disabled={status.packageReady === 'full' || !status.online}
                  onPress={() => setConfirm('full')}
                />
              </View>
            </>
          )}

          {error && error !== 'cancelled' ? (
            <View style={styles.option}>
              <Text style={[type.bodySm, styles.error, font]}>
                {error === 'quota' ? t('offline.quota') : t('offline.failed')}
              </Text>
              <SecondaryButton
                label={t('offline.retry')}
                onPress={() => {
                  const pack = lastPack ?? (status.packageReady === 'essential' ? 'full' : 'essential');
                  void download(pack).catch(() => undefined);
                }}
              />
            </View>
          ) : null}

          {status.updateVersion ? (
            <View style={styles.option}>
              <Text style={[type.bodySm, styles.body, font]}>
                {t('offline.updateBody', { size: formatMegabytes(status.updateRemainingBytes) })}
              </Text>
              <SecondaryButton
                label={t('offline.update')}
                disabled={!status.online || !!downloading}
                onPress={() => {
                  void applyUpdate().catch(() => undefined);
                }}
              />
            </View>
          ) : (
            <SecondaryButton
              label={t('offline.checkUpdates')}
              onPress={() => {
                void refresh({ checkUpdate: true });
              }}
            />
          )}

          <SecondaryButton
            label={gamesOpen ? t('offline.hideGames') : t('offline.showGames')}
            quiet
            onPress={() => setGamesOpen((value) => !value)}
          />
          {gamesOpen
            ? GAMES.filter((game) => game.playable).map((game) => (
                <Text key={game.id} style={[type.bodySm, styles.body, font]}>
                  {localizedGame(game, t).name}
                  {' · '}
                  {status.gamesReady.includes(game.id) || status.packageReady !== 'none'
                    ? t('offline.gameReady')
                    : t('offline.gameMissing')}
                </Text>
              ))
            : null}

          <SecondaryButton
            label={t('offline.remove')}
            quiet
            onPress={() => setConfirm('remove')}
          />

          <Dialog
            visible={confirm === 'essential' || confirm === 'full'}
            accent={color.brandPrimary}
            title={confirm === 'full' ? t('offline.confirmFullTitle') : t('offline.confirmEssentialTitle')}
            message={t('offline.confirmBody', {
              size: formatMegabytes(
                confirm === 'full' ? status.fullRemainingBytes : status.essentialRemainingBytes,
              ),
            })}
            confirmLabel={t('offline.confirmDownload')}
            confirmTone="honey"
            cancelLabel={t('common.back')}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              const pack = confirm === 'full' ? 'full' : 'essential';
              setConfirm(null);
              void download(pack).catch(() => undefined);
            }}
          />
          <Dialog
            visible={confirm === 'remove'}
            accent={color.brandPrimary}
            title={t('offline.removeTitle')}
            message={t('offline.removeBody')}
            confirmLabel={t('offline.removeConfirm')}
            confirmTone="honey"
            cancelLabel={t('common.back')}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              setConfirm(null);
              void removeOptional();
            }}
          />
        </View>
      ) : null}
    </Surface>
  );
}

function Header({
  title,
  subtitle,
  ready,
  meta,
  chevron,
  font,
}: {
  title: string;
  subtitle: string;
  ready?: string;
  meta?: string;
  chevron?: 'chevronRight' | 'chevronUp';
  font: { fontFamily: string } | null;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.iconWrap}>
        <Icon name="download" size={18} color={color.brandPrimary} />
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Text style={[type.bodyStrong, styles.title, font]}>{title}</Text>
          {ready ? (
            <View style={styles.badge}>
              <Icon name="check" size={12} color={color.brandPrimary} strokeWidth={2.6} />
              <Text style={[type.label, styles.badgeText, font]}>{ready}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[type.bodySm, styles.body, font]}>{subtitle}</Text>
        {meta ? (
          <View style={styles.metaRow}>
            <Text style={[type.bodySm, styles.body, font]}>{meta}</Text>
            {chevron ? <Icon name={chevron} size={16} color={color.textMuted} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space[4],
    gap: space[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[3],
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.small,
    backgroundColor: overlay.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
  },
  title: {
    color: color.textPrimary,
    flex: 1,
  },
  body: {
    color: color.textSecondary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,182,70,0.45)',
  },
  badgeText: {
    color: color.brandPrimary,
  },
  metaRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
  },
  details: {
    gap: space[3],
  },
  error: {
    color: color.dangerUrgency,
  },
  option: {
    gap: space[2],
  },
  progressBlock: {
    gap: space[3],
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(246,239,226,0.10)',
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    backgroundColor: color.brandPrimary,
  },
});
