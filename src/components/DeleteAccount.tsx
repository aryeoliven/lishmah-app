import { useState } from 'react';
import type { DeleteAccountResult } from '../services/authService';
import { HE } from '../i18n/he';
import { playClick, playLocked } from '../utils/sound';
import { Button, Checkbox, FormError, LinkButton, Modal } from './ui';

interface DeleteAccountProps {
  onDelete: () => Promise<DeleteAccountResult>;
  /** After the account is gone: the app starts over, as on a new phone */
  onDeleted: () => void;
  onClose: () => void;
}

/** Asks once more, says what is deleted, and deletes the account for good */
export function DeleteAccount({ onDelete, onDeleted, onClose }: DeleteAccountProps) {
  const [isSure, setIsSure] = useState(false);
  const [stage, setStage] = useState<'ask' | 'deleting' | 'deleted'>('ask');
  const [error, setError] = useState<string | null>(null);
  const T = HE.deleteAccount;

  const remove = async () => {
    playClick();
    setError(null);
    setStage('deleting');
    const result = await onDelete();
    if (result === 'deleted') {
      setStage('deleted');
      return;
    }
    playLocked();
    setError(result === 'admin' ? T.adminError : T.error);
    setStage('ask');
  };

  if (stage === 'deleted') {
    return (
      <Modal label={T.doneTitle} character="sad" characterWidth={130}>
        <h2 className="text-30">{T.doneTitle}</h2>
        <p className="mt-3 text-20">{T.doneBody}</p>
        <Button className="mt-6" onClick={onDeleted}>
          {T.doneBtn}
        </Button>
      </Modal>
    );
  }

  const deleting = stage === 'deleting';
  return (
    <Modal
      // No way out in the middle: the answer is what says whether there still is an account
      onClose={deleting ? undefined : onClose}
      closeOutside={!deleting}
      label={T.title}
      character="sad"
      characterWidth={130}
    >
      <h2 className="text-30">{T.title}</h2>
      <div className="mt-3 text-start">
        <p className="text-18">{T.body}</p>
        <p className="mt-3 text-18">{T.groupNote}</p>
        <div className="mt-5">
          <Checkbox checked={isSure} onChange={setIsSure} label={T.sureLabel} />
        </div>
        {error && <FormError>{error}</FormError>}
      </div>
      <Button className="mt-6" disabled={!isSure || deleting} onClick={() => void remove()}>
        {deleting ? T.deletingBtn : T.deleteBtn}
      </Button>
      <LinkButton className="-mb-2 mt-2" disabled={deleting} onClick={onClose}>
        {T.cancelBtn}
      </LinkButton>
    </Modal>
  );
}
