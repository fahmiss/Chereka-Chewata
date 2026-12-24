import { Linking } from 'react-native';
import { operatorIdentity } from './operator';

/** Public Telegram support and privacy contact. The bot token must never ship in the app. */
export const TELEGRAM_BOT_USERNAME = operatorIdentity.supportTelegramUsername;
export const TELEGRAM_BOT_URL = `https://t.me/${TELEGRAM_BOT_USERNAME}`;

export async function openTelegramSupport() {
  await Linking.openURL(TELEGRAM_BOT_URL);
}
