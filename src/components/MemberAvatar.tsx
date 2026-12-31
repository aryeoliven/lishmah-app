import { useEffect, useState } from 'react';
import { Icon } from './ui';

interface MemberAvatarProps {
  displayName: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}

function extractInitial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?';
}

/** A photo, or the first letter of the name. The name itself is always next to it. */
export function MemberAvatar({
  displayName,
  avatarUrl,
  size = 44,
  className = '',
}: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-line leading-none text-ink ${
        size >= 60 ? 'text-24' : size >= 40 ? 'text-20' : 'text-17'
      } ${className}`}
    >
      {avatarUrl && !imgFailed ? (
        <img
          src={avatarUrl}
          alt=""
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        extractInitial(displayName)
      )}
    </span>
  );
}

/** In place of a photo, for whoever has no account */
export function GuestAvatar({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-line text-ink"
    >
      <Icon name="person" size={size >= 60 ? 26 : 20} />
    </span>
  );
}
