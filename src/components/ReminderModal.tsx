import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import { prepareHomeScreenApp } from '../services/handoffService';
import {
  logReminderEvent,
  saveReminder,
  stopReminder,
  type MyReminder,
} from '../services/reminderService';
import { askForNotifications, getPushSupport, type PushSupport } from '../utils/push';
import {
  getDeferredInstallPrompt,
  isRunningStandalone,
  triggerNativeInstallPrompt,
} from '../utils/pwaInstall';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { Button, Chip, Field, FormError, Icon, Kicker, LinkButton, Modal } from './ui';

const HOURS = ['07:30', '13:00', '20:30'];

type Step = PushSupport | 'guide' | 'done' | 'stopped';

interface ReminderModalProps {
  reminder: MyReminder;
  /** Came back from adding the app to the home screen */
  resumed: boolean;
  onChange: (reminder: MyReminder) => void;
  onClose: () => void;
}

/**
 * Daily reminders: choosing an hour and agreeing. On an iPhone the app first has to be on the
 * home screen, and then this opens again from there, in the same place.
 */
export function ReminderModal({ reminder, resumed, onChange, onClose }: ReminderModalProps) {
  const T = HE.reminders;
  const [step, setStep] = useState<Step>(getPushSupport);
  const [time, setTime] = useState(reminder.time ?? HOURS[2]);
  const [isOther, setIsOther] = useState(!HOURS.includes(time));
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
    if (isSaving || !time) return;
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
    const saved = await saveReminder(time);
    setIsSaving(false);
    setFailed(!saved);
    if (!saved) {
      playLocked();
      return;
    }
    playStamp();
    onChange({ on: true, time, resume: false });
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
      <Modal onClose={close} label={T.title} character="thumbs-up" characterWidth={150}>
        <h2 className="text-30">{T.title}</h2>
        <p className="mt-3 text-18">{T.body}</p>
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
        <ol className="mt-5 text-start text-18">
          {[T.guideShare, T.guideAdd, T.guideOpen].map((text, i) => (
            <li key={i} className="flex items-center gap-3.5 border-t border-line py-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-blue leading-none text-white"
              >
                {i + 1}
              </span>
              <span>
                {text}
                {i === 0 && (
                  <>
                    <Icon name="share" className="ms-2 inline align-text-bottom" />
                    <span className="mt-1 block text-15 text-ink-soft">{T.guideShareHint}</span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
      </Modal>
    );
  }

  if (step === 'blocked' || step === 'unsupported' || step === 'stopped') {
    const [title, body] = {
      blocked: [T.blockedTitle, T.blockedBody],
      unsupported: [T.unsupportedTitle, T.unsupportedBody],
      stopped: [T.stoppedTitle, T.stoppedBody],
    }[step];
    return (
      <Modal onClose={close} label={title}>
        <h2 className="text-30">{title}</h2>
        <p className="mt-3 text-start text-18">{body}</p>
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
        <p className="mt-3 text-start text-18">{T.doneBody(time)}</p>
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
      label={T.title}
      character={reminder.on ? undefined : resumed ? 'hiker' : 'thumbs-up'}
      characterWidth={resumed ? 190 : 150}
    >
      {resumed ? (
        <>
          <Kicker as="p">{T.resumedKicker}</Kicker>
          <h2 className="mt-4 text-30">{T.resumedTitle}</h2>
          <p className="mt-3 text-18">{T.resumedBody}</p>
        </>
      ) : reminder.on ? (
        <h2 className="text-30">{T.menuLabel}</h2>
      ) : (
        <>
          <h2 className="text-30">{T.title}</h2>
          <p className="mt-3 text-18">{T.body}</p>
        </>
      )}
      <div role="group" aria-label={T.hourQuestion}>
        <p className="mt-5 text-16">{T.hourQuestion}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {HOURS.map((hour) => (
            <Chip
              key={hour}
              className="!px-0"
              selected={!isOther && time === hour}
              onClick={() => {
                playClick();
                setIsOther(false);
                setTime(hour);
              }}
            >
              {hour}
            </Chip>
          ))}
        </div>
        {isOther ? (
          <div className="mt-4 text-start">
            <Field
              type="time"
              label={T.otherHour}
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>
        ) : (
          <LinkButton
            className="mt-1"
            onClick={() => {
              playClick();
              setIsOther(true);
            }}
          >
            {T.otherHour}
          </LinkButton>
        )}
      </div>
      {failed && <FormError>{T.error}</FormError>}
      <Button className="mt-4" disabled={isSaving || !time} onClick={() => void save()}>
        {reminder.on ? T.saveBtn : T.agreeBtn}
      </Button>
      <LinkButton
        className="-mb-3 mt-1"
        disabled={isSaving}
        onClick={reminder.on ? () => void stop() : close}
      >
        {reminder.on ? T.stopBtn : T.laterBtn}
      </LinkButton>
    </Modal>
  );
}
