import { HE } from '../i18n/he';

interface BrandLogoProps {
  lightText?: boolean;
  className?: string;
}

export function BrandLogo({
  lightText = false,
  className = '',
}: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center ${className}`}>
      <h1
        className={`font-ui font-medium text-[1.6rem] leading-none select-none cursor-default tracking-tight ${
          lightText ? 'text-kviyus-surface' : 'text-kviyus-fg'
        }`}
      >
        {HE.brand}
      </h1>
    </div>
  );
}
