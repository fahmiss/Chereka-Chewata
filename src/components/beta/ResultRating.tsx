import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { submitItem, track } from '../../analytics/client';
import { shouldShowRating } from '../../analytics/ratings';
import type { GameId } from '../../domain/games';
import { useT } from '../../i18n';
import { color, space } from '../../theme/tokens';
import { type } from '../../theme/typography';
import { SecondaryButton } from '../ui/SecondaryButton';

export function ResultRating({ gameId, sessionId }: { gameId: GameId; sessionId?: string }) {
  const { t, uiFont } = useT();
  const font = uiFont ? { fontFamily: uiFont } : null;
  const [visible, setVisible] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    void shouldShowRating().then((show) => {
      if (!alive || !show) return;
      setVisible(true);
      void track('rating_shown', {}, { gameId, sessionId });
    });
    return () => {
      alive = false;
    };
  }, [gameId, sessionId]);

  if (!visible) return null;

  if (sent) {
    return (
      <Text style={[type.bodySm, styles.thanks, font]}>{t('rating.thanks')}</Text>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={[type.bodySm, styles.prompt, font]}>{t('rating.prompt')}</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((score) => (
          <SecondaryButton
            key={score}
            label={String(score)}
            style={styles.score}
            onPress={() => {
              void submitItem({
                kind: 'rating',
                game_id: gameId,
                session_id: sessionId ?? null,
                score,
              });
              setSent(true);
            }}
          />
        ))}
      </View>
      <SecondaryButton
        quiet
        label={t('rating.dismiss')}
        onPress={() => {
          void track('rating_dismissed', {}, { gameId, sessionId });
          setVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  prompt: { color: color.textSecondary, textAlign: 'center' },
  thanks: { color: color.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', gap: space[2] },
  score: { flex: 1 },
});
