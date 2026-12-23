import { useEffect, useRef } from 'react';
import { recordGameplay, takeSetupSeconds, track } from './client';
import { isOnline } from './device';
import { playSeconds, setHeartbeatHandler, startPlayClock, stopPlayClock, updatePlayClock } from './playtime';
import type { GameplaySnapshot } from './types';

let pendingRematch = false;
let pendingRestart = false;

export function markRematch() {
  pendingRematch = true;
}

export function markRestart() {
  pendingRestart = true;
}

function consumeStartKind() {
  const rematch = pendingRematch;
  const restart = pendingRestart;
  pendingRematch = false;
  pendingRestart = false;
  return { rematch, restart };
}

export function GameplayTracker({ snapshot }: { snapshot: GameplaySnapshot | null }) {
  const started = useRef<string | null>(null);
  const completed = useRef<string | null>(null);
  const latest = useRef(snapshot);
  latest.current = snapshot;

  useEffect(() => {
    setHeartbeatHandler((seconds) => {
      const current = latest.current;
      if (!current) return;
      void recordGameplay({
        session_id: current.sessionId,
        game_id: current.gameId,
        active_play_seconds: seconds,
        online: isOnline(),
        group_size: current.groupSize,
        category_ids: current.categoryIds,
        content_levels: current.contentLevels,
        quiz_mode: current.quizMode,
        quiz_difficulty: current.quizDifficulty,
      });
    });
    return () => setHeartbeatHandler(null);
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    const bombLive = snapshot.gameId === 'bomb' && snapshot.phase === 'playing';

    if (started.current !== snapshot.sessionId) {
      if (started.current && completed.current !== started.current) {
        const previous = started.current;
        const seconds = stopPlayClock();
        void track('game_abandon', { reason: 'replaced' }, { sessionId: previous, gameId: snapshot.gameId });
        void recordGameplay({
          session_id: previous,
          game_id: snapshot.gameId,
          outcome: 'abandoned',
          end_reason: 'replaced',
          ended_at: new Date().toISOString(),
          active_play_seconds: seconds,
        });
      }
      started.current = snapshot.sessionId;
      completed.current = null;
      const startKind = consumeStartKind();
      const setupSeconds = takeSetupSeconds(snapshot.gameId);
      startPlayClock(snapshot.sessionId, snapshot.gameId, bombLive);
      void track(
        startKind.rematch ? 'rematch' : startKind.restart ? 'game_restart' : 'game_start',
        { group_size: snapshot.groupSize, setup_seconds: setupSeconds },
        { gameId: snapshot.gameId, sessionId: snapshot.sessionId },
      );
      void recordGameplay({
        session_id: snapshot.sessionId,
        game_id: snapshot.gameId,
        started_at: new Date().toISOString(),
        rematch_of: startKind.rematch ? 'previous' : null,
        group_size: snapshot.groupSize,
        category_ids: snapshot.categoryIds,
        content_levels: snapshot.contentLevels,
        quiz_mode: snapshot.quizMode,
        quiz_difficulty: snapshot.quizDifficulty,
        setup_seconds: setupSeconds,
        online: isOnline(),
        active_play_seconds: 0,
      });
    } else {
      updatePlayClock(snapshot.paused || snapshot.completed, bombLive);
    }

    if (snapshot.completed && completed.current !== snapshot.sessionId) {
      completed.current = snapshot.sessionId;
      const seconds = playSeconds();
      updatePlayClock(true, false);
      void track('game_complete', { play_seconds: seconds }, { gameId: snapshot.gameId, sessionId: snapshot.sessionId });
      void recordGameplay({
        session_id: snapshot.sessionId,
        game_id: snapshot.gameId,
        outcome: 'completed',
        end_reason: 'result',
        ended_at: new Date().toISOString(),
        active_play_seconds: seconds,
        group_size: snapshot.groupSize,
        online: isOnline(),
      });
    }
  }, [snapshot?.sessionId, snapshot?.phase, snapshot?.paused, snapshot?.completed, snapshot?.gameId]);

  useEffect(() => {
    return () => {
      const current = latest.current;
      const sessionId = started.current;
      if (!sessionId || !current) return;
      const seconds = stopPlayClock();
      if (completed.current === sessionId) return;
      void track('game_abandon', { reason: 'leave' }, { sessionId, gameId: current.gameId });
      void recordGameplay({
        session_id: sessionId,
        game_id: current.gameId,
        outcome: 'abandoned',
        end_reason: 'leave',
        ended_at: new Date().toISOString(),
        active_play_seconds: seconds,
      });
    };
  }, []);

  return null;
}
