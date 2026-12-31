import { useEffect, useRef, useState, type FormEvent } from 'react';
import { HE } from '../i18n/he';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';
import { Button, Field, FileButton, FormError, LinkButton, Modal } from './ui';

/** The database cuts a name after this many characters */
const NAME_MAX_CHARS = 60;

export interface UserSettingsProps {
  displayName: string;
  avatarUrl?: string | null;
  onRename: (name: string) => Promise<boolean>;
  onUploadAvatar: (file: File) => Promise<boolean>;
  onRemoveAvatar: () => Promise<boolean>;
  onOpenDeleteAccount: () => void;
  onClose: () => void;
}

/** The name and the photo, as the group sees them. A photo is saved at once, a name with the button. */
export function UserSettings({
  displayName,
  avatarUrl,
  onRename,
  onUploadAvatar,
  onRemoveAvatar,
  onOpenDeleteAccount,
  onClose,
}: UserSettingsProps) {
  const [name, setName] = useState(displayName);
  const [saving, setSaving] = useState<'name' | 'avatar' | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Closed before the answer came: the menu must not open again by itself
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const newName = name.trim().replace(/\s+/g, ' ');
  const isChanged = newName !== displayName;

  const saveAvatar = async (save: () => Promise<boolean>, error: string) => {
    if (saving) return;
    setAvatarError(null);
    setSaving('avatar');
    const ok = await save();
    setSaving(null);
    setAvatarError(ok ? null : error);
    if (ok) playStamp();
    else playLocked();
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || !isChanged) return;
    if (!newName) {
      setNameError(HE.auth.errors.missingDisplayName);
      playLocked();
      return;
    }
    setNameError(null);
    setSaving('name');
    const ok = await onRename(newName);
    if (!isOpen.current) return;
    setSaving(null);
    if (ok) {
      playStamp();
      onClose();
    } else {
      setNameError(HE.account.nameSaveError);
      playLocked();
    }
  };

  return (
    <Modal onClose={onClose} closeOutside={!isChanged} label={HE.account.settingsTitle}>
      <h2 className="text-30">{HE.account.settingsTitle}</h2>
      <div className="mt-6 flex justify-center">
        <MemberAvatar displayName={displayName} avatarUrl={avatarUrl} size={96} />
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-x-5">
        <FileButton
          accept="image/*"
          disabled={saving !== null}
          onOpen={playClick}
          onFile={(file) =>
            void saveAvatar(() => onUploadAvatar(file), HE.account.avatarUploadError)
          }
        >
          {saving === 'avatar'
            ? HE.account.uploadingAvatarBtn
            : avatarUrl
              ? HE.account.changeAvatarBtn
              : HE.account.addAvatarBtn}
        </FileButton>
        {avatarUrl && saving !== 'avatar' && (
          <LinkButton
            tone="quiet"
            disabled={saving !== null}
            onClick={() => void saveAvatar(onRemoveAvatar, HE.account.avatarRemoveError)}
          >
            {HE.account.removeAvatarBtn}
          </LinkButton>
        )}
      </div>
      {avatarError && <FormError>{avatarError}</FormError>}

      <form className="mt-4 text-start" noValidate onSubmit={(event) => void saveName(event)}>
        <Field
          label={HE.auth.displayNameLabel}
          placeholder={HE.auth.displayNamePlaceholder}
          autoComplete="nickname"
          enterKeyHint="done"
          maxLength={NAME_MAX_CHARS}
          value={name}
          error={nameError}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
        />
        <p className="mt-2 text-15 text-ink-soft">{HE.account.settingsNote}</p>
        <Button type="submit" className="mt-6" disabled={!isChanged || saving !== null}>
          {saving === 'name' ? HE.account.savingNameBtn : HE.account.saveNameBtn}
        </Button>
      </form>
      <LinkButton
        tone="quiet"
        className="-mb-2 mt-3"
        disabled={saving !== null}
        onClick={onOpenDeleteAccount}
      >
        {HE.deleteAccount.openBtn}
      </LinkButton>
    </Modal>
  );
}
