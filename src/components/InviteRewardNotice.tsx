import { useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import {
  claimInviteRewards,
  type InviteRewards,
} from '../services/inviteService';
import { playClick, playShkoyachPopupChime } from '../utils/sound';
import { Character, Toast } from './ui';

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
    <Toast
      onClose={() => {
        playClick();
        setRewards(null);
      }}
      start={<Character name="gem" width={40} className="-my-1" />}
    >
      <span className="block text-18 leading-snug">{HE.invite.joinedNotice(rewards.names)}</span>
      <span className="text-ink-soft">{HE.invite.joinedPearls(rewards.pearls)}</span>
    </Toast>
  );
}
