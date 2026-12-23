import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '../storage/keys';
import { RATING_COOLDOWN_GAMES, RATING_SAMPLE_RATE } from './config';

type RatingState = {
  gamesSincePrompt: number;
  lastPromptAt: string | null;
};

async function read(): Promise<RatingState> {
  try {
    const raw = await AsyncStorage.getItem(storageKeys.ratingPrompt);
    if (!raw) return { gamesSincePrompt: RATING_COOLDOWN_GAMES, lastPromptAt: null };
    return JSON.parse(raw) as RatingState;
  } catch {
    return { gamesSincePrompt: RATING_COOLDOWN_GAMES, lastPromptAt: null };
  }
}

async function write(state: RatingState) {
  await AsyncStorage.setItem(storageKeys.ratingPrompt, JSON.stringify(state));
}

export async function shouldShowRating() {
  const state = await read();
  const next = { ...state, gamesSincePrompt: state.gamesSincePrompt + 1 };
  const eligible = next.gamesSincePrompt >= RATING_COOLDOWN_GAMES && Math.random() < RATING_SAMPLE_RATE;
  if (eligible) {
    await write({ gamesSincePrompt: 0, lastPromptAt: new Date().toISOString() });
    return true;
  }
  await write(next);
  return false;
}
