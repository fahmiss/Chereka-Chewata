import { Linking } from 'react-native';

/** Public Telegram support bot. The bot token must never ship in the app. */
export const TELEGRAM_BOT_USERNAME = 'cherekachewatabot';
export const TELEGRAM_BOT_URL = `https://t.me/${TELEGRAM_BOT_USERNAME}`;

export async function openTelegramSupport() {
  await Linking.openURL(TELEGRAM_BOT_URL);
}
