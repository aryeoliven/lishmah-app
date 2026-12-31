import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import {
  getInstallWay,
  subscribePwaInstall,
  triggerNativeInstallPrompt,
} from '../utils/pwaInstall';
import {
  isMusicEnabled,
  isSfxEnabled,
  playClick,
  subscribeMusicEnabled,
  subscribeSfxEnabled,
  toggleMusicEnabled,
  toggleSfxEnabled,
} from '../utils/sound';
import { GuestAvatar, MemberAvatar } from './MemberAvatar';
import { Button, CardButton, Drawer, Icon, Row, ToggleRow } from './ui';

export interface AccountDrawerProps {
  displayName: string;
  avatarUrl?: string | null;
  isLocalMode: boolean;
  onOpenAdmin?: () => void;
  onOpenFeedback?: () => void;
  onOpenAbout?: () => void;
  onOpenInvite?: () => void;
  /** The steps for adding the app to the home screen, when the browser does not ask by itself */
  onOpenInstallGuide: () => void;
  onOpenReminders?: () => void;
  /** Under the row of the notifications: when they come, or that they are off */
  reminderNote?: string;
  /** Pearls for each friend who joins */
  invitePearls: number;
  /** Only with an account: changing the name and the photo */
  onOpenUserSettings?: () => void;
  onSignOut: () => void;
  /** Only without an account: a button to sign in, in place of the name and the photo */
  onSignIn?: () => void;
  onClose: () => void;
}

/** The main menu: who I am, adding the app to the home screen, sounds, and everything about the app */
export function AccountDrawer({
  displayName,
  avatarUrl,
  isLocalMode,
  onOpenAdmin,
  onOpenFeedback,
  onOpenAbout,
  onOpenInvite,
  onOpenInstallGuide,
  onOpenReminders,
  reminderNote,
  invitePearls,
  onOpenUserSettings,
  onSignOut,
  onSignIn,
  onClose,
}: AccountDrawerProps) {
  const [music, setMusic] = useState(isMusicEnabled);
  const [sfx, setSfx] = useState(isSfxEnabled);
  const [install, setInstall] = useState(getInstallWay);

  useEffect(() => {
    const stops = [
      subscribeMusicEnabled(setMusic),
      subscribeSfxEnabled(setSfx),
      subscribePwaInstall(() => setInstall(getInstallWay())),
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

  return (
    <Drawer onClose={close} label={HE.account.buttonAria}>
      {onSignIn ? (
        <div className="mb-4 flex items-center gap-3.5">
          <GuestAvatar size={60} />
          <div className="min-w-0 flex-1">
            <h2 className="text-24 leading-tight">{HE.guest.menuTitle}</h2>
            <p className="mt-1 text-15 text-ink-soft">{HE.guest.menuNote}</p>
          </div>
          <div className="shrink-0">
            <Button onClick={leaveTo(onSignIn)}>{HE.guest.signInBtn}</Button>
          </div>
        </div>
      ) : (
      <div className="mb-4 flex items-center gap-3.5">
        <MemberAvatar displayName={displayName} avatarUrl={avatarUrl} size={60} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-24 leading-tight">{displayName}</h2>
          {isLocalMode && <p className="text-15 text-ink-soft">{HE.account.localModeTag}</p>}
        </div>
      </div>
      )}

      {/* One banner only: inviting friends is also in the pearls window, so it waits its turn */}
      {install && (
        <CardButton
          tone="blue"
          className="mb-3.5 mt-1"
          onClick={() => {
            if (install === 'guide') {
              leaveTo(onOpenInstallGuide)();
              return;
            }
            playClick();
            void triggerNativeInstallPrompt().then((accepted) => accepted && onClose());
          }}
        >
          <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-card" />
          <span className="flex-1">
            <span className="block text-22">{HE.install.bannerTitle}</span>
            <span className="mt-1 block text-16 leading-snug">{HE.install.bannerBody}</span>
          </span>
          <Icon name="chevron-left" size={22} />
        </CardButton>
      )}
      {!install && onOpenInvite && (
        <CardButton tone="blue" className="mb-3.5 mt-1" onClick={leaveTo(onOpenInvite)}>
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
        </CardButton>
      )}

      {onOpenUserSettings && (
        <Row
          icon="person"
          label={HE.account.settingsTitle}
          onClick={leaveTo(onOpenUserSettings)}
          end={<Icon name="chevron-left" size={22} />}
        />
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
      {onOpenReminders && (
        <Row
          icon="bell"
          label={HE.reminders.menuLabel}
          note={reminderNote}
          onClick={leaveTo(onOpenReminders)}
          end={<Icon name="chevron-left" size={22} />}
        />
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
      {!onSignIn && (
        <Row icon="logout" label={HE.account.signOutBtn} onClick={leaveTo(onSignOut)} />
      )}
    </Drawer>
  );
}
