import { useState } from 'react';
import type { FormEvent } from 'react';
import { HE } from '../i18n/he';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  sendFeedbackToCloud,
} from '../services/feedbackService';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { Button, FormError, LinkButton, Modal, TextArea } from './ui';

interface NotificationsWhyProps {
  userId: string;
  /** Turned off in the phone, and not in the app. Only the saved answer tells them apart. */
  inPhone: boolean;
  /** Opens the notification settings, which know what is needed to turn them on */
  onTurnOn: () => void;
  onClose: () => void;
}

/**
 * Someone turned off our notifications, which may be the first step out. One question and a place
 * to write, and nothing to convince them of.
 */
export function NotificationsWhy({ userId, inPhone, onTurnOn, onClose }: NotificationsWhyProps) {
  const T = HE.reminders.why;
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const sending = status === 'sending';
  const canSend = text.trim().length >= FEEDBACK_MIN_CHARS && !sending;

  const close = () => {
    if (sending) return;
    playClick();
    onClose();
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    setStatus('sending');
    const ok = await sendFeedbackToCloud({
      userId,
      screen: 'path',
      message: `${inPhone ? T.savedInPhone : T.savedInApp}: ${text.trim()}`,
    });
    if (ok) playStamp();
    else playLocked();
    setStatus(ok ? 'sent' : 'error');
  };

  if (status === 'sent') {
    return (
      <Modal onClose={close} label={HE.feedback.sentTitle} character="thumbs-up" characterWidth={190}>
        <div role="status">
          <h2 className="text-30">{HE.feedback.sentTitle}</h2>
          <p className="mt-3 text-start text-18">{T.sentBody}</p>
        </div>
        <Button className="mt-6" onClick={close}>
          {HE.reminders.closeBtn}
        </Button>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={close}
      // A stray tap outside must not throw away what was written
      closeOutside={!text.trim()}
      label={T.title}
      character="therapy"
      characterWidth={150}
    >
      <h2 className="text-30">{T.title}</h2>
      <p className="mt-3 text-start text-18">{T.body}</p>
      <form onSubmit={(event) => void send(event)} className="mt-4 text-start">
        <TextArea
          rows={3}
          maxLength={FEEDBACK_MAX_CHARS - 40}
          value={text}
          disabled={sending}
          onChange={(event) => setText(event.target.value)}
          label={T.textLabel}
          placeholder={T.placeholder}
        />
        {status === 'error' && <FormError>{HE.feedback.errorBody}</FormError>}
        <Button type="submit" icon="message" disabled={!canSend} className="mt-4">
          {sending ? HE.feedback.sendingBtn : HE.feedback.sendBtn}
        </Button>
      </form>
      <LinkButton
        className="-mb-3 mt-1"
        disabled={sending}
        onClick={() => {
          playClick();
          onTurnOn();
        }}
      >
        {T.turnOnBtn}
      </LinkButton>
    </Modal>
  );
}
