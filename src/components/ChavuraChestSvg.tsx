import { useId } from 'react';

export type ChavuraChestState = 'charging' | 'ready' | 'opened';

interface ChavuraChestSvgProps {
  state: ChavuraChestState;
  peeking?: boolean;
  peekNonce?: number;
  className?: string;
}

/**
 * Custom sculptural animated 3D vector SVG Treasure Chest floating in the starry night sky.
 * - Rich dark royal wood/indigo domed body with beveled panels & electric-cyan rim highlight
 * - Brushed metallic gold straps, corner brackets, rivets, and ornate lock escutcheon
 * - Warm golden ambient aura behind the chest
 * - Interactive tap-to-peek state: playful wobble + lid tilts slightly open revealing glowing
 *   pearls peeking out inside!
 */
export function ChavuraChestSvg({
  state,
  peeking = false,
  peekNonce = 0,
  className = '',
}: ChavuraChestSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isReady = state === 'ready';
  const isOpened = state === 'opened';

  const chestAnimClass = peeking
    ? 'animate-chavura-chest-peek-wobble'
    : isReady
    ? 'animate-chavura-chest-excited'
    : isOpened
    ? 'animate-parasha-chest-float'
    : 'animate-chavura-chest-idle';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Warm Golden Ambient Floating Aura */}
      <div
        className={`pointer-events-none absolute rounded-full animate-chavura-aura transition-all duration-300 ${
          peeking || isReady
            ? 'w-52 h-52'
            : isOpened
            ? 'w-44 h-44'
            : 'w-44 h-44'
        }`}
        style={{
          background:
            peeking || isReady
              ? 'radial-gradient(circle, rgba(254,240,138,0.52) 0%, rgba(251,191,36,0.28) 38%, rgba(56,189,248,0.12) 64%, transparent 78%)'
              : isOpened
              ? 'radial-gradient(circle, rgba(251,191,36,0.44) 0%, rgba(56,189,248,0.14) 50%, transparent 76%)'
              : 'radial-gradient(circle, rgba(251,191,36,0.36) 0%, rgba(245,158,11,0.16) 44%, rgba(56,189,248,0.1) 66%, transparent 78%)',
        }}
      />

      <svg
        width="172"
        height="142"
        viewBox="0 0 164 136"
        fill="none"
        className="relative z-10 overflow-visible"
      >
        <defs>
          {/* Rich Dark Royal Wood / Indigo Body */}
          <linearGradient
            id={`wood-body-${uid}`}
            x1="34"
            y1="62"
            x2="130"
            y2="114"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--color-chavura-wood-light)" />
            <stop offset="42%" stopColor="var(--color-chavura-wood-mid)" />
            <stop offset="100%" stopColor="var(--color-chavura-wood-dark)" />
          </linearGradient>

          {/* Sculpted Domed Lid */}
          <linearGradient
            id={`wood-lid-${uid}`}
            x1="82"
            y1="26"
            x2="82"
            y2="68"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4659A8" />
            <stop offset="38%" stopColor="var(--color-chavura-wood-mid)" />
            <stop offset="100%" stopColor="var(--color-chavura-wood-dark)" />
          </linearGradient>

          {/* Brushed Metallic Gold Band */}
          <linearGradient
            id={`gold-band-${uid}`}
            x1="28"
            y1="24"
            x2="136"
            y2="116"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="28%" stopColor="#FBBF24" />
            <stop offset="62%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          {/* Warm Vertical Gold Highlight */}
          <linearGradient
            id={`gold-bevel-${uid}`}
            x1="82"
            y1="56"
            x2="82"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="40%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>

          {/* Luminous Keyhole Gem Glow */}
          <radialGradient id={`gem-glow-${uid}`} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#38BDF8" />
            <stop offset="70%" stopColor="#FBBF24" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          {/* Glowing Pearl Sphere Gradient */}
          <radialGradient id={`peek-pearl-${uid}`} cx="36%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor="#FEF08A" />
            <stop offset="70%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>

          {/* Strong Golden Rays for Ready / Opened / Peek States */}
          <linearGradient
            id={`hero-ray-${uid}`}
            x1="82"
            y1="66"
            x2="82"
            y2="2"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#FBBF24" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
          </linearGradient>

          {/* Seam Inner Light */}
          <linearGradient
            id={`seam-glow-${uid}`}
            x1="34"
            y1="65"
            x2="130"
            y2="65"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#FEF08A" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Animated Chest Group */}
        <g key={peeking ? `peek-${peekNonce}` : state} className={chestAnimClass}>
          {/* Radiant Golden Light Rays (Ready, Opened, or Peeking) */}
          {(isReady || isOpened || peeking) && (
            <g opacity={isReady || peeking ? '0.96' : '0.84'}>
              <polygon
                points="77,64 64,2 81,2"
                fill={`url(#hero-ray-${uid})`}
              />
              <polygon
                points="87,64 85,2 102,4"
                fill={`url(#hero-ray-${uid})`}
              />
              <polygon
                points="68,66 30,12 49,6"
                fill={`url(#hero-ray-${uid})`}
                opacity="0.82"
              />
              <polygon
                points="96,66 115,6 134,12"
                fill={`url(#hero-ray-${uid})`}
                opacity="0.82"
              />
              <polygon
                points="60,68 10,36 22,22"
                fill={`url(#hero-ray-${uid})`}
                opacity="0.62"
              />
              <polygon
                points="104,68 142,22 154,36"
                fill={`url(#hero-ray-${uid})`}
                opacity="0.62"
              />
            </g>
          )}

          {/* PEEKING GLOWING PEARLS INSIDE CAVITY (Revealed when closed lid lifts on tap) */}
          {!isOpened && peeking && (
            <g className="animate-chavura-peek-pearls">
              {/* Warm Inner Cavity */}
              <path
                d="M36 66H128L124 56H40L36 66Z"
                fill="#131938"
              />
              {/* Warm Golden Spill */}
              <ellipse
                cx="82"
                cy="62"
                rx="40"
                ry="11"
                fill="#FEF08A"
                opacity="0.85"
              />
              {/* Peeking Glowing Pearls */}
              <circle
                cx="56"
                cy="62"
                r="6.5"
                fill={`url(#peek-pearl-${uid})`}
                stroke="#FEF9C3"
                strokeWidth="0.9"
              />
              <circle
                cx="70"
                cy="58.5"
                r="7.4"
                fill={`url(#peek-pearl-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1"
              />
              <circle
                cx="85"
                cy="57.5"
                r="7.8"
                fill={`url(#peek-pearl-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1"
              />
              <circle
                cx="100"
                cy="59.5"
                r="7"
                fill={`url(#peek-pearl-${uid})`}
                stroke="#FEF9C3"
                strokeWidth="0.9"
              />
              <circle
                cx="112"
                cy="62.5"
                r="5.8"
                fill={`url(#peek-pearl-${uid})`}
                stroke="#FEF9C3"
                strokeWidth="0.8"
              />
              {/* Iridescent cyan glint accents on center pearls */}
              <circle cx="83" cy="55" r="2.2" fill="#A5F3FC" opacity="0.92" />
              <circle cx="68" cy="56" r="1.8" fill="#FFFFFF" opacity="0.95" />
            </g>
          )}

          {/* LID SECTION */}
          {isOpened ? (
            <g>
              {/* Open Tilted Back Domed Lid */}
              <path
                d="M36 56C36 35 53 23 82 23C111 23 128 35 128 56H36Z"
                fill={`url(#wood-lid-${uid})`}
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Open Lid Straps */}
              <path
                d="M57 26.5V56"
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="5.5"
              />
              <path
                d="M107 26.5V56"
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="5.5"
              />
              {/* Dark Inner Lid Cavity & Rim */}
              <path
                d="M37 56H127L122 66H42L37 56Z"
                fill="#0C112B"
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Glowing Treasure & Pearls Inside Open Chest */}
              <ellipse
                cx="82"
                cy="66.5"
                rx="38"
                ry="10"
                fill="#FEF08A"
                opacity="0.92"
              />
              <circle cx="64" cy="64.5" r="7" fill={`url(#peek-pearl-${uid})`} />
              <circle cx="75" cy="61.5" r="7.5" fill={`url(#peek-pearl-${uid})`} />
              <circle cx="88" cy="62" r="8" fill={`url(#peek-pearl-${uid})`} />
              <circle cx="101" cy="64.5" r="6.8" fill={`url(#peek-pearl-${uid})`} />
              <circle cx="82" cy="63" r="3.6" fill="#A5F3FC" opacity="0.82" />
            </g>
          ) : (
            <g className={peeking ? 'animate-chavura-lid-peek' : ''}>
              {/* Closed Sculpted Domed Lid */}
              <path
                d="M32 66C32 42 49 30 82 30C115 30 132 42 132 66H32Z"
                fill={`url(#wood-lid-${uid})`}
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Subtle Curved Wood Panel Seam Lines */}
              <path
                d="M39 51C52 46 66 44.5 82 44.5C98 44.5 112 46 125 51"
                stroke="#0F1533"
                strokeOpacity="0.52"
                strokeWidth="1.6"
              />
              {/* Cool Electric-Cyan Top Rim Specular Light */}
              <path
                d="M46 39.5C56 34.5 68 33 82 33C96 33 108 34.5 118 39.5"
                stroke="#38BDF8"
                strokeOpacity="0.6"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Curved Brushed Gold Lid Straps */}
              <path
                d="M54 34.5C52.5 44 52 54 52 66"
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="6.2"
              />
              <path
                d="M110 34.5C111.5 44 112 54 112 66"
                stroke={`url(#gold-band-${uid})`}
                strokeWidth="6.2"
              />
              {/* Inner Specular Gold Strap Highlight */}
              <path
                d="M53.2 37C52 45 51.6 54 51.6 64"
                stroke="#FEF9C3"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              <path
                d="M109.2 37C110.4 45 110.8 54 110.8 64"
                stroke="#FEF9C3"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              {/* Lid Studs */}
              <circle cx="52.5" cy="46" r="1.9" fill="#FEF08A" />
              <circle cx="111.5" cy="46" r="1.9" fill="#FEF08A" />
              <circle cx="52" cy="58" r="1.9" fill="#FEF08A" />
              <circle cx="112" cy="58" r="1.9" fill="#FEF08A" />
            </g>
          )}

          {/* LOWER CHEST BODY */}
          <path
            d="M33 66H131L127 107C126.4 111.6 122.5 115 117.8 115H46.2C41.5 115 37.6 111.6 37 107L33 66Z"
            fill={`url(#wood-body-${uid})`}
            stroke={`url(#gold-band-${uid})`}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Subtle Horizontal Wood Slat Lines on Body */}
          <line
            x1="36"
            y1="82"
            x2="128"
            y2="82"
            stroke="#0C112B"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <line
            x1="38"
            y1="98"
            x2="126"
            y2="98"
            stroke="#0C112B"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />

          {/* Vertical Brushed Gold Body Straps */}
          <path
            d="M49 66H55.5L56.8 113.5H50.8L49 66Z"
            fill={`url(#gold-band-${uid})`}
          />
          <path
            d="M108.5 66H115L113.2 113.5H107.2L108.5 66Z"
            fill={`url(#gold-band-${uid})`}
          />

          {/* Horizontal Reinforced Center Gold Band */}
          <rect
            x="30"
            y="63"
            width="104"
            height="7"
            rx="3.5"
            fill={`url(#gold-band-${uid})`}
            stroke="#78350F"
            strokeWidth="1"
          />

          {/* Luminous Seam Crack Glow when Ready or Peeking */}
          {(isReady || peeking) && (
            <rect
              x="36"
              y="64.5"
              width="92"
              height="2.8"
              rx="1.4"
              fill={`url(#seam-glow-${uid})`}
            />
          )}

          {/* Sculpted Gold Corner Brackets & Rivets */}
          <path
            d="M37 101L38.4 110.5C38.8 113 41 114.8 43.6 114.8H51V109.2H43.5L42.5 101H37Z"
            fill={`url(#gold-band-${uid})`}
          />
          <path
            d="M127 101L125.6 110.5C125.2 113 123 114.8 120.4 114.8H113V109.2H120.5L121.5 101H127Z"
            fill={`url(#gold-band-${uid})`}
          />
          <circle cx="42" cy="76" r="2.1" fill="#FEF08A" />
          <circle cx="122" cy="76" r="2.1" fill="#FEF08A" />
          <circle cx="53.5" cy="91" r="1.9" fill="#FEF08A" />
          <circle cx="110.5" cy="91" r="1.9" fill="#FEF08A" />
          <circle cx="53.8" cy="106" r="1.9" fill="#FDE68A" />
          <circle cx="110.2" cy="106" r="1.9" fill="#FDE68A" />

          {/* Ornate Gold Lock Escutcheon Shield */}
          <path
            d="M70 61H94V79C94 86.2 88.6 91.5 82 93.8C75.4 91.5 70 86.2 70 79V61Z"
            fill={`url(#gold-bevel-${uid})`}
            stroke="#78350F"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Inner Escutcheon Bevel Frame */}
          <path
            d="M73.5 64.5H90.5V78.2C90.5 83.6 86.6 87.6 82 89.4C77.4 87.6 73.5 83.6 73.5 78.2V64.5Z"
            fill="#141B3A"
            stroke="#FEF08A"
            strokeOpacity="0.65"
            strokeWidth="1.1"
          />

          {/* Glowing Keyhole Aura */}
          <circle
            cx="82"
            cy="76.5"
            r={isReady || isOpened || peeking ? '17.5' : '13.5'}
            fill={`url(#gem-glow-${uid})`}
            opacity={isReady || isOpened || peeking ? '0.98' : '0.78'}
          />

          {/* Faceted Luminous Keyhole Gem */}
          <polygon
            points="82,68.5 88.2,75.5 82,84.5 75.8,75.5"
            fill={isReady || isOpened || peeking ? '#FEF08A' : '#38BDF8'}
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polygon
            points="82,68.5 85.2,75.5 82,78 78.8,75.5"
            fill="#FFFFFF"
            opacity="0.88"
          />
        </g>
      </svg>
    </div>
  );
}
