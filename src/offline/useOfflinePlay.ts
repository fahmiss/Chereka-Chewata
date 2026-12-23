import { useState } from 'react';
import { useOffline } from './OfflineContext';

export function useOfflinePlay(gameId: string) {
  const { canPlay } = useOffline();
  const [blocked, setBlocked] = useState(false);

  const guard = async (next: () => void) => {
    const allowed = await canPlay(gameId);
    if (!allowed) {
      setBlocked(true);
      return;
    }
    next();
  };

  return { blocked, setBlocked, guard };
}
