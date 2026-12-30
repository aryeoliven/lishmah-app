import { HE } from '../i18n/he';
import type { ParashaCalendarData } from '../types';
import { playClick } from '../utils/sound';
import { LinkButton, TitleButton } from './ui';

interface ParashaBannerProps {
  parasha: ParashaCalendarData | null;
  isPastParasha: boolean;
  /** The parasha after this week's, open early for whoever finished this one */
  isNextParasha: boolean;
  onOpenArchive: () => void;
  onReturnToCurrentWeek: () => void;
}

/** The name of the parasha over the mountain's sky. Opens the list of past parashot. */
export function ParashaBanner({
  parasha,
  isPastParasha,
  isNextParasha,
  onOpenArchive,
  onReturnToCurrentWeek,
}: ParashaBannerProps) {
  return (
    <section className="flex flex-col items-center">
      <p className="h-5 text-16 leading-none text-ink-soft">
        {isNextParasha
          ? HE.banner.nextParashaBadge
          : isPastParasha && HE.banner.pastParashaBadge}
      </p>

      <h1 className="max-w-full px-6">
        <TitleButton
          // Double names, such as "אחרי מות - קדושים", take two lines
          small={(parasha?.hebrewName.length ?? 0) > 11}
          onClick={() => {
            playClick();
            onOpenArchive();
          }}
          aria-label={
            parasha
              ? `${HE.banner.parashaPrefix} ${parasha.hebrewName}. ${HE.banner.openArchiveAria}`
              : HE.banner.openArchiveAria
          }
        >
          {parasha
            ? `${HE.banner.parashaPrefix} ${parasha.hebrewName}`
            : HE.banner.loadingParasha}
        </TitleButton>
      </h1>

      {parasha?.isFallback && (
        <p className="text-16 leading-none text-ink-soft">{HE.banner.fallbackBadge}</p>
      )}

      {isPastParasha && (
        <LinkButton
          onClick={() => {
            playClick();
            onReturnToCurrentWeek();
          }}
        >
          {HE.banner.returnToCurrentWeekBtn}
        </LinkButton>
      )}
    </section>
  );
}
