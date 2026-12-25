import type { ContentLevel, GimbarCard, GimbarCategory } from '../domain/gimbar/types';
import type { ContentLanguage } from '../domain/settings/types';
import { isContentLevelAvailable } from '../config/features';
import categoriesJson from '../../content/categories/gimbar.json';
import cardsJson from '../../content/gimbar/cards.en.json';
import { prioritizeFresh, reportedIds } from '../storage/contentHistory';
import { matchesContentLanguage } from './localize';

const categories = categoriesJson as GimbarCategory[];
const cards = cardsJson as GimbarCard[];

export function getGimbarCategories(): GimbarCategory[] {
  return categories
    .filter((category) => category.active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function getGimbarCards(options: {
  categoryIds: string[];
  contentLevels: ContentLevel[];
  contentLanguage?: ContentLanguage;
}): GimbarCard[] {
  const levels = new Set(options.contentLevels.filter(isContentLevelAvailable));
  const cats = new Set(options.categoryIds);
  const language = options.contentLanguage ?? 'en';
  const hidden = reportedIds('gimbar');

  return cards.filter(
    (card) =>
      card.active &&
      cats.has(card.category_id) &&
      levels.has(card.content_level) &&
      matchesContentLanguage(language, { en: card.text_en, am: card.text_am }) &&
      !hidden.has(card.id),
  );
}

/** Shuffled deck with recently played cards at the back. */
export function pickGimbarDeck(options: {
  categoryIds: string[];
  contentLevels: ContentLevel[];
  contentLanguage?: ContentLanguage;
}): GimbarCard[] {
  return prioritizeFresh(getGimbarCards(options), 'gimbar');
}

export function countGimbarCards(options: {
  categoryIds: string[];
  contentLevels: ContentLevel[];
  contentLanguage?: ContentLanguage;
}): number {
  return getGimbarCards(options).length;
}
