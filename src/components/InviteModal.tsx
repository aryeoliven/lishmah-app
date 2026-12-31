import { useEffect, useState } from 'react';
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
import { Chip, Icon, LinkButton, Modal } from './ui';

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
    fetchMyChavuraMembership(userId)
      .then((membership) => {
        if (!cancelled) setChavura(membership?.chavura ?? null);
      })
      .catch((err) => console.error(err)); // The invite to the app still works
    return () => {
      cancelled = true;
    };
  }, [userId]);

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
    <Modal onClose={handleClose} label={HE.invite.title} character="pair" characterWidth={230}>
      <h2 className="text-balance text-30">{HE.invite.title}</h2>
      <p className="mt-2.5 text-20">{HE.invite.body}</p>
      <p className="mt-3.5 flex items-center justify-center gap-2 text-18">
        <Icon name="gem" size={22} />
        <span>{HE.invite.reward(pearls)}</span>
      </p>

      {/* Invisible while the group is loading, so nothing jumps */}
      <div className={`mt-5 ${chavura === undefined ? 'invisible' : ''}`}>
        {chavura && (
          <div
            role="group"
            aria-label={HE.invite.targetLabel}
            className="mb-5 flex justify-center gap-2"
          >
            {(['group', 'app'] as const).map((option) => (
              <Chip
                key={option}
                selected={target === option}
                onClick={() => {
                  playClick();
                  setTarget(option);
                  setCopied(false);
                  setCopyBlocked(false);
                }}
              >
                {HE.invite.targets[option]}
              </Chip>
            ))}
          </div>
        )}

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleShare}
          className="blue-grain flex h-12 w-full items-center justify-center gap-2 rounded-control px-4 text-16 leading-none"
        >
          <Icon name="message" size={22} />
          {HE.invite.whatsappBtn}
        </a>

        <LinkButton
          icon={copied ? 'check' : 'copy'}
          className="-mb-2 mt-2"
          onClick={() => void handleCopy()}
        >
          <span aria-live="polite">
            {copied ? HE.invite.copiedBtn : HE.invite.copyLinkBtn}
          </span>
        </LinkButton>

        {copyBlocked && (
          <div role="alert" className="mt-3 text-16">
            <p>{HE.invite.copyFailed}</p>
            <p dir="ltr" className="mt-1 select-all break-all">
              {link}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
