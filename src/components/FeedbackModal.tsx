import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { HE } from '../i18n/he';
import {
  FEEDBACK_MAX_CHARS,
  FEEDBACK_MIN_CHARS,
  sendFeedbackToCloud,
} from '../services/feedbackService';
import type { FeedbackScreen } from '../types';
import { playClick, playLocked, playStamp } from '../utils/sound';

interface FeedbackModalProps {
  userId: string;
  /** The screen the user was on when opening the form */
  screen: FeedbackScreen;
  onClose: () => void;
}

export function FeedbackModal({ userId, screen, onClose }: FeedbackModalProps) {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle'
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const sending = status === 'sending';
  const sent = status === 'sent';
  const canSend = message.trim().length >= FEEDBACK_MIN_CHARS && !sending;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // While the form is open it owns the keyboard, so arrow keys move the text
  // cursor and do not turn verses on the study screen behind it.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose, sending]);

  const handleClose = () => {
    if (sending) return;
    playClick();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;

    setStatus('sending');
    const ok = await sendFeedbackToCloud({ userId, screen, message });
    if (ok) {
      playStamp();
      setStatus('sent');
    } else {
      playLocked();
      setStatus('error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 py-5 overflow-y-auto animate-modal-scrim-in"
      onClick={() => {
        // A stray tap outside must not throw away a written message
        if (sent || !message.trim()) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[342px] kviyus-modal-card px-6 pb-6 mt-[72px] flex flex-col items-center text-center animate-card-spring-enter"
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={sending}
          aria-label={HE.feedback.closeBtn}
          className="absolute z-10 top-2.5 end-2.5 w-11 h-11 rounded-full bg-kviyus-bg text-kviyus-muted hover:text-kviyus-fg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <img
          src={
            sent
              ? '/illustrations/cloud-success.png'
              : '/illustrations/cloud.png'
          }
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="-mt-[92px] -mb-9 w-[240px] max-w-[92%] h-auto object-contain select-none pointer-events-none animate-parasha-chest-float"
        />

        <h2
          id="feedback-title"
          className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg"
        >
          {sent ? HE.feedback.sentTitle : HE.feedback.title}
        </h2>

        <p
          role={sent ? 'status' : undefined}
          className={`mt-1.5 w-full text-[1rem] font-normal leading-normal text-kviyus-muted ${
            sent ? '' : 'text-start'
          }`}
        >
          {sent ? HE.feedback.sentBody : HE.feedback.subtitle}
        </p>

        {sent ? (
          <button
            type="button"
            onClick={handleClose}
            className="glow-button mt-5 w-full"
          >
            {HE.feedback.closeBtn}
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="mt-4 w-full flex flex-col gap-3 text-start"
          >
            <textarea
              ref={textareaRef}
              rows={4}
              maxLength={FEEDBACK_MAX_CHARS}
              value={message}
              disabled={sending}
              onChange={(e) => {
                setMessage(e.target.value);
                if (status === 'error') setStatus('idle');
              }}
              aria-label={HE.feedback.messageLabel}
              placeholder={HE.feedback.placeholder}
              className="w-full px-4 py-3 rounded-2xl bg-kviyus-bg border border-kviyus-sky text-[1rem] font-normal leading-normal text-kviyus-fg placeholder:text-kviyus-muted/75 focus:outline-none focus:border-kviyus-success transition-colors resize-none"
            />

            {status === 'error' && (
              <p
                role="alert"
                className="text-[0.875rem] font-normal leading-snug text-kviyus-fg"
              >
                {HE.feedback.errorBody}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSend}
              className="glow-button w-full"
            >
              {sending ? HE.feedback.sendingBtn : HE.feedback.sendBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
