import categoriesImpostor from '../../content/categories/impostor.json';
import categoriesLiar from '../../content/categories/whos_the_liar.json';
import categoriesTaboo from '../../content/categories/taboo.json';
import categoriesMostLikely from '../../content/categories/most_likely.json';
import categoriesWouldRather from '../../content/categories/would_you_rather.json';
import categoriesBomb from '../../content/categories/bomb.json';
import categoriesQuiz from '../../content/categories/quiz.json';
import categoriesManNegn from '../../content/categories/man_negn.json';
import categoriesGimbar from '../../content/categories/gimbar.json';
import { localizeText } from './localize';
import type { ContentLanguage } from '../domain/settings/types';

type NamedCategory = { id: string; name_en: string; name_am?: string };

const ALL_CATEGORIES: NamedCategory[] = [
  ...(categoriesImpostor as NamedCategory[]),
  ...(categoriesLiar as NamedCategory[]),
  ...(categoriesTaboo as NamedCategory[]),
  ...(categoriesMostLikely as NamedCategory[]),
  ...(categoriesWouldRather as NamedCategory[]),
  ...(categoriesBomb as NamedCategory[]),
  ...(categoriesQuiz as NamedCategory[]),
  ...(categoriesManNegn as NamedCategory[]),
  ...(categoriesGimbar as NamedCategory[]),
];

export function getCategoryName(
  categoryId: string,
  language: ContentLanguage = 'en',
): string {
  const category = ALL_CATEGORIES.find((item) => item.id === categoryId);
  if (!category) return 'Category';
  return localizeText(language, {
    en: category.name_en,
    am: category.name_am,
  });
}
