import { useState } from 'react';
import type { FormEvent } from 'react';
import { HE } from '../i18n/he';
import { sendFeedbackToCloud } from '../services/feedbackService';
import type { LearningWay, StudyLiked } from '../types';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { Button, Chip, FormError, Kicker, Modal, TextArea } from './ui';

interface FirstStudyModalProps {
  userId: string;
  onClose: () => void;
}

/** Leaves room for the marked answers, which are saved in the same message */
const TEXT_MAX_CHARS = 800;

/** Opens once, after the second study, or the first when reminders are not offered: how was it, and how do you like to study */
export function FirstStudyModal({ userId, onClose }: FirstStudyModalProps) {
  const T = HE.firstStudy;
  const [liked, setLiked] = useState<StudyLiked | null>(null);
  const [way, setWay] = useState<LearningWay | null>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const sending = status === 'sending';

  const close = () => {
    if (sending) return;
    playClick();
    onClose();
  };

  if (status === 'sent') {
    return (
      <Modal onClose={close} label={HE.feedback.sentTitle} character="thumbs-up" characterWidth={190}>
        <div role="status">
          <h2 className="text-30">{HE.feedback.sentTitle}</h2>
          <p className="mt-3 text-20">{T.sentBody}</p>
        </div>
        <Button className="mt-6" onClick={close}>
          {T.doneBtn}
        </Button>
      </Modal>
    );
  }

  if (!liked) {
    return (
      <Modal onClose={close} label={T.title} character="hiker" characterWidth={200}>
        <h2 className="text-balance text-30">{T.title}</h2>
        <p className="mt-3 text-start text-20">{T.body}</p>
        <p id="first-study-liked" className="mt-5 text-20">
          {T.likedQuestion}
        </p>
        <div role="group" aria-labelledby="first-study-liked" className="mt-3 flex flex-col gap-2">
          {(Object.keys(T.liked) as StudyLiked[]).map((option) => (
            <Chip
              key={option}
              selected={false}
              className="w-full"
              onClick={() => {
                playClick();
                setLiked(option);
              }}
            >
              {T.liked[option]}
            </Chip>
          ))}
        </div>
      </Modal>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setStatus('sending');
    const ok = await sendFeedbackToCloud({
      userId,
      screen: 'study',
      firstStudy: { liked, way },
      message: [
        `${T.savedTitle}: ${T.liked[liked]}`,
        way && `${T.savedWay}: ${T.ways[way]}`,
        text.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    });
    if (ok) playStamp();
    else playLocked();
    setStatus(ok ? 'sent' : 'error');
  };

  return (
    <Modal
      onClose={close}
      // A stray tap outside must not throw away the answers
      closeOutside={false}
      label={T.wayQuestion}
      character="therapy"
      characterWidth={150}
      align="start"
    >
      <Kicker>{T.wayQuestion}</Kicker>
      <p className="mt-3 text-17">{T.wayBody}</p>
      <form onSubmit={(event) => void handleSubmit(event)} className="mt-3">
        <div role="group" aria-label={T.wayQuestion} className="mb-4 flex flex-col gap-2">
          {(Object.keys(T.ways) as LearningWay[]).map((option) => (
            <Chip
              key={option}
              selected={way === option}
              className="w-full"
              onClick={() => {
                playClick();
                setWay(way === option ? null : option);
              }}
            >
              {T.ways[option]}
            </Chip>
          ))}
        </div>
        <TextArea
          rows={3}
          maxLength={TEXT_MAX_CHARS}
          value={text}
          disabled={sending}
          onChange={(event) => setText(event.target.value)}
          label={T.textLabel}
          placeholder={T.textPlaceholder}
        />
        {status === 'error' && <FormError>{HE.feedback.errorBody}</FormError>}
        <Button type="submit" icon="message" disabled={sending} className="mt-4">
          {sending ? HE.feedback.sendingBtn : HE.feedback.sendBtn}
        </Button>
      </form>
    </Modal>
  );
}
