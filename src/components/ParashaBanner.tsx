import { HE } from '../i18n/he';
import type { ParashaCalendarData } from '../types';
import { playClick } from '../utils/sound';
import { Icon, LinkButton } from './ui';

interface ParashaBannerProps {
  parasha: ParashaCalendarData | null;
  isPastParasha: boolean;
  onOpenArchive: () => void;
  onReturnToCurrentWeek: () => void;
}

/** The name of the parasha over the mountain's sky. Opens the list of past parashot. */
export function ParashaBanner({
  parasha,
  isPastParasha,
  onOpenArchive,
  onReturnToCurrentWeek,
}: ParashaBannerProps) {
  return (
    <section className="flex flex-col items-center">
      <p className="h-5 text-16 leading-none text-ink-soft">
        {isPastParasha && HE.banner.pastParashaBadge}
      </p>

      <h1 className="max-w-full px-6">
        <button
          type="button"
          onClick={() => {
            playClick();
            onOpenArchive();
          }}
          aria-label={
            parasha
              ? `${HE.banner.parashaPrefix} ${parasha.hebrewName}. ${HE.banner.openArchiveAria}`
              : HE.banner.openArchiveAria
          }
          className={`inline-flex min-h-[48px] items-center justify-center gap-2 text-balance leading-tight ${
            // Double names, such as "אחרי מות - קדושים", take two lines
            (parasha?.hebrewName.length ?? 0) > 11 ? 'text-30' : 'text-40'
          }`}
        >
          {parasha
            ? `${HE.banner.parashaPrefix} ${parasha.hebrewName}`
            : HE.banner.loadingParasha}
          <Icon name="chevron-down" />
        </button>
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
