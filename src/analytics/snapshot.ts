import type { GameId } from '../domain/games';
import type { GameplaySnapshot } from './types';

type LooseSession = {
  sessionId?: string;
  phase?: string;
  contentLanguage?: string;
  setup?: {
    players?: unknown[];
    categoryIds?: string[];
    contentLevels?: string[];
    playMode?: string;
    difficulty?: string;
  };
};

const COMPLETED = new Set(['result', 'ended', 'exploded', 'final']);
const PAUSED = new Set(['paused']);

function groupSize(gameId: GameId, players: unknown[] | undefined) {
  if (gameId === 'would_you_rather') return null;
  if (!players || players.length === 0) return null;
  return players.length;
}

export function snapshotSession(gameId: GameId, session: LooseSession | null | undefined): GameplaySnapshot | null {
  if (!session?.sessionId || !session.phase) return null;
  return {
    sessionId: session.sessionId,
    gameId,
    phase: session.phase,
    paused: PAUSED.has(session.phase),
    completed: COMPLETED.has(session.phase),
    groupSize: groupSize(gameId, session.setup?.players),
    categoryIds: session.setup?.categoryIds ?? [],
    contentLevels: session.setup?.contentLevels ?? [],
    quizMode: session.setup?.playMode ?? null,
    quizDifficulty: session.setup?.difficulty ?? null,
    contentLanguage: session.contentLanguage ?? 'en',
  };
}
