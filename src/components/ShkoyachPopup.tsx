import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ThumbsUp } from 'lucide-react';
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

interface SparkleSpec {
  id: number;
  startX: string;
  startY: string;
  dx: string;
  dy: string;
  dxEnd: string;
  dyEnd: string;
  size: number;
  color: string;
  dur: string;
  delay: string;
  shape: 'diamond' | 'dot';
}

const BALLOON_SPARKLES: SparkleSpec[] = [
  { id: 1, startX: '8%', startY: '20%', dx: '-14px', dy: '-18px', dxEnd: '-22px', dyEnd: '-32px', size: 8, color: '#F8D9A8', dur: '1.5s', delay: '60ms', shape: 'diamond' },
  { id: 2, startX: '22%', startY: '6%', dx: '-8px', dy: '-22px', dxEnd: '-14px', dyEnd: '-36px', size: 6, color: '#8489E2', dur: '1.35s', delay: '180ms', shape: 'dot' },
  { id: 3, startX: '48%', startY: '2%', dx: '2px', dy: '-24px', dxEnd: '5px', dyEnd: '-38px', size: 8, color: '#EFA48C', dur: '1.6s', delay: '120ms', shape: 'diamond' },
  { id: 4, startX: '76%', startY: '8%', dx: '10px', dy: '-20px', dxEnd: '18px', dyEnd: '-34px', size: 7, color: '#B4B9E2', dur: '1.45s', delay: '220ms', shape: 'diamond' },
  { id: 5, startX: '92%', startY: '24%', dx: '14px', dy: '-16px', dxEnd: '24px', dyEnd: '-28px', size: 6, color: '#F8D9A8', dur: '1.55s', delay: '90ms', shape: 'dot' },
  { id: 6, startX: '14%', startY: '84%', dx: '-16px', dy: '6px', dxEnd: '-24px', dyEnd: '12px', size: 6, color: '#EFA48C', dur: '1.4s', delay: '260ms', shape: 'dot' },
  { id: 7, startX: '88%', startY: '80%', dx: '16px', dy: '6px', dxEnd: '24px', dyEnd: '12px', size: 7, color: '#8489E2', dur: '1.5s', delay: '200ms', shape: 'diamond' },
];

const AUTO_DISMISS_MS = 4500;
const EXIT_ANIM_MS = 260;

/**
 * Global floating celebratory "שכוייח" popup mounted at root App.tsx.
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
  const [closing, setClosing] = useState(false);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const autoTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);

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
      setClosing(false);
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
    if (!activeItem || closing) return;
    if (withClickSound) {
      playClick();
    }
    setClosing(true);

    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }

    void dismissIncomingInteractionsInCloud(activeItem.ids);

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = window.setTimeout(() => {
      setActiveItem(null);
      setClosing(false);
    }, EXIT_ANIM_MS);
  }, [activeItem, closing]);

  // Dequeue next notification when idle
  useEffect(() => {
    if (activeItem || queue.length === 0) return;

    const next = queue[0];
    const fromSameFriend = queue.filter((q) => q.fromUserId === next.fromUserId);
    const ids = fromSameFriend.map((q) => q.id);
    setQueue(queue.filter((q) => q.fromUserId !== next.fromUserId));
    setActiveItem({ ...next, ids });
    setClosing(false);

    // Mark seen right away so quick tab switches never re-fetch the same row
    void dismissIncomingInteractionsInCloud(ids);
    playShkoyachPopupChime();
  }, [activeItem, queue]);

  // Auto-dismiss timer (~4.5s)
  useEffect(() => {
    if (!activeItem || closing) return;

    autoTimerRef.current = window.setTimeout(() => {
      dismissActive(false);
    }, AUTO_DISMISS_MS);

    return () => {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [activeItem, closing, dismissActive]);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
      }
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  if (!enabled || !activeItem) return null;

  return (
    <div
      style={{
        bottom:
          mode === 'home'
            ? 'calc(5.85rem + env(safe-area-inset-bottom, 0px))'
            : 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-x-0 z-[60] flex justify-center px-4 pointer-events-none"
    >
      <div
        className={`relative pointer-events-auto max-w-[360px] w-full flex justify-center ${
          closing
            ? 'animate-shkoyach-balloon-out'
            : 'animate-shkoyach-balloon-in'
        }`}
      >
        {/* Golden & Emerald Geometric Sparkles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 overflow-visible"
        >
          {BALLOON_SPARKLES.map((sp) => (
            <span
              key={sp.id}
              style={
                {
                  left: sp.startX,
                  top: sp.startY,
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 8px ${sp.color}`,
                  '--sk-dx': sp.dx,
                  '--sk-dy': sp.dy,
                  '--sk-dx-end': sp.dxEnd,
                  '--sk-dy-end': sp.dyEnd,
                  '--sk-dur': sp.dur,
                  '--sk-delay': sp.delay,
                } as CSSProperties
              }
              className={`absolute animate-shkoyach-sparkle ${
                sp.shape === 'diamond' ? 'rotate-45 rounded-[1.5px]' : 'rounded-full'
              }`}
            />
          ))}
        </div>

        {/* Joyful Bouncy Warm Cream Balloon Card */}
        <button
          type="button"
          onClick={() => dismissActive(true)}
          aria-label={HE.chavura.shkoyachPopupDismissAria}
          className={`relative kviyus-shkoyach-popup-card px-4 py-3 flex items-center gap-3 text-start cursor-pointer focus:outline-none active:scale-[0.98] transition-transform ${
            closing ? '' : 'animate-shkoyach-balloon-float'
          }`}
        >
          {/* Sender Avatar with Periwinkle ThumbsUp Crest */}
          <div className="relative shrink-0">
            <MemberAvatar
              userId={activeItem.fromUserId}
              displayName={activeItem.senderName}
              avatarUrl={activeItem.senderAvatarUrl}
              size="md"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-1 -end-1 w-5 h-5 rounded-full bg-kviyus-success border-2 border-kviyus-surface text-kviyus-surface flex items-center justify-center shadow-sm"
            >
              <ThumbsUp className="w-2.5 h-2.5" strokeWidth={2.2} />
            </span>
          </div>

          <div className="flex flex-col min-w-0">
            <span className="font-ui font-medium text-[1rem] leading-snug text-kviyus-fg">
              {HE.chavura.incomingShkoyachPopup(activeItem.senderName)}
              {activeItem.ids.length > 1 && (
                <span className="ms-1.5 inline-block rounded-full bg-kviyus-today px-2 text-sm tabular-nums">
                  {HE.chavura.shkoyachCount(activeItem.ids.length)}
                </span>
              )}
            </span>
          </div>

          <img
            src="/illustrations/cloud-success.png"
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="w-11 h-11 object-contain shrink-0 ms-0.5 select-none pointer-events-none animate-encourage-pop"
          />
        </button>
      </div>
    </div>
  );
}
