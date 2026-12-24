import { StyleSheet, Text, View } from 'react-native';
import type { LegalBlock } from '../../legal/documents';
import { color, space } from '../../theme/tokens';
import { type } from '../../theme/typography';

export function LegalDocument({
  blocks,
  font,
}: {
  blocks: LegalBlock[];
  font: { fontFamily: string } | null;
}) {
  return (
    <View style={styles.root}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <Text key={`${block.text}-${index}`} style={[type.titleMd, styles.heading, font]}>
              {block.text}
            </Text>
          );
        }
        if (block.type === 'bullets') {
          return (
            <View key={`bullets-${index}`} style={styles.bullets}>
              {block.items.map((item) => (
                <Text key={item} style={[type.body, styles.body, font]}>
                  {`• ${item}`}
                </Text>
              ))}
            </View>
          );
        }
        return (
          <Text key={`${block.text}-${index}`} style={[type.body, styles.body, font]}>
            {block.text}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space[3],
  },
  heading: {
    color: color.textPrimary,
    marginTop: space[2],
  },
  body: {
    color: color.textSecondary,
    lineHeight: 24,
  },
  bullets: {
    gap: space[2],
  },
});
