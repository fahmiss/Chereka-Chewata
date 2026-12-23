import type { GameCatalogEntry, GameId } from '../domain/games';
import type { MessageKey } from './en';

type T = (key: MessageKey, values?: Record<string, string | number>) => string;

const prefixes: Record<GameId, string> = {
  impostor: 'impostor',
  whos_the_liar: 'liar',
  taboo: 'taboo',
  most_likely: 'mostLikely',
  bomb: 'bomb',
  would_you_rather: 'wouldRather',
  quiz: 'quiz',
  gimbar: 'gimbar',
  mesob: 'mesob',
  mizan: 'mizan',
  wink_killer: 'wink',
  insider: 'insider',
  ewnet_weys_saks: 'ewnet',
  man_negn: 'manNegn',
};

function key(gameId: GameId, suffix: 'name' | 'tagline' | 'hook' | 'players' | 'duration') {
  return `${prefixes[gameId]}.${suffix}` as MessageKey;
}

export function localizedGame(game: GameCatalogEntry, t: T) {
  return {
    name: t(key(game.id, 'name')),
    tagline: t(key(game.id, 'tagline')),
    hook: t(key(game.id, 'hook')),
    playerCountLabel: t(key(game.id, 'players')),
    sessionLengthLabel: t(key(game.id, 'duration')),
  };
}
