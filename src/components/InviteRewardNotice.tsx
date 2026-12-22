import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import {
  claimInviteRewards,
  type InviteRewards,
} from '../services/inviteService';
import { playClick, playShkoyachPopupChime } from '../utils/sound';

const VISIBLE_MS = 6000;

interface InviteRewardNoticeProps {
  getKnownPearls: () => number;
  onRewards: (balance: number) => void;
}

/**
 * Collects the pearls of friends who joined through this user's invite, when
 * the home screen opens or comes back to the front, and says who joined.
 */
export function InviteRewardNotice({
  getKnownPearls,
  onRewards,
}: InviteRewardNoticeProps) {
  const [rewards, setRewards] = useState<InviteRewards | null>(null);
  const claimingRef = useRef(false);

  useEffect(() => {
    const claim = async () => {
      if (document.visibilityState !== 'visible' || claimingRef.current) return;
      claimingRef.current = true;
      const result = await claimInviteRewards(getKnownPearls());
      claimingRef.current = false;
      if (!result) return;
      // Even if the user has just left the home screen: it is already claimed
      onRewards(result.balance);
      setRewards(result);
      playShkoyachPopupChime();
    };
    const onVisible = () => void claim();
    onVisible();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [getKnownPearls, onRewards]);

  useEffect(() => {
    if (!rewards) return;
    const timer = window.setTimeout(() => setRewards(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [rewards]);

  if (!rewards) return null;

  return (
    <div className="fixed inset-x-0 top-[72px] z-[60] flex justify-center px-4 pointer-events-none">
      <button
        type="button"
        onClick={() => {
          playClick();
          setRewards(null);
        }}
        aria-label={HE.invite.dismissAria}
        className="pointer-events-auto max-w-[360px] kviyus-shkoyach-popup-card px-4 py-3 flex items-center gap-3 text-start animate-shkoyach-balloon-in focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
      >
        <img
          src="/illustrations/cloud-gems.png"
          alt=""
          aria-hidden="true"
          className="w-14 h-14 object-contain shrink-0"
        />
        <span role="status" className="flex flex-col min-w-0 text-kviyus-fg">
          <span className="font-medium text-[1rem] leading-snug">
            {HE.invite.joinedNotice(rewards.names)}
          </span>
          <span className="text-sm text-kviyus-muted">
            {HE.invite.joinedPearls(rewards.pearls)}
          </span>
        </span>
      </button>
    </div>
  );
}
