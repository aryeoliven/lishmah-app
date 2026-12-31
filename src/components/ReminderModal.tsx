import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import { prepareHomeScreenApp } from '../services/handoffService';
import {
  logReminderEvent,
  saveReminder,
  stopReminder,
  type MyReminder,
} from '../services/reminderService';
import { askForNotifications, getPushSupport, isPushAllowed, isPushOff, markPushTold, type PushSupport } from '../utils/push';
import {
  getDeferredInstallPrompt,
  isRunningStandalone,
  triggerNativeInstallPrompt,
} from '../utils/pwaInstall';
import { playClick, playLocked, playStamp } from '../utils/sound';
import type { ReminderOpening } from '../utils/useReminder';
import { NotificationsOff } from './NotificationsOff';
import { DEFAULT_TIME, describePlan, ReminderPlanFields, type ReminderPlan } from './ReminderSettings';
import { NotificationsWhy } from './NotificationsWhy';
import { ReminderSteps } from './ReminderSteps';
import { ReminderTrial } from './ReminderTrial';
import { Button, FormError, Icon, Kicker, LinkButton, Modal } from './ui';

type Step = PushSupport | 'guide' | 'done' | 'stopped' | 'left' | 'trial';

interface ReminderModalProps {
  userId: string;
  reminder: MyReminder;
  opening: ReminderOpening;
  /** Nothing more will be sent today */
  studiedToday: boolean;
  onChange: (reminder: MyReminder) => void;
  /** After changing a reminder that was already on: a short message, with nothing left to do */
  onSaved: (message: string) => void;
  onClose: () => void;
}

/**
 * Reminders: choosing when and agreeing, and later changing it. On an iPhone the app first has to be on the
 * home screen, and then this opens again from there, in the same place.
 */
export function ReminderModal({
  userId,
  reminder,
  opening,
  studiedToday,
  onChange,
  onSaved,
  onClose,
}: ReminderModalProps) {
  const resumed = opening === 'resumed';
  const T = HE.reminders;
  // Whoever did not ask for it hears first what it is for
  const offerTitle = opening === 'first' ? T.firstTitle : T.title;
  const offerBody = opening === 'first' ? T.firstBody : T.body;
  const [step, setStep] = useState<Step>(() =>
    opening === 'left' ? 'left' : opening === 'quiet' ? 'trial' : reminder.on && isPushOff() ? 'blocked' : getPushSupport()
  );
  const [plan, setPlan] = useState<ReminderPlan>({
    time: reminder.time ?? DEFAULT_TIME,
    weekday: reminder.weekday,
  });
  const isChanged = plan.time !== reminder.time || plan.weekday !== reminder.weekday;
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const firstLog = useRef(resumed ? ('resumed' as const) : reminder.on ? null : ('offer' as const));
  useEffect(() => {
    if (firstLog.current) void logReminderEvent(firstLog.current);
    firstLog.current = null;
  }, []);

  const close = () => {
    playClick();
    onClose();
  };

  const save = async () => {
    if (isSaving) return;
    setFailed(false);
    setIsSaving(true);
    // Before anything else that takes time: an iPhone asks only right after the tap
    const agreed = await askForNotifications().catch(() => false);
    if (!agreed) {
      setIsSaving(false);
      playLocked();
      // Closing the phone's question without an answer leaves it possible to ask again
      if (getPushSupport() === 'blocked') {
        void logReminderEvent('blocked');
        setStep('blocked');
      }
      return;
    }
    const saved = await saveReminder(plan.time, plan.weekday);
    setIsSaving(false);
    setFailed(!saved);
    if (!saved) {
      playLocked();
      // Also after turning them on in the phone, so what went wrong is seen
      if (step !== 'trial') setStep('ready');
      return;
    }
    playStamp();
    onChange({ ...reminder, ...plan, on: true, resume: false });
    if (reminder.on) {
      onSaved(T.savedToast(describePlan(plan)));
      onClose();
      return;
    }
    setStep('done');
  };

  const stop = async () => {
    if (isSaving) return;
    playClick();
    setFailed(false);
    setIsSaving(true);
    const stopped = await stopReminder();
    setIsSaving(false);
    setFailed(!stopped);
    if (!stopped) return;
    onChange({ ...reminder, on: false, resume: false });
    setStep('stopped');
  };

  const showGuide = async () => {
    if (isSaving) return;
    playClick();
    setIsSaving(true);
    void logReminderEvent('home_screen');
    // The guide waits for it: whatever is not ready when the app is added is not copied
    await prepareHomeScreenApp();
    setIsSaving(false);
    setStep('guide');
  };

  if (step === 'home-screen') {
    return (
      <Modal onClose={close} label={offerTitle} character="thumbs-up" characterWidth={150}>
        <h2 className="text-30">{offerTitle}</h2>
        <p className={`mt-3 text-18 ${opening === 'first' ? 'text-start' : ''}`}>{offerBody}</p>
        <p className="mt-3 text-18">{T.homeScreenBody}</p>
        <Button className="mt-6" icon="phone" disabled={isSaving} onClick={() => void showGuide()}>
          {T.homeScreenBtn}
        </Button>
        <LinkButton className="-mb-3 mt-1" onClick={close}>
          {T.laterBtn}
        </LinkButton>
      </Modal>
    );
  }

  if (step === 'guide') {
    return (
      <Modal onClose={close} label={T.guideTitle}>
        <Kicker as="p">{T.guideKicker}</Kicker>
        <h2 className="mt-4 text-30">{T.guideTitle}</h2>
        <ReminderSteps
          className="mt-5"
          steps={[
            <>
              {T.guideShare}
              <Icon name="share" className="ms-2 inline align-text-bottom" />
              <span className="mt-1 block text-15 text-ink-soft">{T.guideShareHint}</span>
            </>,
            T.guideAdd,
            T.guideOpen,
          ]}
        />
      </Modal>
    );
  }

  if (step === 'blocked') {
    return (
      <NotificationsOff
        waitsForApp={reminder.waitsForApp}
        onWaitsForApp={(waitsForApp) => onChange({ ...reminder, waitsForApp })}
        onAllowed={() => {
          // It said so before too, so only one that appears proves it
          if (reminder.on && isPushOff()) {
            setStep('trial');
            return;
          }
          // Reminders that were on go on as they were. Otherwise there is still an hour to choose.
          if (reminder.on) {
            void logReminderEvent('regained');
            void save();
          } else {
            setStep('ready');
          }
        }}
        onClose={close}
      />
    );
  }

  if (step === 'trial') {
    return (
      <ReminderTrial
        isSaving={isSaving}
        failed={failed}
        onArrived={() => {
          if (isPushOff()) {
            void logReminderEvent('regained');
            void save();
            return;
          }
          playClick();
          onSaved(T.trial.okToast);
          onClose();
        }}
        onMissing={() => {
          if (!isPushOff()) void logReminderEvent('lost');
          markPushTold();
          setStep('blocked');
        }}
        onClose={close}
      />
    );
  }

  if (step === 'stopped' || step === 'left') {
    return (
      <NotificationsWhy
        userId={userId}
        inPhone={step === 'left'}
        // Off in the phone it explains how, and off in the app it asks when, as the first time
        onTurnOn={() => setStep(getPushSupport())}
        onClose={onClose}
      />
    );
  }

  if (step === 'unsupported') {
    return (
      <Modal onClose={close} label={T.unsupportedTitle}>
        <h2 className="text-30">{T.unsupportedTitle}</h2>
        <p className="mt-3 text-start text-18">{T.unsupportedBody}</p>
        <Button className="mt-6" onClick={close}>
          {T.closeBtn}
        </Button>
      </Modal>
    );
  }

  if (step === 'done') {
    const canInstall = !isRunningStandalone() && getDeferredInstallPrompt() !== null;
    return (
      <Modal onClose={close} label={T.doneTitle} character="hiker" characterWidth={190}>
        <h2 className="text-30">{T.doneTitle}</h2>
        <p className="mt-3 text-start text-18">{T.doneBody(describePlan(plan))}</p>
        <p className="mt-3 text-start text-18">{T.doneChange}</p>
        <Button className="mt-6" onClick={close}>
          {T.closeBtn}
        </Button>
        {canInstall && (
          <LinkButton
            className="-mb-3 mt-1"
            icon="phone"
            onClick={() => {
              playClick();
              void triggerNativeInstallPrompt().then((accepted) => accepted && onClose());
            }}
          >
            {T.homeScreenBtn}
          </LinkButton>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      onClose={close}
      label={reminder.on ? T.settingsTitle : resumed ? T.resumedTitle : offerTitle}
      character={resumed ? 'hiker' : 'thumbs-up'}
      characterWidth={resumed ? 190 : 150}
    >
      {resumed && <Kicker as="p">{T.resumedKicker}</Kicker>}
      <h2 className={`text-30 leading-tight ${resumed ? 'mt-4' : ''}`}>
        {reminder.on ? T.settingsTitle : resumed ? T.resumedTitle : offerTitle}
      </h2>
      <p className={`mt-2 text-18 ${opening === 'first' ? 'text-start' : ''}`}>
        {reminder.on ? T.settingsBody : resumed ? T.resumedBody : offerBody}
      </p>
      <ReminderPlanFields
        plan={plan}
        onChange={setPlan}
        notToday={studiedToday || reminder.sentToday}
      />
      {failed && <FormError>{T.error}</FormError>}
      <Button
        className="mt-5"
        disabled={isSaving}
        onClick={reminder.on && !isChanged ? close : () => void save()}
      >
        {!reminder.on ? T.agreeBtn : isChanged ? T.saveBtn : T.okBtn}
      </Button>
      <div className="-mb-3 mt-1 flex justify-center gap-2">
        <LinkButton
          disabled={isSaving}
          onClick={reminder.on && !isChanged ? () => void stop() : close}
        >
          {!reminder.on ? T.laterBtn : isChanged ? T.cancelBtn : T.stopBtn}
        </LinkButton>
        {reminder.on && !isChanged && isPushAllowed() && (
          <LinkButton
            onClick={() => {
              playClick();
              setStep('trial');
            }}
          >
            {T.trial.openBtn}
          </LinkButton>
        )}
      </div>
    </Modal>
  );
}
