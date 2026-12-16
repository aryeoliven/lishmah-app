import { useId } from 'react';

interface ParchmentScrollDedicationProps {
  dedication: string;
}

/**
 * Warm, soft parchment scroll (קלף) container for the Chavura dedication,
 * matching the studio palette (#FFFAEF / #F8D9A8 / #EFA48C / #3A3C66).
 */
export function ParchmentScrollDedication({
  dedication,
}: ParchmentScrollDedicationProps) {
  const uid = useId().replace(/:/g, '');

  const renderRoller = (position: 'top' | 'bottom') => {
    const isTop = position === 'top';
    return (
      <svg
        viewBox="0 0 360 20"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`w-full h-[18px] block select-none drop-shadow-[0_3px_8px_rgba(227,169,122,0.28)] ${
          isTop ? '-mb-[2px] relative z-10' : '-mt-[2px] relative z-10'
        }`}
      >
        <defs>
          <linearGradient
            id={`parchment-roll-${position}-${uid}`}
            x1="0"
            y1="0"
            x2="0"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={isTop ? '#FFF8E8' : '#FBE8C8'} />
            <stop offset="46%" stopColor="#F8DBB2" />
            <stop offset="82%" stopColor="#EDC093" />
            <stop offset="100%" stopColor="#E1A87B" />
          </linearGradient>

          <radialGradient
            id={`parchment-spiral-${position}-${uid}`}
            cx="50%"
            cy="50%"
            r="50%"
          >
            <stop offset="0%" stopColor="#FFF8E8" />
            <stop offset="68%" stopColor="#F3CBA0" />
            <stop offset="100%" stopColor="#DE9E72" />
          </radialGradient>
        </defs>

        {/* Main soft rolled parchment cylinder */}
        <rect
          x="4"
          y="2"
          width="352"
          height="16"
          rx="8"
          fill={`url(#parchment-roll-${position}-${uid})`}
          stroke="#E3AF82"
          strokeOpacity="0.65"
          strokeWidth="1"
        />

        {/* Soft upper specular highlight */}
        <line
          x1="18"
          y1={isTop ? '6.2' : '7'}
          x2="342"
          y2={isTop ? '6.2' : '7'}
          stroke="#FFFAEF"
          strokeOpacity="0.72"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Left & Right rolled spiral end caps */}
        <circle
          cx="11"
          cy="10"
          r="5.5"
          fill={`url(#parchment-spiral-${position}-${uid})`}
          stroke="#D79A6F"
          strokeOpacity="0.7"
          strokeWidth="1"
        />
        <circle
          cx="11"
          cy="10"
          r="2.2"
          fill="none"
          stroke="#C88A60"
          strokeOpacity="0.75"
          strokeWidth="1"
        />

        <circle
          cx="349"
          cy="10"
          r="5.5"
          fill={`url(#parchment-spiral-${position}-${uid})`}
          stroke="#D79A6F"
          strokeOpacity="0.7"
          strokeWidth="1"
        />
        <circle
          cx="349"
          cy="10"
          r="2.2"
          fill="none"
          stroke="#C88A60"
          strokeOpacity="0.75"
          strokeWidth="1"
        />
      </svg>
    );
  };

  return (
    <div className="w-full max-w-[366px] mx-auto flex flex-col items-center">
      {renderRoller('top')}
      <div className="w-[calc(100%-24px)] kviyus-parchment-body px-5 py-4 text-center">
        <p className="font-ui font-normal text-[1rem] leading-[1.65] text-kviyus-fg whitespace-pre-line break-words">
          {dedication}
        </p>
      </div>
      {renderRoller('bottom')}
    </div>
  );
}
