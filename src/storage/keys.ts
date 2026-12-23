/** AsyncStorage key namespace — keep stable across releases. */
export const storageKeys = {
  settings: 'chereka.settings.v1',
  lastPlayerGroup: 'chereka.players.lastGroup.v1',
  cardHistory: 'chereka.content.history.v1',
  reportedCards: 'chereka.content.reported.v1',
  hasCompletedLanguageGate: 'chereka.onboarding.languageGate.v1',
  lastPlayedGame: 'chereka.session.lastPlayedGame.v1',
  installId: 'chereka.analytics.installId.v1',
  analyticsConsent: 'chereka.analytics.consent.v1',
  analyticsQueue: 'chereka.analytics.queue.v1',
  ratingPrompt: 'chereka.analytics.ratingPrompt.v1',
  homeInstallPrompt: 'chereka.install.homePrompt.v1',
} as const;
