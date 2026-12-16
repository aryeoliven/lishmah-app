import { ArrowRight, ChevronDown, History } from 'lucide-react';
import { HE } from '../i18n/he';
import type { ParashaCalendarData } from '../types';
import { playClick } from '../utils/sound';

interface ParashaBannerProps {
  parasha: ParashaCalendarData | null;
  isPastParasha: boolean;
  onOpenArchive: () => void;
  onReturnToCurrentWeek: () => void;
}

export function ParashaBanner({
  parasha,
  isPastParasha,
  onOpenArchive,
  onReturnToCurrentWeek,
}: ParashaBannerProps) {
  return (
    <section className="px-4 pt-1 pb-2 flex flex-col items-center gap-2">
      {/* Frosted Warm-Cream Parasha Selector Pill Opening Archive */}
      <button
        type="button"
        onClick={() => {
          playClick();
          onOpenArchive();
        }}
        aria-label={HE.banner.openArchiveAria}
        className="group inline-flex items-center justify-center gap-2 px-6 py-2 rounded-full kviyus-parasha-pill transition-all duration-150 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50"
      >
        <h2 className="font-ui font-medium text-[1.25rem] leading-tight text-kviyus-fg tracking-tight">
          {parasha
            ? `${HE.banner.parashaPrefix} ${parasha.hebrewName}`
            : HE.banner.loadingParasha}
        </h2>
        <ChevronDown
          className="w-4 h-4 text-kviyus-muted group-hover:text-kviyus-fg transition-transform duration-150 group-hover:translate-y-0.5 shrink-0"
          strokeWidth={2}
        />
      </button>

      {parasha?.isFallback && (
        <span className="bg-kviyus-surface/85 border border-kviyus-today rounded-full px-3 py-0.5 text-[11px] font-medium text-kviyus-fg">
          {HE.banner.fallbackBadge}
        </span>
      )}

      {/* Airy Past Parasha Indicator & Return-to-Current-Week Bar */}
      {isPastParasha && (
        <div className="w-full max-w-[360px] kviyus-parasha-pill rounded-full px-3 py-1.5 flex items-center justify-between gap-2 animate-stamp-pop">
          <span className="inline-flex items-center gap-1.5 ps-1.5 text-xs font-medium text-kviyus-muted">
            <History className="w-3.5 h-3.5 shrink-0 text-kviyus-fg" strokeWidth={1.75} />
            <span>{HE.banner.pastParashaBadge}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              playClick();
              onReturnToCurrentWeek();
            }}
            className="glow-button !h-[34px] !px-3.5 !rounded-full !text-xs inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>{HE.banner.returnToCurrentWeekBtn}</span>
          </button>
        </div>
      )}
    </section>
  );
}
