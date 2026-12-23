import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dialog } from '../components/ui/Dialog';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { Surface } from '../components/ui/Surface';
import { GAMES } from '../domain/games';
import { useT } from '../i18n';
import { localizedGame } from '../i18n/gameCatalog';
import { color, radius, space } from '../theme/tokens';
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

  if (!status) {
    return (
      <Surface contentStyle={styles.card}>
        <Text style={[type.eyebrow, styles.label, font]}>{t('offline.eyebrow')}</Text>
        <Text style={[type.bodySm, styles.body, font]}>{t('offline.checking')}</Text>
      </Surface>
    );
  }

  if (status.nativeBundled) {
    return (
      <Surface contentStyle={styles.card}>
        <Text style={[type.eyebrow, styles.label, font]}>{t('offline.eyebrow')}</Text>
        <Text style={[type.titleMd, styles.title, font]}>{t('offline.nativeTitle')}</Text>
        <Text style={[type.bodySm, styles.body, font]}>{t('offline.nativeBody')}</Text>
      </Surface>
    );
  }

  const availability = status.updateVersion
    ? t('offline.statusUpdate')
    : status.incomplete
      ? t('offline.statusIncomplete')
      : status.packageReady === 'full'
        ? t('offline.statusFull')
        : status.packageReady === 'essential'
          ? t('offline.statusEssential')
          : status.gamesReady.length > 0
            ? t('offline.statusPartial', { n: status.gamesReady.length })
            : t('offline.statusOnline');

  const percent =
    progress && progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <Surface contentStyle={styles.card}>
      <Text style={[type.eyebrow, styles.label, font]}>{t('offline.eyebrow')}</Text>
      <Text style={[type.titleMd, styles.title, font]}>{t('offline.title')}</Text>
      <Text style={[type.bodySm, styles.body, font]}>{t('offline.intro')}</Text>
      <Text style={[type.body, styles.status, font]}>{availability}</Text>
      <Text style={[type.bodySm, styles.body, font]}>
        {t('offline.gamesReady', { n: status.gamesReady.length, total: status.gamesTotal })}
      </Text>
      {status.storageBytes != null ? (
        <Text style={[type.bodySm, styles.body, font]}>
          {t('offline.storage', { size: formatMegabytes(status.storageBytes) })}
        </Text>
      ) : null}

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
                  status.essentialRemainingBytes > 0 ? status.essentialRemainingBytes : status.essentialBytes,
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
              disabled={status.packageReady === 'essential' || status.packageReady === 'full' || !status.online}
              onPress={() => setConfirm('essential')}
            />
          </View>
          <View style={styles.option}>
            <Text style={[type.body, styles.title, font]}>
              {t('offline.full', {
                size: formatMegabytes(status.fullRemainingBytes > 0 ? status.fullRemainingBytes : status.fullBytes),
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
            void refresh();
          }}
        />
      )}

      <SecondaryButton
        label={gamesOpen ? t('offline.hideGames') : t('offline.showGames')}
        quiet
        onPress={() => setGamesOpen((open) => !open)}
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
      <Text style={[type.bodySm, styles.body, font]}>{t('offline.optional')}</Text>
      <Text style={[type.bodySm, styles.body, font]}>{t('offline.limits')}</Text>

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
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space[5],
    gap: space[4],
  },
  label: {
    color: color.textMuted,
  },
  title: {
    color: color.textPrimary,
  },
  body: {
    color: color.textSecondary,
  },
  status: {
    color: color.brandPrimary,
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
