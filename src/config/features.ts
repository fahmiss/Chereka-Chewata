/**
 * Product switches for features that are implemented but not currently exposed.
 * Keep paused language and content work intact for later releases.
 */
export const featureFlags = {
  /** Settings + first-launch gate for EN/AM interface and content. Off until Amharic is ready. */
  languageSelection: false,
  /** Persist and apply Amharic interface chrome. Off until native review is signed off. */
  amharicInterface: false,
  /** Allow content-language preference; decks still fall back when AM missing. */
  amharicContent: false,
  spicyContent: false,
} as const;

export function isContentLevelAvailable(level: string): boolean {
  return level !== 'spicy' || featureFlags.spicyContent;
}
