import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { HE } from '../i18n/he';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  sendFeedbackToCloud,
} from '../services/feedbackService';
import type { FeedbackScreen } from '../types';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { Button, Chip, FormError, Kicker, Modal } from './ui';

interface FeedbackModalProps {
  userId: string;
  /** The screen the user was on when opening the form */
  screen: FeedbackScreen;
  onClose: () => void;
}

type FeedbackType = keyof typeof HE.feedback.types;
const TYPES = Object.keys(HE.feedback.types) as FeedbackType[];

export function FeedbackModal({ userId, screen, onClose }: FeedbackModalProps) {
  const [type, setType] = useState<FeedbackType>('note');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const sending = status === 'sending';
  const canSend = message.trim().length >= FEEDBACK_MIN_CHARS && !sending;

  // While the form is open it owns the keyboard, so arrow keys move the text
  // cursor and do not turn verses on the study screen behind it.
  useEffect(() => {
    const keep = (event: KeyboardEvent) => {
      if (event.key.startsWith('Arrow')) event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', keep, true);
    return () => window.removeEventListener('keydown', keep, true);
  }, []);

  const close = () => {
    if (sending) return;
    playClick();
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    setStatus('sending');
    // The kind of message is its first word: the table has no column for it
    const ok = await sendFeedbackToCloud({
      userId,
      screen,
      message: `${HE.feedback.types[type]}: ${message.trim()}`,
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
          <p className="mt-3 text-20">{HE.feedback.sentBody}</p>
        </div>
        <Button className="mt-6" onClick={close}>
          {HE.feedback.closeBtn}
        </Button>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={close}
      // A stray tap outside must not throw away a written message
      closeOutside={!message.trim()}
      label={HE.feedback.openBtn}
      character="therapy"
      characterWidth={210}
      align="start"
    >
      <Kicker>{HE.feedback.openBtn}</Kicker>
      <p className="mt-4 text-20">{HE.feedback.subtitle}</p>
      <form onSubmit={(event) => void handleSubmit(event)} className="mt-4">
        <div role="group" aria-label={HE.feedback.typeAria} className="mb-3 flex gap-2">
          {TYPES.map((option) => (
            <Chip
              key={option}
              selected={type === option}
              onClick={() => {
                playClick();
                setType(option);
              }}
            >
              {HE.feedback.types[option]}
            </Chip>
          ))}
        </div>
        <textarea
          rows={4}
          maxLength={FEEDBACK_MAX_CHARS - 10}
          value={message}
          disabled={sending}
          onChange={(event) => {
            setMessage(event.target.value);
            if (status === 'error') setStatus('idle');
          }}
          aria-label={HE.feedback.messageLabel}
          placeholder={HE.feedback.placeholder}
          className="field block"
        />
        {status === 'error' && <FormError>{HE.feedback.errorBody}</FormError>}
        <Button type="submit" icon="message" disabled={!canSend} className="mt-4">
          {sending ? HE.feedback.sendingBtn : HE.feedback.sendBtn}
        </Button>
      </form>
    </Modal>
  );
}
