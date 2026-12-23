import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { submitItem } from '../../analytics/client';
import type { GameId } from '../../domain/games';
import { useT } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { reportCard } from '../../storage/contentHistory';
import { color, radius, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { Dialog } from '../ui/Dialog';
import { SecondaryButton } from '../ui/SecondaryButton';

const REASONS: { id: string; label: MessageKey }[] = [
  { id: 'offensive', label: 'report.reasonOffensive' },
  { id: 'incorrect', label: 'report.reasonIncorrect' },
  { id: 'unclear', label: 'report.reasonUnclear' },
  { id: 'duplicate', label: 'report.reasonDuplicate' },
  { id: 'other', label: 'report.reasonOther' },
];

export function ReportCardButton({
  game,
  cardId,
  onReported,
}: {
  game: GameId;
  cardId: string;
  onReported?: () => void;
}) {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('unclear');
  const [comment, setComment] = useState('');

  return (
    <>
      <SecondaryButton quiet label={t('session.reportCard')} icon="alert" onPress={() => setOpen(true)} />
      <Dialog
        visible={open}
        icon="alert"
        accent={color.dangerUrgency}
        title={t('report.title')}
        message={t('report.body')}
        confirmLabel={t('session.reportHide')}
        confirmTone="danger"
        onConfirm={() => {
          reportCard(game, cardId);
          void submitItem({
            kind: 'report',
            game_id: game,
            card_id: cardId,
            reason,
            comment: comment.trim() || null,
          });
          setOpen(false);
          setComment('');
          onReported?.();
        }}
        cancelLabel={t('common.cancel')}
        onCancel={() => setOpen(false)}
      >
        <View style={styles.form}>
          <View style={styles.reasons}>
            {REASONS.map((item) => (
              <SecondaryButton
                key={item.id}
                quiet={reason !== item.id}
                label={t(item.label)}
                onPress={() => setReason(item.id)}
              />
            ))}
          </View>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder={t('report.commentPlaceholder')}
            placeholderTextColor={color.textMuted}
            style={[styles.input, font]}
            maxLength={280}
          />
          <Text style={[type.bodySm, styles.note, font]}>{t('report.privacy')}</Text>
        </View>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  form: { gap: space[2], width: '100%' },
  reasons: { gap: space[2] },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: color.borderSubtle,
    borderRadius: radius.medium,
    paddingHorizontal: space[3],
    color: color.textPrimary,
  },
  note: { color: color.textMuted },
});
