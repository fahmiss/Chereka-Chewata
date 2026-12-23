import { Animated, StyleSheet, Text, View } from 'react-native';
import { FallbackImage } from '../ui/FallbackImage';
import { useResultReveal } from '../../theme/motion';
import { alpha, color, overlay, radius, space } from '../../theme/tokens';
import { family, type } from '../../theme/typography';

export type ResultScene = 'caught' | 'celebrate';

const SCENES: Record<ResultScene, number> = {
  caught: require('../../../assets/illustrations/result-caught.webp'),
  celebrate: require('../../../assets/illustrations/result-celebrate.webp'),
};

type Props = {
  /** `caught` when the group exposes someone, `celebrate` for any win. */
  scene: ResultScene;
  accent: string;
  title: string;
  detail?: string;
  /** Ethiopic UI font when the supplied title/detail are localized. */
  uiFont?: string;
};

/**
 * Outcome and explanation are immediately readable, followed by the existing
 * cast artwork with a brief reveal. No score/count-up animation lives here.
 */
export function ResultHero({ scene, accent, title, detail, uiFont }: Props) {
  const reveal = useResultReveal();
  return (
    <View style={styles.root}>
      <Text style={[styles.title, uiFont ? { fontFamily: uiFont } : null]} accessibilityRole="header">{title}</Text>
      {detail ? <Text style={[type.body, styles.detail, uiFont ? { fontFamily: uiFont } : null]}>{detail}</Text> : null}
      <Animated.View
        style={[styles.bandShell, reveal]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[styles.band, { borderColor: alpha(accent, 0.3) }]}>
          <FallbackImage source={SCENES[scene]} style={styles.image} resizeMode="cover" />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    // Stretch even inside the centred column each results screen uses.
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: space[3],
  },
  bandShell: {
    width: '100%',
    borderRadius: radius.large,
  },
  detail: { color: color.textSecondary, textAlign: 'center' },
  band: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.large,
    borderWidth: 1,
    borderTopColor: overlay.hairlineTop,
    overflow: 'hidden',
    backgroundColor: color.surface,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: color.textPrimary,
    fontFamily: family.brush.regular,
    fontSize: 38,
    lineHeight: 44,
    textAlign: 'center',
    textTransform: 'uppercase',
    // Knewave leans right; the slack keeps the last glyph from clipping.
    paddingHorizontal: 6,
    paddingVertical: space[1],
  },
});
