import type { ImageSourcePropType } from 'react-native';
import type { GameId } from '../../domain/games';

export type GameArt = {
  source: ImageSourcePropType;
  /** width / height of the bitmap, so cards can size it without measuring. */
  aspect: number;
};

/**
 * One scene per game, cut two ways: `wide` for full-row cards (action in the
 * right two-thirds, title on the dark left) and `half` for the two-up grid
 * (square window under the title). Either cut stands in for the other; games
 * with neither fall back to their icon on a GlyphDisk.
 */
export type GameArtSet = {
  wide?: GameArt;
  half?: GameArt;
};

const WIDE = 1200 / 675;

export const GAME_ART: Partial<Record<GameId, GameArtSet>> = {
  impostor: {
    wide: { source: require('../../../assets/illustrations/impostor.webp'), aspect: WIDE },
  },
  mizan: {
    wide: { source: require('../../../assets/illustrations/mizan.webp'), aspect: 1104 / 883 },
  },
  taboo: {
    wide: { source: require('../../../assets/illustrations/taboo.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/taboo-half.webp'), aspect: 1 },
  },
  most_likely: {
    wide: { source: require('../../../assets/illustrations/most_likely.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/most_likely-half.webp'), aspect: 1 },
  },
  bomb: {
    wide: { source: require('../../../assets/illustrations/bomb.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/bomb-half.webp'), aspect: 1 },
  },
  gimbar: {
    wide: { source: require('../../../assets/illustrations/gimbar.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/gimbar-half.webp'), aspect: 1 },
  },
  would_you_rather: {
    wide: {
      source: require('../../../assets/illustrations/would_you_rather.webp'),
      aspect: 1050 / 591,
    },
    half: {
      source: require('../../../assets/illustrations/would_you_rather-half.webp'),
      aspect: 1,
    },
  },
  whos_the_liar: {
    wide: { source: require('../../../assets/illustrations/whos_the_liar.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/whos_the_liar-half.webp'), aspect: 1 },
  },
  quiz: {
    wide: { source: require('../../../assets/illustrations/quiz.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/quiz-half.webp'), aspect: 1 },
  },
  mesob: {
    wide: { source: require('../../../assets/illustrations/mesob.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/mesob-half.webp'), aspect: 1 },
  },
  wink_killer: {
    wide: { source: require('../../../assets/illustrations/wink_killer.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/wink_killer-half.webp'), aspect: 1 },
  },
  insider: {
    wide: { source: require('../../../assets/illustrations/insider.webp'), aspect: WIDE },
    half: { source: require('../../../assets/illustrations/insider-half.webp'), aspect: 1 },
  },
  ewnet_weys_saks: {
    wide: { source: require('../../../assets/illustrations/ewnet_weys_saks.webp'), aspect: 1536 / 1024 },
    half: { source: require('../../../assets/illustrations/ewnet_weys_saks-half.webp'), aspect: 1 },
  },
  man_negn: {
    wide: { source: require('../../../assets/illustrations/man_negn.webp'), aspect: 1672 / 941 },
    half: { source: require('../../../assets/illustrations/man_negn-half.webp'), aspect: 1 },
  },
};

/** Home hero: the living room with the cast on the couch, room above for the logo. */
export const HERO_HOME: GameArt = {
  source: require('../../../assets/illustrations/hero-home.webp'),
  aspect: 1170 / 1341,
};

/** Primary logo (2026-10-30 final art), transparent WebP. */
export const WORDMARK: GameArt = {
  source: require('../../../assets/illustrations/wordmark.webp'),
  aspect: 1154 / 609,
};

/** Crescent + sparks brand mark on transparent — the app icon's symbol. */
export const BRAND_MARK: GameArt = {
  source: require('../../../assets/splash-logo.png'),
  aspect: 1,
};
