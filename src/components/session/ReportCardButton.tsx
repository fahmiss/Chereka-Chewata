import { useState } from 'react';
import type { GameId } from '../../domain/games';
import { reportCard } from '../../storage/contentHistory';
import { color } from '../../theme/tokens';
import { Dialog } from '../ui/Dialog';
import { SecondaryButton } from '../ui/SecondaryButton';
import { useT } from '../../i18n';

export function ReportCardButton({
  game,
  cardId,
  onReported,
}: {
  game: GameId;
  cardId: string;
  onReported?: () => void;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SecondaryButton quiet label={t('session.reportCard')} icon="alert" onPress={() => setOpen(true)} />
      <Dialog
        visible={open}
        icon="alert"
        accent={color.dangerUrgency}
        title={t('session.hideCardTitle')}
        message={t('session.hideCardMessage')}
        confirmLabel={t('session.reportHide')}
        confirmTone="danger"
        onConfirm={() => {
          reportCard(game, cardId);
          setOpen(false);
          onReported?.();
        }}
        cancelLabel={t('common.cancel')}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
