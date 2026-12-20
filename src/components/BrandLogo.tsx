import { HE } from '../i18n/he';

interface BrandLogoProps {
  lightText?: boolean;
  className?: string;
  /** When given, the logo is a button that takes the user home */
  onClick?: () => void;
}

export function BrandLogo({
  lightText = false,
  className = '',
  onClick,
}: BrandLogoProps) {
  const textClass = `font-ui font-medium text-[1.6rem] leading-none select-none tracking-tight ${
    lightText ? 'text-kviyus-surface' : 'text-kviyus-fg'
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${HE.brand}, ${HE.brandHomeAria}`}
        className={`inline-flex items-center -mx-2 -my-1.5 px-2 py-1.5 rounded-xl transition-transform duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50 ${className}`}
      >
        <span className={textClass}>{HE.brand}</span>
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center ${className}`}>
      <h1 className={`${textClass} cursor-default`}>{HE.brand}</h1>
    </div>
  );
}
