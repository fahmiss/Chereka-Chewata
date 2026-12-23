import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { CONTENT_MAX_WIDTH, useAppLayout } from '../../theme/layout';

/**
 * Phone widths stay full-bleed. Wider screens keep the same UI in a centered
 * column so buttons and heroes do not stretch across a tablet or laptop.
 */
export function ScreenFrame({ children }: { children: ReactNode }) {
  const { wide, contentWidth } = useAppLayout();
  return (
    <View style={[styles.frame, wide && styles.frameWide]}>
      <View
        style={[
          styles.column,
          wide && styles.columnWide,
          wide ? { width: contentWidth } : null,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
  },
  frameWide: {
    alignItems: 'center',
  },
  column: {
    flex: 1,
    width: '100%',
  },
  columnWide: {
    maxWidth: CONTENT_MAX_WIDTH,
  },
});
