import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, History, X } from 'lucide-react';
import { HE } from '../i18n/he';
import { fetchArchiveProgressSummaries } from '../services/progressService';
import {
  fetchPastParashiotBatch,
  loadCachedParashaArchive,
  normalizeParashaKey,
  type CachedParashaArchive,
} from '../services/sefaria';
import type {
  ParashaCalendarData,
  ParashaProgressSummary,
  UserProgress,
} from '../types';
import { playClick } from '../utils/sound';
import { formatHebrewTorahRef } from '../utils/hebrewRef';

interface ParashaArchiveModalProps {
  open: boolean;
  currentWeekParasha: ParashaCalendarData;
  activeParashaId: string;
  userId: string | null;
  localProgress: UserProgress;
  onSelectParasha: (parasha: ParashaCalendarData, isCurrentWeek: boolean) => void;
  onArchiveItemsLoaded?: (items: ParashaCalendarData[]) => void;
  onClose: () => void;
}

export function ParashaArchiveModal({
  open,
  currentWeekParasha,
  activeParashaId,
  userId,
  localProgress,
  onSelectParasha,
  onArchiveItemsLoaded,
  onClose,
}: ParashaArchiveModalProps) {
  const currentKey = normalizeParashaKey(currentWeekParasha.englishName);

  const [archiveState, setArchiveState] = useState<CachedParashaArchive>(() => {
    return (
      loadCachedParashaArchive(currentKey) ?? {
        items: [],
        nextWeekOffset: 1,
        reachedEnd: false,
      }
    );
  });
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summaries, setSummaries] = useState<
    Record<string, ParashaProgressSummary>
  >({});

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const refreshSummaries = useCallback(
    async (pastItems: ParashaCalendarData[]) => {
      const keys = [
        currentKey,
        ...pastItems.map((p) => normalizeParashaKey(p.englishName)),
      ];
      const map = await fetchArchiveProgressSummaries({
        userId,
        parashaKeys: keys,
        localSnapshot: localProgress,
      });
      setSummaries(map);
    },
    [currentKey, userId, localProgress]
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const cached = loadCachedParashaArchive(currentKey);

    if (cached && cached.items.length > 0) {
      setArchiveState(cached);
      onArchiveItemsLoaded?.(cached.items);
      void refreshSummaries(cached.items);
      return;
    }

    setLoadingInitial(true);
    void refreshSummaries([]);

    void fetchPastParashiotBatch({
      currentWeekParashaId: currentKey,
      existingItems: [],
      startWeekOffset: 1,
      weeksToScan: 8,
    })
      .then((fetched) => {
        if (cancelled) return;
        setArchiveState(fetched);
        onArchiveItemsLoaded?.(fetched.items);
        return refreshSummaries(fetched.items);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingInitial(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, currentKey, refreshSummaries, onArchiveItemsLoaded]);

  const handleLoadMore = async () => {
    if (loadingMore || archiveState.reachedEnd) return;
    playClick();
    setLoadingMore(true);

    try {
      const updated = await fetchPastParashiotBatch({
        currentWeekParashaId: currentKey,
        existingItems: archiveState.items,
        startWeekOffset: archiveState.nextWeekOffset,
        weeksToScan: 8,
      });
      setArchiveState(updated);
      onArchiveItemsLoaded?.(updated.items);
      await refreshSummaries(updated.items);
    } finally {
      setLoadingMore(false);
    }
  };

  if (!open) return null;

  const renderParashaRow = (
    item: ParashaCalendarData,
    isCurrentWeek: boolean
  ) => {
    const itemKey = normalizeParashaKey(item.englishName);
    const isSelected = itemKey === activeParashaId;
    const summary = summaries[itemKey] ?? {
      completedCount: 0,
      chestClaimed: false,
    };

    return (
      <button
        key={itemKey}
        type="button"
        onClick={() => {
          playClick();
          onSelectParasha(item, isCurrentWeek);
        }}
        className={`w-full p-3.5 rounded-2xl border text-start flex items-center justify-between gap-3 transition-all duration-150 ${
          isSelected
            ? 'bg-kviyus-sky/55 border-kviyus-success/70 shadow-sm'
            : 'bg-kviyus-surface border-kviyus-sky hover:bg-kviyus-bg/80 active:scale-[0.985]'
        }`}
      >
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-ui font-medium text-[1.15rem] leading-tight text-kviyus-fg">
              {`${HE.banner.parashaPrefix} ${item.hebrewName}`}
            </span>

            {isCurrentWeek && (
              <span className="px-2.5 py-0.5 rounded-full bg-kviyus-fg text-kviyus-surface text-[11px] font-medium">
                {HE.archive.thisWeekBadge}
              </span>
            )}
          </div>

          <span className="text-xs font-normal text-kviyus-muted truncate">
            {formatHebrewTorahRef(item.fullRef)}
          </span>
        </div>

        {summary.chestClaimed && (
          <div className="flex items-center shrink-0">
            <span
              title={HE.archive.chestClaimedAria}
              aria-label={HE.archive.chestClaimedAria}
              className="w-8 h-8 rounded-full bg-kviyus-today/40 border border-kviyus-today flex items-center justify-center"
            >
              <img
                src="/illustrations/ark.png"
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                className="w-5 h-5 object-contain"
              />
            </span>
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center kviyus-modal-scrim px-3 py-4 animate-modal-scrim-in"
      onClick={() => {
        playClick();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={HE.archive.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[406px] max-h-[84dvh] kviyus-modal-card flex flex-col overflow-hidden animate-card-spring-enter"
      >
        {/* Modal Header */}
        <div className="bg-kviyus-surface border-b border-kviyus-sky/80 px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 text-start">
            <div className="w-9 h-9 rounded-full bg-kviyus-sky/60 flex items-center justify-center shrink-0">
              <History className="w-4 h-4 text-kviyus-fg" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-medium text-kviyus-fg truncate">
                {HE.archive.title}
              </h2>
              <p className="text-xs font-normal text-kviyus-muted truncate">
                {HE.archive.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            aria-label={HE.archive.closeAria}
            className="w-9 h-9 rounded-full bg-kviyus-sky/60 hover:bg-kviyus-sky text-kviyus-fg flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.85} />
          </button>
        </div>

        {/* Scrollable Archive List (Current Week on Top, Past Parashiot Below in Reverse Chronological Order) */}
        <div className="flex-1 overflow-y-auto p-4 bg-kviyus-bg/55 flex flex-col gap-2.5 torah-scroll">
          {renderParashaRow(currentWeekParasha, true)}

          {loadingInitial && archiveState.items.length === 0 ? (
            <div className="rounded-2xl bg-kviyus-surface border border-kviyus-sky p-6 text-center">
              <p className="text-xs font-medium text-kviyus-muted">
                {HE.archive.loadingInitial}
              </p>
            </div>
          ) : (
            archiveState.items.map((pastItem) =>
              renderParashaRow(pastItem, false)
            )
          )}

          {!loadingInitial && (
            <div className="pt-1 pb-0.5">
              {archiveState.reachedEnd ? (
                <p className="text-center text-xs font-normal text-kviyus-muted py-2">
                  {HE.archive.noMoreParashiot}
                </p>
              ) : (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => {
                    void handleLoadMore();
                  }}
                  className={`w-full py-2.5 rounded-2xl text-sm font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    loadingMore
                      ? 'bg-kviyus-sky/50 text-kviyus-muted cursor-default'
                      : 'bg-kviyus-surface border border-kviyus-sky text-kviyus-fg hover:bg-kviyus-sky/40'
                  }`}
                >
                  <span>
                    {loadingMore
                      ? HE.archive.loadingMoreBtn
                      : HE.archive.loadMoreBtn}
                  </span>
                  {!loadingMore && (
                    <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
