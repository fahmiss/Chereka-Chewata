import type { GameId } from '../domain/games';

export type AnalyticsEnv = 'development' | 'preview' | 'production';

export type ConsentState = 'unknown' | 'accepted' | 'declined';

export type QueueItem = {
  id: string;
  createdAt: string;
  payload: Record<string, unknown>;
};

export type GameplaySnapshot = {
  sessionId: string;
  gameId: GameId;
  phase: string;
  paused: boolean;
  completed: boolean;
  groupSize: number | null;
  categoryIds: string[];
  contentLevels: string[];
  quizMode: string | null;
  quizDifficulty: string | null;
  contentLanguage: string;
};
