import { HE } from '../i18n/he';

interface BrandLogoProps {
  lightText?: boolean;
  /** Bigger logo, for the sign-in screen */
  large?: boolean;
  className?: string;
  /** When given, the logo is a button that takes the user home */
  onClick?: () => void;
}

/** Shira's drawing of the word "לשמה", cropped to its edges. It takes the text color. */
function LogoMark({ className }: { className: string }) {
  return (
    <svg
      viewBox="5 7 104 47"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M92.3696 7.1084L98.1342 8.10423L96.0806 19.9922C105.773 22.547 109.5 29.7267 108.316 36.5851C106.795 45.3867 99.1177 50.6527 90.1249 49.0992L88.7414 48.8602L89.8077 42.6876L90.9606 42.8867C96.4947 43.8427 101.046 40.8621 101.975 35.4897C102.824 30.5745 100 26.5 92.5 25L89.5261 24.5686L92.3696 7.1084Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M72.488 21.032C77.636 21.032 80.678 22.28 80.678 27.616H86.762C86.762 18.568 81.38 15 72.488 15H65V47.712H70.85V44.464H72.488C81.38 44.464 86.762 41.664 86.762 32.616H80.678C80.678 37.952 77.636 38.432 72.488 38.432H70.85V21.032H72.488Z"
        fill="currentColor"
      />
      <path
        d="M34.696 24.3288C38.206 24.3288 40.78 25.9528 42.418 28.7368C44.758 25.2568 48.034 23.6328 52.012 23.6328C58.564 23.6328 62.776 28.5048 62.776 35.6968C62.776 45.2088 56.692 52.6328 47.332 53.0968L46.864 47.0648C53.182 46.6008 56.458 41.9608 56.458 35.9288C56.458 31.7528 54.352 29.4328 51.076 29.4328C47.566 29.4328 45.46 32.2168 44.992 36.8568C44.524 44.9768 40.312 52.6328 32.824 53.0968L32.356 47.0648C36.568 46.6008 38.674 42.6568 39.142 36.6248C39.376 32.4488 37.504 30.1288 34.696 30.1288V24.3288Z"
        fill="currentColor"
      />
      <path
        d="M5.27686 21.9736L15.1351 19.9589C23.3885 18.2721 29.1351 23.0176 30.8539 31.4277C31.9223 36.6557 30.9708 41.3492 28.3651 44.9601L23.1265 41.5316C24.7718 39.0642 25.3606 36.1023 24.6638 32.6928C23.5954 27.4649 20.6988 24.9785 15.8844 25.9624L6.48466 27.8835L5.27686 21.9736Z"
        fill="currentColor"
      />
      <path
        d="M13.6593 34.9419L7.69849 36.1602C9.22962 43.6521 13.4112 48.3474 19.6236 48.8662L20 42.4882C16.7981 41.7227 14.7115 39.1079 13.6593 34.9419Z"
        fill="currentColor"
      />
      <path
        d="M41.1617 18.9109L33.4815 16.5165L38.199 10"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({
  lightText = false,
  large = false,
  className = '',
  onClick,
}: BrandLogoProps) {
  const markClass = `${large ? 'h-14' : 'h-8'} w-auto shrink-0 select-none ${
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
        <LogoMark className={markClass} />
      </button>
    );
  }

  return (
    <h1 className={`inline-flex items-center ${className}`}>
      <span className="sr-only">{HE.brand}</span>
      <LogoMark className={markClass} />
    </h1>
  );
}
