import type { ContentLevel, GimbarCard, GimbarCategory } from '../domain/gimbar/types';
import type { ContentLanguage } from '../domain/settings/types';
import { isContentLevelAvailable } from '../config/features';
import categoriesJson from '../../content/categories/gimbar.json';
import cardsJson from '../../content/gimbar/cards.en.json';
import impostorJson from '../../content/impostor/words.en.json';
import tabooJson from '../../content/taboo/cards.en.json';
import type { ImpostorWord } from '../domain/impostor/types';
import type { TabooCard } from '../domain/taboo/types';
import { prioritizeFresh, reportedIds } from '../storage/contentHistory';
import { matchesContentLanguage } from './localize';

const categories = categoriesJson as GimbarCategory[];

/**
 * Names that stay in Impostor/Taboo but are poor Gimbar guesses: hard to mime,
 * or too niche for many groups. Inherited copies are skipped by lowercase text.
 */
export const GIMBAR_EXCLUDED_TEXTS = new Set([
  'liya kebede',
  'ruth negga',
  'haile selassie',
  'kalu putic',
  'anna bella',
  'nahom fonti',
  'teddy afro',
  // Football names inherited from Impostor/Taboo. Gimbar keeps only mimeable
  // mannerism cards such as "Siuuu celebration" in its own deck.
  'abubeker nassir',
  'adel taarabt',
  'alexis sánchez',
  'andrea pirlo',
  'aschalew tamene',
  'bellingham',
  'benzema',
  'bruno fernandes',
  'cole palmer',
  'courtois',
  'cristiano ronaldo',
  'david beckham',
  'david silva',
  'de bruyne',
  'declan rice',
  'didier drogba',
  'diego maradona',
  'dimitri payet',
  'eden hazard',
  'florian wirtz',
  'frank lampard',
  'gareth bale',
  'getaneh kebede',
  'gianluigi buffon',
  'griezmann',
  'haaland',
  'iniesta',
  'jamal musiala',
  'jamie vardy',
  'john obi mikel',
  'kaká',
  'kane',
  'kroos',
  'lewandowski',
  'lionel messi',
  'luis suárez',
  'marcelo',
  'mario balotelli',
  'martin ødegaard',
  'mbappé',
  'messi',
  'mesut özil',
  'michael essien',
  'modrić',
  "n'golo kanté",
  'neymar',
  'olivier giroud',
  'oumed oukri',
  'paolo maldini',
  'paul scholes',
  'pedri',
  'pelé',
  'pepe',
  'peter crouch',
  'phil foden',
  'piqué',
  'ramos',
  'raphinha',
  'rashford',
  'ricardo quaresma',
  'riyad mahrez',
  'roberto carlos',
  'roberto firmino',
  'rodri',
  'ronaldinho',
  'ronaldo nazário',
  'sadio mané',
  'saka',
  'saladin said',
  'salah',
  "samuel eto'o",
  'sergio agüero',
  'shimelis bekele',
  'steven gerrard',
  'thierry henry',
  'van dijk',
  'victor osimhen',
  'vinícius',
  'wayne rooney',
  'xavi',
  'yamal',
  'yaya touré',
  'zidane',
  'ødegaard',
  'kylian mbappé',
  'erling haaland',
  'mohamed salah',
  'karim benzema',
  'luka modrić',
  'kevin de bruyne',
  'harry kane',
  'jude bellingham',
  'vinícius júnior',
  'robert lewandowski',
  'bukayo saka',
  'lamine yamal',
  'virgil van dijk',
  'thibaut courtois',
  'marcus rashford',
  'antoine griezmann',
  'toni kroos',
  'andrés iniesta',
  'zinedine zidane',
  'gerard piqué',
  'sergio ramos',
]);

/**
 * Gimbar's own act-it-out cards first, then every Taboo target and Impostor
 * word. Same text appears once; ids keep their source so reports stay exact.
 */
const cards: GimbarCard[] = (() => {
  const merged: GimbarCard[] = [];
  const seen = new Set<string>();
  const add = (card: GimbarCard) => {
    const key = card.text_en.trim().toLowerCase();
    if (!key || seen.has(key) || GIMBAR_EXCLUDED_TEXTS.has(key)) return;
    seen.add(key);
    merged.push(card);
  };

  (cardsJson as GimbarCard[]).forEach(add);
  (tabooJson as TabooCard[]).forEach((card) =>
    add({
      id: `taboo:${card.id}`,
      text_en: card.target_en,
      text_am: card.target_am,
      category_id: card.category_id,
      tags: card.tags,
      content_level: card.content_level,
      active: card.active,
    }),
  );
  (impostorJson as ImpostorWord[]).forEach((word) =>
    add({
      id: `impostor:${word.id}`,
      text_en: word.word_en,
      text_am: word.word_am,
      category_id: word.category_id,
      tags: word.tags,
      content_level: word.content_level,
      active: word.active,
    }),
  );
  return merged;
})();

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
