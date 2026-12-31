import { useState } from 'react';
import { signInWithGoogle } from '../services/authService';
import { HE, mapAuthErrorToHebrew } from '../i18n/he';
import { playClick, playLocked } from '../utils/sound';
import { LegalDocModal, type LegalDocKey } from './LegalDocModal';
import {
  Button,
  FormError,
  HourField,
  InlineLink,
  Kicker,
  LinkButton,
  Modal,
  type CharacterName,
} from './ui';

export type GateReason = keyof typeof HE.guest.reasons | 'reminder';

const CHARACTERS: Record<GateReason, CharacterName> = {
  firstStudy: 'gem',
  study: 'thumbs-up',
  pearls: 'juggler',
  chest: 'chest',
  invite: 'pair',
  shop: 'shop',
  reminder: 'thumbs-up',
};
const WIDTHS: Partial<Record<GateReason, number>> = { chest: 230, invite: 210, shop: 190, firstStudy: 125 };

interface SignUpGateProps {
  reason: GateReason;
  /** The hour for the reminders, and whether it was chosen before */
  hour: string;
  isHourChosen: boolean;
  onChangeHour: (hour: string) => void;
  /** Called before leaving for Google, so the app knows where to go on */
  onLeave: () => void;
  onEmail: () => void;
  onClose: () => void;
}

/** Something that needs an account: why, how to open one, and a way to go on without it */
export function SignUpGate({
  reason,
  hour,
  isHourChosen,
  onChangeHour,
  onLeave,
  onEmail,
  onClose,
}: SignUpGateProps) {
  const T = HE.guest;
  const [doc, setDoc] = useState<LegalDocKey | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Changing the hour here must not change the title above it
  const [wasChosen] = useState(isHourChosen);

  const isReminder = reason === 'reminder';
  const copy: { kicker?: string; title: string; body: string } = isReminder
    ? { title: wasChosen ? T.reminder.title : T.reminder.newTitle, body: T.reminder.body }
    : T.reasons[reason];
  const isAfterStudy = reason === 'study' || reason === 'firstStudy';

  const close = () => {
    playClick();
    onClose();
  };

  const google = async () => {
    if (isLeaving) return;
    playClick();
    setError(null);
    setIsLeaving(true);
    onLeave();
    const failure = await signInWithGoogle();
    if (failure === null) return;
    playLocked();
    setError(failure ? mapAuthErrorToHebrew(failure) : HE.auth.errors.generic);
    setIsLeaving(false);
  };

  const docLink = (key: LegalDocKey) => (
    <InlineLink
      onClick={() => {
        playClick();
        setDoc(key);
      }}
    >
      {HE.legal.docs[key].title}
    </InlineLink>
  );

  if (doc) return <LegalDocModal doc={doc} onClose={() => setDoc(null)} />;

  return (
    <Modal
      onClose={close}
      label={copy.title}
      character={CHARACTERS[reason]}
      characterWidth={WIDTHS[reason] ?? 150}
    >
      {copy.kicker && <Kicker as="p">{copy.kicker}</Kicker>}
      <h2 className={`text-balance text-30 ${copy.kicker ? 'mt-4' : ''}`}>{copy.title}</h2>
      {isReminder && (
        <div className="mt-4">
          <HourField label={T.reminder.newTitle} value={hour} onChange={onChangeHour} />
        </div>
      )}
      <p className="mt-3 text-18">{copy.body}</p>
      {isReminder ? (
        <Button
          className="mt-5"
          onClick={() => {
            playClick();
            onEmail();
          }}
        >
          {T.reminder.signUpBtn}
        </Button>
      ) : (
        <>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button icon="google" disabled={isLeaving} onClick={() => void google()}>
              {isLeaving ? HE.auth.loadingBtn : T.googleBtn}
            </Button>
            <Button
              variant="field"
              icon="mail"
              disabled={isLeaving}
              onClick={() => {
                playClick();
                onEmail();
              }}
            >
              {T.emailBtn}
            </Button>
          </div>
          {error && <FormError>{error}</FormError>}
          <p className="mt-3 text-15 text-ink-soft">
            {T.privacyNote} {T.consentNote} {docLink('terms')} {HE.legal.consentAnd}{' '}
            {docLink('privacy')}.
          </p>
        </>
      )}
      <LinkButton className="-mb-3 mt-1" onClick={close}>
        {isAfterStudy ? T.continueBtn : T.laterBtn}
      </LinkButton>
    </Modal>
  );
}
