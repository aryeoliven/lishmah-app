import { useId } from 'react';

interface ShabbatTreasureChestProps {
  unlocked: boolean;
  readyToClaim?: boolean;
  className?: string;
}

/**
 * Custom vector SVG Shabbat Treasure Chest (deep royal indigo & warm gold trim
 * with a glowing keyhole), designed to sit nestled directly inside summit clouds.
 * - Locked: closed domed chest with subtle golden rim light & glowing keyhole.
 * - Ready to claim: closed chest pulsing with glowing golden beacon & subtle floating light rays.
 * - Unlocked: open lid radiating warm golden light rays upward through the clouds.
 */
export function ShabbatTreasureChest({
  unlocked,
  readyToClaim = false,
  className = '',
}: ShabbatTreasureChestProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      width="136"
      height="112"
      viewBox="0 0 136 112"
      fill="none"
      aria-hidden="true"
      className={`select-none ${className}`}
    >
      <defs>
        <linearGradient
          id={`chest-body-${uid}`}
          x1="28"
          y1="52"
          x2="108"
          y2="98"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-chest-indigo-mid)" />
          <stop offset="55%" stopColor="var(--color-chest-indigo)" />
          <stop offset="100%" stopColor="var(--color-chest-shadow)" />
        </linearGradient>

        <linearGradient
          id={`chest-lid-${uid}`}
          x1="28"
          y1="26"
          x2="108"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-chest-indigo-light)" />
          <stop offset="60%" stopColor="var(--color-chest-indigo-mid)" />
          <stop offset="100%" stopColor="var(--color-chest-indigo)" />
        </linearGradient>

        <linearGradient
          id={`gold-trim-${uid}`}
          x1="24"
          y1="24"
          x2="112"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-gold-light)" />
          <stop offset="45%" stopColor="var(--color-gold-bright)" />
          <stop offset="100%" stopColor="var(--color-gold-lip)" />
        </linearGradient>

        <radialGradient
          id={`keyhole-glow-${uid}`}
          cx="50%"
          cy="50%"
          r="50%"
        >
          <stop offset="0%" stopColor="var(--color-pearl-highlight)" />
          <stop offset="45%" stopColor="var(--color-gold-bright)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
        </radialGradient>

        <linearGradient
          id={`ray-grad-${uid}`}
          x1="68"
          y1="54"
          x2="68"
          y2="2"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--color-gold-bright)" stopOpacity="0.85" />
          <stop offset="55%" stopColor="var(--color-gold-light)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--color-gold-light)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Upward Radiating Golden Light Rays when Unlocked or Subtle Floating Rays when Ready to Claim */}
      {unlocked && (
        <g>
          <polygon points="64,54 54,4 66,4" fill={`url(#ray-grad-${uid})`} />
          <polygon points="68,54 68,2 81,4" fill={`url(#ray-grad-${uid})`} />
          <polygon points="58,54 30,12 44,7" fill={`url(#ray-grad-${uid})`} />
          <polygon points="78,54 92,7 106,12" fill={`url(#ray-grad-${uid})`} />
          <polygon points="52,55 12,28 22,19" fill={`url(#ray-grad-${uid})`} opacity="0.7" />
          <polygon points="84,55 114,19 124,28" fill={`url(#ray-grad-${uid})`} opacity="0.7" />
        </g>
      )}

      {!unlocked && readyToClaim && (
        <g opacity="0.78">
          <polygon points="65,42 58,8 67,8" fill={`url(#ray-grad-${uid})`} />
          <polygon points="71,42 70,6 79,8" fill={`url(#ray-grad-${uid})`} />
          <polygon points="55,44 36,16 46,12" fill={`url(#ray-grad-${uid})`} opacity="0.75" />
          <polygon points="81,44 90,12 100,16" fill={`url(#ray-grad-${uid})`} opacity="0.75" />
        </g>
      )}

      {/* Subtle Ambient Golden Rim Halo behind Chest */}
      <ellipse
        cx="68"
        cy="64"
        rx={unlocked || readyToClaim ? '56' : '46'}
        ry={unlocked || readyToClaim ? '38' : '28'}
        fill={`url(#keyhole-glow-${uid})`}
        opacity={unlocked ? '0.72' : readyToClaim ? '0.68' : '0.32'}
      />

      {unlocked ? (
        /* OPEN ARCHED LID (Tilted Back) + Glowing Treasure Interior */
        <g>
          {/* Open Back Lid Shell */}
          <path
            d="M31 46C31 30 45 20 68 20C91 20 105 30 105 46H31Z"
            fill={`url(#chest-lid-${uid})`}
            stroke={`url(#gold-trim-${uid})`}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Inner Lid Golden Rim */}
          <path
            d="M33 46H103L99 54H37L33 46Z"
            fill="var(--color-chest-shadow)"
            stroke={`url(#gold-trim-${uid})`}
            strokeWidth="2"
          />
          {/* Luminous Golden Treasure Glow Inside Open Chest */}
          <ellipse
            cx="68"
            cy="55"
            rx="31"
            ry="8"
            fill="var(--color-gold-light)"
          />
          <circle cx="55" cy="54" r="5.5" fill="var(--color-gold-bright)" />
          <circle cx="68" cy="52.5" r="6.5" fill="var(--color-pearl-highlight)" opacity="0.92" />
          <circle cx="81" cy="54" r="5.5" fill="var(--color-gold-bright)" />
        </g>
      ) : (
        /* CLOSED ARCHED DOMED LID with Royal Indigo Panels & Gold Straps */
        <g>
          <path
            d="M28 56C28 36.5 41.5 27 68 27C94.5 27 108 36.5 108 56H28Z"
            fill={`url(#chest-lid-${uid})`}
            stroke={`url(#gold-trim-${uid})`}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Lid Top Specular Rim Highlight */}
          <path
            d="M39 36C47 31.5 57 30 68 30C79 30 89 31.5 97 36"
            stroke="var(--color-gold-light)"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Left & Right Vertical Gold Lid Straps */}
          <path
            d="M45 30.5V56"
            stroke={`url(#gold-trim-${uid})`}
            strokeWidth="4.5"
          />
          <path
            d="M91 30.5V56"
            stroke={`url(#gold-trim-${uid})`}
            strokeWidth="4.5"
          />
        </g>
      )}

      {/* LOWER CHEST BODY (Royal Indigo + Warm Gold Trim) */}
      <rect
        x="28"
        y="55"
        width="80"
        height="40"
        rx="7"
        fill={`url(#chest-body-${uid})`}
        stroke={`url(#gold-trim-${uid})`}
        strokeWidth="3"
      />

      {/* Horizontal Mid Gold Band */}
      <rect
        x="27"
        y="53.5"
        width="82"
        height="5"
        rx="2.5"
        fill={`url(#gold-trim-${uid})`}
      />

      {/* Vertical Gold Body Straps */}
      <rect
        x="42.75"
        y="56"
        width="4.5"
        height="38"
        fill={`url(#gold-trim-${uid})`}
      />
      <rect
        x="88.75"
        y="56"
        width="4.5"
        height="38"
        fill={`url(#gold-trim-${uid})`}
      />

      {/* Gold Corner Rivets */}
      <circle cx="34" cy="63" r="2" fill="var(--color-gold-light)" />
      <circle cx="102" cy="63" r="2" fill="var(--color-gold-light)" />
      <circle cx="34" cy="88" r="2" fill="var(--color-gold-bright)" />
      <circle cx="102" cy="88" r="2" fill="var(--color-gold-bright)" />

      {/* Central Golden Lock Escutcheon Plate */}
      <path
        d="M59 52H77V67C77 72.5 72.9 76.5 68 78C63.1 76.5 59 72.5 59 67V52Z"
        fill={`url(#gold-trim-${uid})`}
        stroke="var(--color-pearl-rim)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Glowing Keyhole Halo + Keyhole Cutout */}
      <circle
        cx="68"
        cy="64"
        r="13"
        fill={`url(#keyhole-glow-${uid})`}
        opacity={unlocked ? '0.95' : '0.75'}
      />
      <circle
        cx="68"
        cy="61.8"
        r="2.8"
        fill={unlocked ? 'var(--color-pearl-highlight)' : 'var(--color-chest-shadow)'}
      />
      <polygon
        points="66.6,63.5 69.4,63.5 70.4,70.5 65.6,70.5"
        fill={unlocked ? 'var(--color-pearl-highlight)' : 'var(--color-chest-shadow)'}
      />
      {!unlocked && (
        <circle
          cx="68"
          cy="61.8"
          r="1.3"
          fill="var(--color-gold-light)"
          opacity="0.95"
        />
      )}
    </svg>
  );
}

/**
 * Sleek geometric sealed emblem/badge replacing a plain checkmark on completed tiles.
 */
export function SealedTileEmblem({
  className = 'w-5 h-5',
  goldAccent = false,
}: {
  className?: string;
  goldAccent?: boolean;
}) {
  const fillCol = goldAccent
    ? 'var(--color-gold-bright)'
    : 'var(--color-surface-card)';
  const strokeCol = goldAccent
    ? 'var(--color-gold-light)'
    : 'var(--color-surface-card)';
  const checkCol = goldAccent
    ? 'var(--color-pearl-top)'
    : 'var(--color-surface-card)';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Outer Geometric Octagonal Seal */}
      <polygon
        points="12,1.8 19.2,4.8 22.2,12 19.2,19.2 12,22.2 4.8,19.2 1.8,12 4.8,4.8"
        fill={fillCol}
        fillOpacity={goldAccent ? '0.26' : '0.2'}
        stroke={strokeCol}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Crisp Inner Sealed Crest Mark */}
      <path
        d="M8.3 12.3L10.9 14.9L15.9 9.5"
        stroke={checkCol}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
