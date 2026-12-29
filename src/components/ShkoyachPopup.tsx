import { useCallback, useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import { supabase } from '../lib/supabase';
import {
  dismissIncomingInteractionsInCloud,
  fetchProfileSummaryById,
  fetchUnreadIncomingInteractions,
} from '../services/chavuraService';
import type { IncomingChavuraInteraction, NavTab } from '../types';
import { playClick, playShkoyachPopupChime } from '../utils/sound';
import { MemberAvatar } from './MemberAvatar';
import { Toast } from './ui';

interface ShkoyachPopupProps {
  userId: string | null;
  activeTab: NavTab;
  mode: 'home' | 'study' | 'quiz';
  enabled: boolean;
}

/** Everything one friend sent since the last visit, shown as one popup */
interface ShkoyachGroup extends IncomingChavuraInteraction {
  ids: string[];
}

const AUTO_DISMISS_MS = 4500;

/**
 * "שכוייח" message mounted at root App.tsx.
 * Pops up above ANY active screen (Home Path, Study, Quiz, or Chavura):
 * - Fetches unread chavura_interactions on load and on auth/tab/mode changes
 * - Subscribes live to Supabase Realtime INSERTs on chavura_interactions
 * - Plays warm chime, marks seen = true, auto-dismisses after ~4.5s or on tap
 */
export function ShkoyachPopup({
  userId,
  activeTab,
  mode,
  enabled,
}: ShkoyachPopupProps) {
  const [queue, setQueue] = useState<IncomingChavuraInteraction[]>([]);
  const [activeItem, setActiveItem] = useState<ShkoyachGroup | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const autoTimerRef = useRef<number | null>(null);

  const enqueueItems = useCallback((items: IncomingChavuraInteraction[]) => {
    const fresh: IncomingChavuraInteraction[] = [];
    for (const item of items) {
      if (!item.id || seenIdsRef.current.has(item.id)) continue;
      seenIdsRef.current.add(item.id);
      fresh.push(item);
    }
    if (fresh.length > 0) {
      setQueue((prev) => [...prev, ...fresh]);
    }
  }, []);

  // Reset state on sign-out or user switch
  useEffect(() => {
    if (!enabled || !userId) {
      seenIdsRef.current.clear();
      setQueue([]);
      setActiveItem(null);
    }
  }, [enabled, userId]);

  // Fetch unread interactions on boot and on auth/tab/mode changes
  useEffect(() => {
    if (!enabled || !userId) return;

    let cancelled = false;
    void fetchUnreadIncomingInteractions(userId).then((unread) => {
      if (cancelled || unread.length === 0) return;
      enqueueItems(unread);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, userId, activeTab, mode, enqueueItems]);

  // Supabase Realtime subscription: postgres_changes INSERT on chavura_interactions
  useEffect(() => {
    if (!enabled || !userId || !supabase) return;
    const client = supabase;

    const channel = client
      .channel(`shkoyach-popup:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chavura_interactions',
          filter: `to_user_id=eq.${userId}`,
        },
        (payload) => {
          const row = (payload.new ?? {}) as Record<string, unknown>;
          const id = typeof row.id === 'string' ? row.id : '';
          const fromUserId =
            typeof row.from_user_id === 'string' ? row.from_user_id : '';
          const chavuraId =
            typeof row.chavura_id === 'string' ? row.chavura_id : '';
          const seen = row.seen === true;

          if (!id || !fromUserId || seen || seenIdsRef.current.has(id)) return;
          seenIdsRef.current.add(id);

          const createdAt =
            typeof row.created_at === 'string'
              ? row.created_at
              : new Date().toISOString();
          const interactionType =
            row.interaction_type === 'nudge' ? 'nudge' : 'encourage';

          void fetchProfileSummaryById(fromUserId).then((profile) => {
            setQueue((prev) => [
              ...prev,
              {
                id,
                chavuraId,
                fromUserId,
                senderName: profile.displayName,
                senderAvatarUrl: profile.avatarUrl,
                interactionType,
                createdAt,
              },
            ]);
          });
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [enabled, userId]);

  const dismissActive = useCallback((withClickSound = false) => {
    if (!activeItem) return;
    if (withClickSound) {
      playClick();
    }

    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }

    void dismissIncomingInteractionsInCloud(activeItem.ids);

    setActiveItem(null);
  }, [activeItem]);

  // Dequeue next notification when idle
  useEffect(() => {
    if (activeItem || queue.length === 0) return;

    const next = queue[0];
    const fromSameFriend = queue.filter((q) => q.fromUserId === next.fromUserId);
    const ids = fromSameFriend.map((q) => q.id);
    setQueue(queue.filter((q) => q.fromUserId !== next.fromUserId));
    setActiveItem({ ...next, ids });

    // Mark seen right away so quick tab switches never re-fetch the same row
    void dismissIncomingInteractionsInCloud(ids);
    playShkoyachPopupChime();
  }, [activeItem, queue]);

  // Auto-dismiss timer (~4.5s)
  useEffect(() => {
    if (!activeItem) return;

    autoTimerRef.current = window.setTimeout(() => {
      dismissActive(false);
    }, AUTO_DISMISS_MS);

    return () => {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [activeItem, dismissActive]);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
      }
    };
  }, []);

  if (!enabled || !activeItem) return null;

  return (
    <Toast
      aboveNav={mode === 'home'}
      onClose={() => dismissActive(true)}
      start={
        <MemberAvatar
          displayName={activeItem.senderName}
          avatarUrl={activeItem.senderAvatarUrl}
          size={40}
        />
      }
    >
      <span className="text-18 leading-snug">
        {HE.chavura.incomingShkoyachPopup(activeItem.senderName)}
        {activeItem.ids.length > 1 && ` ${HE.chavura.shkoyachCount(activeItem.ids.length)}`}
      </span>
    </Toast>
  );
}
