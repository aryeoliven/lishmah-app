import { useCallback, useEffect, useState } from 'react';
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
import { Character, Drawer, Icon, Kicker, LinkButton, Row } from './ui';

interface ParashaArchiveDrawerProps {
  currentWeekParasha: ParashaCalendarData;
  activeParashaId: string;
  userId: string | null;
  localProgress: UserProgress;
  onSelectParasha: (parasha: ParashaCalendarData, isCurrentWeek: boolean) => void;
  onArchiveItemsLoaded?: (items: ParashaCalendarData[]) => void;
  onClose: () => void;
}

export function ParashaArchiveDrawer({
  currentWeekParasha,
  activeParashaId,
  userId,
  localProgress,
  onSelectParasha,
  onArchiveItemsLoaded,
  onClose,
}: ParashaArchiveDrawerProps) {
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
  }, [currentKey, refreshSummaries, onArchiveItemsLoaded]);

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

  const renderRow = (item: ParashaCalendarData, isCurrentWeek: boolean) => {
    const itemKey = normalizeParashaKey(item.englishName);
    return (
      <Row
        key={itemKey}
        aria-current={itemKey === activeParashaId || undefined}
        onClick={() => {
          playClick();
          onSelectParasha(item, isCurrentWeek);
        }}
        label={
          <span className="flex flex-wrap items-center gap-2.5">
            {`${HE.banner.parashaPrefix} ${item.hebrewName}`}
            {isCurrentWeek && (
              <span className="rounded-control bg-blue px-2 py-1 text-14 leading-none text-white">
                {HE.archive.thisWeekBadge}
              </span>
            )}
          </span>
        }
        note={formatHebrewTorahRef(item.fullRef)}
        end={
          summaries[itemKey]?.chestClaimed ? (
            <span role="img" aria-label={HE.archive.chestClaimedAria}>
              <Character name="chest" width={58} />
            </span>
          ) : (
            <Icon name={itemKey === activeParashaId ? 'check' : 'chevron-left'} size={22} />
          )
        }
      />
    );
  };

  return (
    <Drawer
      onClose={() => {
        playClick();
        onClose();
      }}
      label={HE.archive.title}
      closeLabel={HE.archive.closeAria}
    >
      <Kicker>{HE.archive.title}</Kicker>
      <p className="mb-4 mt-3.5 text-18">{HE.archive.subtitle}</p>

      {renderRow(currentWeekParasha, true)}
      {archiveState.items.map((item) => renderRow(item, false))}

      <div className="border-t border-line pt-2 text-center text-16">
        {loadingInitial && archiveState.items.length === 0 ? (
          <p role="status" className="py-3 text-ink-soft">
            {HE.archive.loadingInitial}
          </p>
        ) : archiveState.reachedEnd ? (
          <p className="py-3 text-ink-soft">{HE.archive.noMoreParashiot}</p>
        ) : (
          <LinkButton disabled={loadingMore} onClick={() => void handleLoadMore()}>
            {loadingMore ? HE.archive.loadingMoreBtn : HE.archive.loadMoreBtn}
          </LinkButton>
        )}
      </div>
    </Drawer>
  );
}
