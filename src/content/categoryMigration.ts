export type EntertainmentGameId =
  | 'impostor'
  | 'insider'
  | 'taboo'
  | 'quiz'
  | 'bomb'
  | 'man_negn';

const SPLIT_IDS: Record<EntertainmentGameId, string[]> = {
  impostor: [
    'ethiopian_celebrities',
    'ethiopian_music',
    'ethiopian_movies_tv',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
  insider: [
    'ethiopian_celebrities',
    'ethiopian_music',
    'ethiopian_movies_tv',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
  taboo: [
    'ethiopian_celebrities',
    'ethiopian_music',
    'ethiopian_movies_tv',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
  quiz: [
    'ethiopian_music',
    'ethiopian_movies_tv',
    'ethiopian_celebrities',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
  bomb: [
    'ethiopian_music',
    'ethiopian_movies_tv',
    'ethiopian_celebrities',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
  man_negn: [
    'ethiopian_music',
    'ethiopian_movies_tv',
    'ethiopian_celebrities',
    'global_music',
    'global_movies_tv',
    'global_celebrities',
  ],
};

const OLD_DEFAULTS: Record<EntertainmentGameId, string[]> = {
  impostor: [
    'everyday_life',
    'food_and_drink',
    'places_and_travel',
    'entertainment_pop_culture',
    'school_and_work',
    'people_and_relationships',
    'football',
    'sports',
    'ethiopia_and_culture',
  ],
  insider: [
    'everyday_life',
    'food_and_drink',
    'places_and_travel',
    'entertainment_pop_culture',
    'school_and_work',
    'people_and_relationships',
    'football',
    'sports',
    'ethiopia_and_culture',
  ],
  taboo: [
    'everyday_life',
    'food_and_drink',
    'places_and_travel',
    'entertainment_pop_culture',
    'school_and_work',
    'football',
    'sports',
    'animals_and_nature',
    'ethiopia_and_culture',
    'random',
  ],
  quiz: [
    'general_knowledge',
    'ethiopia_and_culture',
    'music',
    'movies_entertainment',
    'football',
    'sports',
    'geography_places',
    'food_and_drink',
    'history',
    'animals_and_nature',
    'science_technology',
  ],
  bomb: [
    'ethiopia_and_culture',
    'food_and_drink',
    'places_and_travel',
    'entertainment_pop_culture',
    'football',
    'sports',
    'everyday_life',
    'animals_and_nature',
    'school_and_work',
  ],
  man_negn: [
    'ethiopian_icons',
    'world_famous',
    'characters',
    'animals',
    'things',
    'places',
  ],
};

const RETIRED_IDS: Partial<Record<EntertainmentGameId, Record<string, string[]>>> = {
  quiz: {
    music: ['ethiopian_music', 'global_music'],
  },
};

const LEGACY_EXPANSIONS: Partial<Record<EntertainmentGameId, Record<string, string[]>>> = {
  quiz: {
    movies_entertainment: ['movies_entertainment', 'ethiopian_movies_tv', 'global_movies_tv'],
  },
  impostor: {
    entertainment_pop_culture: [
      'entertainment_pop_culture',
      'ethiopian_celebrities',
      'ethiopian_music',
    ],
  },
  insider: {
    entertainment_pop_culture: [
      'entertainment_pop_culture',
      'ethiopian_celebrities',
      'ethiopian_music',
    ],
  },
  taboo: {
    entertainment_pop_culture: [
      'entertainment_pop_culture',
      'ethiopian_celebrities',
      'ethiopian_music',
    ],
  },
  bomb: {
    entertainment_pop_culture: ['ethiopian_music', 'global_music', 'global_movies_tv'],
    ethiopia_and_culture: ['ethiopia_and_culture', 'ethiopian_music'],
  },
  man_negn: {
    ethiopian_icons: ['ethiopian_icons', 'ethiopian_music', 'ethiopian_movies_tv'],
    world_famous: ['world_famous', 'global_music', 'global_movies_tv'],
  },
};

function uniqueVisible(ids: string[], visibleIds: readonly string[]): string[] {
  const visible = new Set(visibleIds);
  return [...new Set(ids.filter((id) => visible.has(id)))];
}

/**
 * Keep in-memory setup and rematch selections playable after the entertainment
 * category split. Retired ids such as Quiz `music` expand to the new visible
 * decks. A leftover-only selection made after the split is left unchanged.
 */
export function migrateCategoryIds(
  game: EntertainmentGameId,
  selectedIds: string[],
  visibleIds: readonly string[],
): string[] {
  if (!selectedIds.length) return [];

  const selected = new Set(selectedIds);
  const hasNewSplit = SPLIT_IDS[game].some((id) => selected.has(id));
  const retired = RETIRED_IDS[game] ?? {};
  const hasRetired = selectedIds.some((id) => id in retired);
  const legacySelectAll =
    !hasNewSplit && OLD_DEFAULTS[game].every((id) => selected.has(id));
  const stale = hasRetired || legacySelectAll;

  if (legacySelectAll) return [...visibleIds];

  const next: string[] = [];
  for (const id of selectedIds) {
    const replacement = retired[id];
    if (replacement) {
      next.push(...replacement);
      continue;
    }
    if (stale) {
      const expanded = LEGACY_EXPANSIONS[game]?.[id];
      if (expanded) {
        next.push(...expanded);
        continue;
      }
    }
    next.push(id);
  }

  const resolved = uniqueVisible(next, visibleIds);
  return resolved.length ? resolved : [...visibleIds];
}
