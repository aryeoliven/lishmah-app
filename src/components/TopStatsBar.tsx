import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';
import { AccountDrawer, type AccountDrawerProps } from './AccountDrawer';
import { InstallGuide } from './InstallGuide';
import { GuestAvatar, MemberAvatar } from './MemberAvatar';
import { BrandLogo, Button, IconButton, Kicker, Modal, StatButton } from './ui';

interface TopStatsBarProps extends Omit<AccountDrawerProps, 'onClose' | 'displayName' | 'onOpenInstallGuide'> {
  streak: number;
  longestStreak: number;
  studiedToday: boolean;
  pearls: number;
  displayName?: string;
  pearlCounterRef: RefObject<HTMLButtonElement>;
  /** Grows with every pearl that lands on the counter */
  impactNonce: number;
  /** Changes whenever the user moves to another screen: closes whatever is open here */
  closeSignal: number;
  /** Tapping the logo takes the user home */
  onBrandClick: () => void;
  /** Without an account the pearls are not kept yet, and tapping them says so */
  onKeepPearls?: () => void;
}

export function TopStatsBar({
  streak,
  longestStreak,
  studiedToday,
  pearls,
  displayName,
  pearlCounterRef,
  impactNonce,
  closeSignal,
  onBrandClick,
  onKeepPearls,
  ...account
}: TopStatsBarProps) {
  const [open, setOpen] = useState<'streak' | 'pearls' | 'account' | 'install' | null>(null);
  const name = displayName?.trim() || HE.account.defaultReaderName;

  useEffect(() => setOpen(null), [closeSignal]);

  const show = (target: 'streak' | 'pearls' | 'account') => {
    playClick();
    setOpen(target);
  };
  const close = () => {
    playClick();
    setOpen(null);
  };

  return (
    <header data-app-header className="pt-safe-2 relative z-30 flex items-center justify-between px-3.5">
      <BrandLogo
        onClick={() => {
          playClick();
          onBrandClick();
        }}
      />

      <div className="flex items-center">
        <StatButton
          icon="flame"
          label={`${HE.stats.streakAria}: ${streak}`}
          onClick={() => show('streak')}
        >
          {streak}
        </StatButton>
        <StatButton
          ref={pearlCounterRef}
          icon="gem"
          iconSize={24}
          label={`${HE.stats.pearlsAria}: ${pearls}`}
          onClick={() => {
            if (pearls === 0 || !onKeepPearls) return show('pearls');
            playClick();
            onKeepPearls();
          }}
        >
          <span key={impactNonce} className={impactNonce > 0 ? 'animate-pop' : ''}>
            {pearls}
          </span>
        </StatButton>
        <IconButton
          label={HE.account.buttonAria}
          aria-haspopup="dialog"
          onClick={() => show('account')}
        >
          {account.onSignIn ? (
            <GuestAvatar size={36} />
          ) : (
            <MemberAvatar displayName={name} avatarUrl={account.avatarUrl} size={36} />
          )}
        </IconButton>
      </div>

      {open === 'streak' && (
        <Modal onClose={close} label={HE.stats.streakTitle} character="torch" characterWidth={150}>
          <Kicker as="p">{HE.stats.streakTitle}</Kicker>
          <h2 className="mt-4 text-30">{HE.stats.currentStreakLine(streak)}</h2>
          <p className="mt-3 text-20">
            {studiedToday ? HE.stats.streakStudiedToday : HE.stats.streakPopoverDesc}
          </p>
          {longestStreak > streak && (
            <p className="mt-2 text-16 text-ink-soft">
              {HE.stats.longestStreakBadge(longestStreak)}
            </p>
          )}
          <Button className="mt-6" onClick={close}>
            {HE.stats.continueBtn}
          </Button>
        </Modal>
      )}

      {open === 'pearls' && (
        <Modal onClose={close} label={HE.stats.pearlsAria} character="juggler" characterWidth={180}>
          <h2 className="text-30">{HE.stats.pearlsPopoverTitle(pearls)}</h2>
          <p className="mt-3 text-20">{HE.stats.pearlsPopoverDesc}</p>
          {account.onOpenInvite && !account.onSignIn && (
            <Button
              icon="gem"
              className="mt-6"
              onClick={() => {
                close();
                account.onOpenInvite?.();
              }}
            >
              {HE.invite.openBtn(account.invitePearls)}
            </Button>
          )}
        </Modal>
      )}

      {open === 'account' && (
        <AccountDrawer
          {...account}
          displayName={name}
          onOpenInstallGuide={() => setOpen('install')}
          onClose={() => setOpen(null)}
        />
      )}

      {open === 'install' && <InstallGuide isGuest={Boolean(account.onSignIn)} onClose={close} />}
    </header>
  );
}
