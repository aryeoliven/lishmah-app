import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';
import { AccountDrawer, type AccountDrawerProps } from './AccountDrawer';
import { BrandLogo } from './BrandLogo';
import { MemberAvatar } from './MemberAvatar';
import { Button, Icon, Kicker, Modal } from './ui';

interface TopStatsBarProps extends Omit<AccountDrawerProps, 'onClose' | 'displayName'> {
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
  ...account
}: TopStatsBarProps) {
  const [open, setOpen] = useState<'streak' | 'pearls' | 'account' | null>(null);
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
        <button
          type="button"
          onClick={() => show('streak')}
          aria-label={`${HE.stats.streakAria}: ${streak}`}
          className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 px-2 text-20 leading-none"
        >
          <Icon name="flame" size={22} />
          {streak}
        </button>
        <button
          ref={pearlCounterRef}
          type="button"
          onClick={() => show('pearls')}
          aria-label={`${HE.stats.pearlsAria}: ${pearls}`}
          className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 px-2 text-20 leading-none"
        >
          <Icon name="gem" size={24} />
          <span key={impactNonce} className={impactNonce > 0 ? 'animate-pop' : ''}>
            {pearls}
          </span>
        </button>
        <button
          type="button"
          onClick={() => show('account')}
          aria-label={HE.account.buttonAria}
          aria-haspopup="dialog"
          className="flex h-11 w-11 items-center justify-center rounded-full"
        >
          <MemberAvatar displayName={name} avatarUrl={account.avatarUrl} size={36} />
        </button>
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
          {account.onOpenInvite && (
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
        <AccountDrawer {...account} displayName={name} onClose={() => setOpen(null)} />
      )}
    </header>
  );
}
