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

  const [target, setTarget] = useState<'group' | 'app'>('group');
  const [copied, setCopied] = useState(false);
  // The link is shown for manual copying when the browser blocks the clipboard
  const [copyBlocked, setCopyBlocked] = useState(false);

  const toGroup = Boolean(chavura) && target === 'group';
  const link =
    chavura && toGroup
      ? buildChavuraJoinUrl(chavura.inviteCode, userId)
      : buildAppInviteUrl(userId);
  const whatsappHref =
    chavura && toGroup
      ? buildGroupInviteHref(chavura, userId)
      : buildAppInviteHref(userId);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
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

  const handleShare = () => {
    playClick();
    void logInviteShare(userId, toGroup ? 'group' : 'app');
  };

  const handleCopy = async () => {
    handleShare();
    try {
      await navigator.clipboard.writeText(link);
      setCopyBlocked(false);
      setCopied(true);
    } catch {
      setCopyBlocked(true);
    }
  };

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
        <p className="mt-1 text-[1rem] leading-normal text-kviyus-muted">
          {HE.invite.body}
        </p>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[1.0625rem] font-medium leading-snug text-kviyus-fg">
          <img
            src="/illustrations/gem.png"
            alt=""
            aria-hidden="true"
            className="w-7 h-7 shrink-0 object-contain gem-subtle-glow"
          />
          <span>{HE.invite.reward(pearls)}</span>
        </p>

        {/* Invisible while the group is loading, so nothing jumps */}
        <div
          className={`mt-6 w-full flex flex-col ${
            chavura === undefined ? 'invisible' : ''
          }`}
        >
          {chavura && (
            <div
              role="group"
              aria-label={HE.invite.targetLabel}
              className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-kviyus-sky p-1"
            >
              {(['group', 'app'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={target === option}
                  onClick={() => {
                    playClick();
                    setTarget(option);
                    setCopied(false);
                    setCopyBlocked(false);
                  }}
                  className={`min-h-[44px] rounded-xl text-[0.9375rem] text-kviyus-fg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40 ${
                    target === option
                      ? 'bg-kviyus-surface font-medium shadow-sm'
                      : 'font-normal'
                  }`}
                >
                  {HE.invite.targets[option]}
                </button>
              ))}
            </div>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleShare}
            className="glow-button w-full"
          >
            <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{HE.invite.whatsappBtn}</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="mt-1 -mb-2 self-center min-h-[44px] px-4 rounded-2xl flex items-center justify-center gap-2 text-[1rem] font-medium text-kviyus-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
          >
            {copied ? (
              <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            ) : (
              <Copy className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            )}
            <span aria-live="polite">
              {copied ? HE.invite.copiedBtn : HE.invite.copyLinkBtn}
            </span>
          </button>

          {copyBlocked && (
            <div
              role="alert"
              className="mt-3 text-[0.8125rem] leading-snug text-kviyus-fg"
            >
              <p>{HE.invite.copyFailed}</p>
              <p dir="ltr" className="mt-1 select-all break-all">
                {link}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
