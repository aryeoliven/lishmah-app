import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import {
  getDeferredInstallPrompt,
  isIosSafariDevice,
  isRunningStandalone,
  subscribePwaInstall,
  triggerNativeInstallPrompt,
} from '../utils/pwaInstall';
import {
  isMusicEnabled,
  isSfxEnabled,
  playClick,
  playLocked,
  playStamp,
  subscribeMusicEnabled,
  subscribeSfxEnabled,
  toggleMusicEnabled,
  toggleSfxEnabled,
} from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';
import { Drawer, FormError, Icon, Row, ToggleRow } from './ui';

export interface AccountDrawerProps {
  displayName: string;
  avatarUrl?: string | null;
  isLocalMode: boolean;
  onOpenAdmin?: () => void;
  onOpenFeedback?: () => void;
  onOpenAbout?: () => void;
  onOpenInvite?: () => void;
  /** Pearls for each friend who joins */
  invitePearls: number;
  onUploadAvatar: (file: File) => Promise<boolean>;
  onRemoveAvatar: () => Promise<boolean>;
  onSignOut: () => void;
  onClose: () => void;
}

const SMALL_LINK =
  'min-h-[44px] text-15 text-ink-soft underline underline-offset-4 disabled:opacity-45';

/** The main menu: who I am, inviting friends, sounds, and everything about the app */
export function AccountDrawer({
  displayName,
  avatarUrl,
  isLocalMode,
  onOpenAdmin,
  onOpenFeedback,
  onOpenAbout,
  onOpenInvite,
  invitePearls,
  onUploadAvatar,
  onRemoveAvatar,
  onSignOut,
  onClose,
}: AccountDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [music, setMusic] = useState(isMusicEnabled);
  const [sfx, setSfx] = useState(isSfxEnabled);
  const [install, setInstall] = useState(readInstall);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    const stops = [
      subscribeMusicEnabled(setMusic),
      subscribeSfxEnabled(setSfx),
      subscribePwaInstall(() => setInstall(readInstall())),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  const close = () => {
    playClick();
    onClose();
  };
  const leaveTo = (open: () => void) => () => {
    close();
    open();
  };

  const saveAvatar = async (save: () => Promise<boolean>) => {
    if (savingAvatar) return;
    setAvatarFailed(false);
    setSavingAvatar(true);
    const ok = await save();
    setSavingAvatar(false);
    setAvatarFailed(!ok);
    if (ok) playStamp();
    else playLocked();
  };

  return (
    <Drawer onClose={close} label={HE.account.buttonAria}>
      <div className="mb-4 flex items-center gap-3.5">
        <MemberAvatar displayName={displayName} avatarUrl={avatarUrl} size={60} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-24 leading-tight">{displayName}</h2>
          {isLocalMode ? (
            <p className="text-15 text-ink-soft">{HE.account.localModeTag}</p>
          ) : (
            <div className="-mb-2 flex flex-wrap gap-x-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void saveAvatar(() => onUploadAvatar(file));
                }}
              />
              <button
                type="button"
                disabled={savingAvatar}
                onClick={() => {
                  playClick();
                  fileInputRef.current?.click();
                }}
                className={SMALL_LINK}
              >
                {savingAvatar ? HE.account.uploadingAvatarBtn : HE.account.changeAvatarBtn}
              </button>
              {avatarUrl && !savingAvatar && (
                <button
                  type="button"
                  onClick={() => void saveAvatar(onRemoveAvatar)}
                  className={SMALL_LINK}
                >
                  {HE.account.removeAvatarBtn}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {avatarFailed && <FormError>{HE.account.avatarUploadError}</FormError>}

      {onOpenInvite && (
        <button
          type="button"
          onClick={leaveTo(onOpenInvite)}
          className="blue-grain mb-3.5 mt-1 flex min-h-[84px] w-full items-center gap-3.5 rounded-card px-4 py-3 text-start"
        >
          <span className="flex-1">
            <span className="block text-22">{HE.invite.bannerTitle}</span>
            <span className="mt-1 block text-16 leading-snug">
              {HE.invite.bannerBody(invitePearls)}
            </span>
          </span>
          <span className="flex">
            <Icon name="gem" size={26} />
            <Icon name="gem" size={26} />
            <Icon name="gem" size={26} />
          </span>
          <Icon name="chevron-left" size={22} />
        </button>
      )}

      <ToggleRow
        icon="music"
        label={HE.account.musicLabel}
        checked={music}
        onChange={() => toggleMusicEnabled()}
      />
      <ToggleRow
        icon="volume"
        label={HE.account.sfxLabel}
        checked={sfx}
        onChange={() => toggleSfxEnabled()}
      />
      {install && (
        <>
          <Row
            icon="phone"
            label={HE.account.installAppBtn}
            aria-expanded={install === 'ios' ? iosHint : undefined}
            onClick={() => {
              playClick();
              if (install === 'ios') setIosHint((shown) => !shown);
              else void triggerNativeInstallPrompt().then((accepted) => accepted && onClose());
            }}
            end={<Icon name={iosHint ? 'chevron-up' : 'chevron-left'} size={22} />}
          />
          {iosHint && <p className="pb-4 text-16">{HE.account.installIosHint}</p>}
        </>
      )}
      {onOpenAdmin && (
        <Row
          icon="sliders"
          label={HE.admin.triggerAria}
          onClick={leaveTo(onOpenAdmin)}
          end={<Icon name="chevron-left" size={22} />}
        />
      )}
      {onOpenFeedback && (
        <Row
          icon="message"
          label={HE.feedback.openBtn}
          onClick={leaveTo(onOpenFeedback)}
          end={<Icon name="chevron-left" size={22} />}
        />
      )}
      {onOpenAbout && (
        <Row
          icon="info"
          label={HE.about.openBtn}
          onClick={leaveTo(onOpenAbout)}
          end={<Icon name="chevron-left" size={22} />}
        />
      )}
      <Row icon="logout" label={HE.account.signOutBtn} onClick={leaveTo(onSignOut)} />
    </Drawer>
  );
}

/** How this phone can put the app on its home screen, if it can and has not yet */
function readInstall(): 'prompt' | 'ios' | null {
  if (isRunningStandalone()) return null;
  if (getDeferredInstallPrompt() !== null) return 'prompt';
  return isIosSafariDevice() ? 'ios' : null;
}
