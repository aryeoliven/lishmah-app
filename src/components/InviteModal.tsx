import { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, X } from 'lucide-react';
import { HE } from '../i18n/he';
import { fetchMyChavuraMembership } from '../services/chavuraService';
import {
  buildAppInviteHref,
  buildGroupInviteHref,
  logInviteShare,
} from '../services/inviteService';
import type { ChavuraInfo } from '../types';
import { buildAppInviteUrl, buildChavuraJoinUrl } from '../utils/appUrl';
import { playClick } from '../utils/sound';

interface InviteModalProps {
  userId: string;
  /** Pearls for each friend who joins */
  pearls: number;
  onClose: () => void;
}

export function InviteModal({ userId, pearls, onClose }: InviteModalProps) {
  // undefined while loading, null for a user without a group
  const [chavura, setChavura] = useState<ChavuraInfo | null | undefined>();

  const [copied, setCopied] = useState<'group' | 'app' | null>(null);
  // Shown for manual copying when the browser blocks the clipboard
  const [blockedLink, setBlockedLink] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    let cancelled = false;
    void fetchMyChavuraMembership(userId).then((membership) => {
      if (!cancelled) setChavura(membership?.chavura ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleClose = () => {
    playClick();
    onClose();
  };

  const handleShare = (target: 'group' | 'app') => {
    playClick();
    void logInviteShare(userId, target);
  };

  const handleCopy = async (target: 'group' | 'app', link: string) => {
    handleShare(target);
    try {
      await navigator.clipboard.writeText(link);
      setBlockedLink(null);
      setCopied(target);
    } catch {
      setBlockedLink(link);
    }
  };

  const copyOptions: { target: 'group' | 'app'; label: string; link: string }[] =
    chavura
      ? [
          {
            target: 'group',
            label: HE.invite.copyGroupLinkBtn,
            link: buildChavuraJoinUrl(chavura.inviteCode, userId),
          },
          {
            target: 'app',
            label: HE.invite.copyAppLinkBtn,
            link: buildAppInviteUrl(userId),
          },
        ]
      : [
          {
            target: 'app',
            label: HE.invite.copyLinkBtn,
            link: buildAppInviteUrl(userId),
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 py-5 overflow-y-auto animate-modal-scrim-in"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[342px] kviyus-modal-card px-6 pb-6 mt-[72px] flex flex-col items-center text-center animate-card-spring-enter"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label={HE.invite.closeBtn}
          className="absolute z-10 top-2.5 end-2.5 w-11 h-11 rounded-full bg-kviyus-bg text-kviyus-muted hover:text-kviyus-fg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <img
          src="/illustrations/cloud-gems.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="-mt-[92px] -mb-6 w-[240px] max-w-[92%] h-auto object-contain select-none pointer-events-none animate-parasha-chest-float"
        />

        <h2
          id="invite-title"
          className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg"
        >
          {HE.invite.title}
        </h2>
        <p className="mt-2 text-[1rem] leading-normal text-kviyus-muted">
          {HE.invite.body}
        </p>

        <p className="mt-4 w-full rounded-2xl bg-kviyus-bg px-3 py-3 flex items-center justify-center gap-2 text-[1rem] font-medium leading-snug text-kviyus-fg">
          <img
            src="/illustrations/gem.png"
            alt=""
            aria-hidden="true"
            className="w-7 h-7 shrink-0 object-contain gem-subtle-glow"
          />
          <span>{HE.invite.reward(pearls)}</span>
        </p>

        {/* Keeps its height while the group is loading */}
        <div className="mt-4 w-full min-h-[54px] flex flex-col gap-2.5">
          {chavura && (
            <a
              href={buildGroupInviteHref(chavura, userId)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleShare('group')}
              className="glow-button w-full !px-4"
            >
              <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">
                {HE.invite.groupBtn(chavura.name)}
              </span>
            </a>
          )}
          {chavura !== undefined && (
            <a
              href={buildAppInviteHref(userId)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleShare('app')}
              className={
                chavura
                  ? 'w-full min-h-[48px] px-4 rounded-2xl bg-kviyus-bg border border-kviyus-sky flex items-center justify-center gap-2 text-[1rem] font-medium text-kviyus-fg hover:bg-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40'
                  : 'glow-button w-full'
              }
            >
              <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>
                {chavura ? HE.invite.appBtn : HE.invite.appOnlyBtn}
              </span>
            </a>
          )}
        </div>
        <p className="mt-3 text-[0.8125rem] leading-snug text-kviyus-muted">
          {HE.invite.whatsappNote}
        </p>

        {chavura !== undefined && (
          <div className="mt-4 w-full pt-4 border-t border-kviyus-sky">
            <p className="text-[0.8125rem] leading-snug text-kviyus-muted">
              {HE.invite.copyTitle}
            </p>
            <div className="mt-2 flex gap-2">
              {copyOptions.map(({ target, label, link }) => {
                const isCopied = copied === target;
                const Icon = isCopied ? Check : Copy;
                return (
                  <button
                    key={target}
                    type="button"
                    onClick={() => void handleCopy(target, link)}
                    className="flex-1 min-h-[44px] px-2 rounded-2xl bg-kviyus-bg border border-kviyus-sky flex items-center justify-center gap-1.5 text-sm font-medium text-kviyus-fg hover:bg-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span aria-live="polite">
                      {isCopied ? HE.invite.copiedBtn : label}
                    </span>
                  </button>
                );
              })}
            </div>
            {blockedLink && (
              <div role="alert" className="mt-2 text-[0.8125rem] text-kviyus-fg">
                <p>{HE.invite.copyFailed}</p>
                <p dir="ltr" className="mt-1 select-all break-all">
                  {blockedLink}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
