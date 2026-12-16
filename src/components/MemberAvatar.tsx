import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

interface MemberAvatarProps {
  userId?: string;
  displayName: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  isStudyingLive?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, { box: string; text: string; dot: string }> = {
  xs: {
    box: 'w-7 h-7 text-xs',
    text: 'text-[11px]',
    dot: 'w-2.5 h-2.5 -bottom-0.5 -end-0.5',
  },
  sm: {
    box: 'w-9 h-9 text-sm',
    text: 'text-xs',
    dot: 'w-3 h-3 -bottom-0.5 -end-0.5',
  },
  md: {
    box: 'w-10 h-10 text-base',
    text: 'text-sm',
    dot: 'w-3.5 h-3.5 -bottom-0.5 -end-0.5',
  },
  lg: {
    box: 'w-12 h-12 text-lg',
    text: 'text-base',
    dot: 'w-3.5 h-3.5 bottom-0 end-0',
  },
};

const HUE_CLASSES = [
  'avatar-hue-0',
  'avatar-hue-1',
  'avatar-hue-2',
  'avatar-hue-3',
  'avatar-hue-4',
  'avatar-hue-5',
] as const;

function computeHueClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return HUE_CLASSES[hash % HUE_CLASSES.length];
}

function extractInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  return Array.from(trimmed)[0]?.toUpperCase() ?? '?';
}

export function MemberAvatar({
  userId,
  displayName,
  avatarUrl,
  size = 'md',
  isStudyingLive = false,
  className = '',
}: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showLiveTooltip, setShowLiveTooltip] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    if (!showLiveTooltip) return;
    const t = window.setTimeout(() => {
      setShowLiveTooltip(false);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [showLiveTooltip]);

  const dims = SIZE_CLASSES[size];
  const hueClass = computeHueClass(userId || displayName);
  const initial = extractInitial(displayName);
  const showPhoto = Boolean(avatarUrl && !imgFailed);

  const coreCircle = (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center shrink-0 select-none font-medium ${
        dims.box
      } ${
        showPhoto
          ? 'bg-kviyus-surface border border-white/85 shadow-sm'
          : hueClass
      }`}
    >
      {showPhoto ? (
        <img
          src={avatarUrl ?? undefined}
          alt={displayName}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={`${dims.text} leading-none`}>{initial}</span>
      )}
    </div>
  );

  if (!isStudyingLive) {
    return <div className={`relative inline-flex shrink-0 ${className}`}>{coreCircle}</div>;
  }

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          playClick();
          setShowLiveTooltip((v) => !v);
        }}
        aria-label={HE.chavura.studyingNowTooltip}
        className="relative inline-flex focus:outline-none"
      >
        {coreCircle}

        {/* Quiet Pulsing Emerald Live Studying Dot */}
        <span
          aria-hidden="true"
          className={`absolute ${dims.dot} flex items-center justify-center`}
        >
          <span className="absolute inset-0 rounded-full bg-success animate-live-ping" />
          <span className="relative w-full h-full rounded-full bg-success border-2 border-surface" />
        </span>
      </button>

      {showLiveTooltip && (
        <span className="absolute -top-7 start-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-kviyus-fg text-kviyus-surface text-[10px] font-medium whitespace-nowrap shadow-soft-card pointer-events-none animate-stamp-pop">
          {HE.chavura.studyingNowTooltip}
        </span>
      )}
    </div>
  );
}
