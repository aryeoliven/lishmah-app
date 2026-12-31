import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { forgetThisPhone, setAppNotify } from '../services/reminderService';
import { askForNotifications, getBrowser, getPushPlace, getPushSupport, isOnlyOursOff, isPushAllowed, markPushTold } from '../utils/push';
import { playClick, playLocked } from '../utils/sound';
import { Button, FormError, LinkButton, Modal } from './ui';
import { ReminderSteps } from './ReminderSteps';

interface NotificationsOffProps {
  waitsForApp: boolean;
  onWaitsForApp: (waits: boolean) => void;
  /** Notifications are allowed again */
  onAllowed: () => void;
  onClose: () => void;
}

/**
 * The phone or the browser does not let us send. We cannot turn it on ourselves, so this says how,
 * and lets whoever does not want the browser's notifications wait for our own.
 */
export function NotificationsOff({ waitsForApp, onWaitsForApp, onAllowed, onClose }: NotificationsOffProps) {
  const T = HE.reminders.off;
  const [place] = useState(getPushPlace);
  const [browser] = useState(getBrowser);
  const isApp = place === 'iphone' || place === 'androidApp';
  // When only our own notifications are off, there is no point in waiting for others of our own
  const [onlyOurs, setOnlyOurs] = useState(isApp);
  useEffect(() => {
    void isOnlyOursOff().then((only) => setOnlyOurs(isApp || only));
  }, [isApp]);
  // Sometimes the browser still agrees to ask, and then there is nothing to explain
  const [canAsk, setCanAsk] = useState(() => getPushSupport() === 'ready' && !isPushAllowed());
  // The browser says they are allowed, and it was the user who saw that nothing arrives
  const [isGuess] = useState(isPushAllowed);
  const [stillOff, setStillOff] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState<'waits' | 'left' | null>(null);

  const turnOn = async () => {
    setFailed(false);
    setStillOff(false);
    if (await askForNotifications().catch(() => false)) {
      onAllowed();
      return;
    }
    playLocked();
    setStillOff(!canAsk);
    setCanAsk(false);
  };

  const changeList = async (join: boolean) => {
    if (isSaving) return;
    playClick();
    setFailed(false);
    setIsSaving(true);
    const saved = await setAppNotify(join);
    if (saved && join) {
      await forgetThisPhone();
      // Still known as off, for the row in the menu
      markPushTold();
    }
    setIsSaving(false);
    setFailed(!saved);
    if (!saved) return;
    onWaitsForApp(join);
    setEnded(join ? 'waits' : 'left');
  };

  if (ended) {
    const title = ended === 'waits' ? T.waitTitle : T.leftTitle;
    return (
      <Modal onClose={onClose} label={title}>
        <h2 className="text-30">{title}</h2>
        <p className="mt-3 text-start text-18">{ended === 'waits' ? T.waitBody : T.leftBody}</p>
        <Button className="mt-6" onClick={onClose}>
          {HE.reminders.closeBtn}
        </Button>
      </Modal>
    );
  }

  const title = (isGuess ? T.guessTitle : T.title)(isApp ? T.places.phone : T.places[browser.id]);
  const { first, second, third } = T[place];
  return (
    <Modal onClose={onClose} label={title}>
      <h2 className="text-24 leading-tight">{title}</h2>
      <p className={`mt-3 text-18 ${onlyOurs ? '' : 'text-start'}`}>{onlyOurs ? T.body : T.browserBody}</p>
      {!canAsk && (
        <>
          <p className="mt-5 text-start text-16 text-ink-soft">{T.howTitle}</p>
          <ReminderSteps className="mt-2" steps={[first, typeof second === 'string' ? second : second(browser.app || T.anyBrowser), third]} />
        </>
      )}
      {stillOff && <FormError>{T.stillOff}</FormError>}
      {failed && <FormError>{HE.reminders.error}</FormError>}
      <Button className="mt-5" disabled={isSaving} onClick={() => void turnOn()}>
        {canAsk ? T.againBtn : T.checkBtn}
      </Button>
      <LinkButton
        className="-mb-3 mt-2 !leading-snug"
        disabled={isSaving}
        onClick={() => (onlyOurs && !waitsForApp ? onClose() : void changeList(!waitsForApp))}
      >
        {waitsForApp ? T.leaveListBtn : onlyOurs ? HE.reminders.laterBtn : T.waitBtn}
      </LinkButton>
    </Modal>
  );
}
