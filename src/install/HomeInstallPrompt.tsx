import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { getConsent, loadConsent, subscribeConsent } from '../analytics/consent';
import { useT } from '../i18n';
import { loadLastPlayedGame } from '../storage/lastPlayedGame';
import { canOfferHomeInstall, recordHomeVisit, snoozeHomePrompt } from './homePrompt';
import { InstallHowToDialog } from './InstallHowToDialog';
import { useDeferredInstall } from './useDeferredInstall';

export function HomeInstallPrompt() {
  const { t } = useT();
  const [visible, setVisible] = useState(false);
  const [consent, setConsent] = useState(getConsent());
  const { deferred, clearDeferred } = useDeferredInstall();

  useEffect(() => {
    void loadConsent().then(setConsent);
    return subscribeConsent(setConsent);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const [state, last] = await Promise.all([recordHomeVisit(), loadLastPlayedGame()]);
        if (!active) return;
        setVisible(
          canOfferHomeInstall({
            consentKnown: consent !== 'unknown',
            visits: state.visits,
            snoozeUntil: state.snoozeUntil,
            playedAGame: !!last,
          }),
        );
      })();
      return () => {
        active = false;
      };
    }, [consent]),
  );

  const close = () => {
    setVisible(false);
    void snoozeHomePrompt();
  };

  return (
    <InstallHowToDialog
      visible={visible}
      deferred={deferred}
      onClose={close}
      onInstalled={clearDeferred}
      cancelLabel={t('install.notNow')}
    />
  );
}
