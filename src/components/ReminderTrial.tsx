import { useEffect, useRef } from 'react';
import { HE } from '../i18n/he';
import { sendTrial } from '../utils/push';
import { playClick } from '../utils/sound';
import { Button, FormError, LinkButton, Modal } from './ui';

interface ReminderTrialProps {
  isSaving: boolean;
  failed: boolean;
  onArrived: () => void;
  onMissing: () => void;
  onClose: () => void;
}

/**
 * A browser may say that notifications are allowed when the phone hides them. So we send one now,
 * and the user says whether it appeared.
 */
export function ReminderTrial({ isSaving, failed, onArrived, onMissing, onClose }: ReminderTrialProps) {
  const T = HE.reminders.trial;
  const isSent = useRef(false);
  useEffect(() => {
    if (isSent.current) return;
    isSent.current = true;
    // One that could not be sent did not arrive, and the answer is the same
    void sendTrial(T.pushTitle, T.pushBody).catch(() => undefined);
  }, [T]);
  return (
    <Modal onClose={onClose} label={T.title}>
      <h2 className="text-30 leading-tight">{T.title}</h2>
      <p className="mt-3 text-start text-18">{T.body}</p>
      {failed && <FormError>{HE.reminders.error}</FormError>}
      <Button className="mt-6" disabled={isSaving} onClick={onArrived}>
        {T.yesBtn}
      </Button>
      <LinkButton
        className="-mb-3 mt-1"
        disabled={isSaving}
        onClick={() => {
          playClick();
          onMissing();
        }}
      >
        {T.noBtn}
      </LinkButton>
    </Modal>
  );
}
