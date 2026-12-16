import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Hand,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  UserPlus,
  X,
} from 'lucide-react';
import { HE } from '../i18n/he';
import {
  claimChavuraChestInCloud,
  fetchChavuraShabbatNotes,
  fetchChavuraWeeklyDashboard,
  leaveChavuraInCloud,
  publishShabbatNoteInCloud,
  toggleShabbatNoteLikeInCloud,
  updateChavuraDetailsInCloud,
} from '../services/chavuraService';
import { normalizeParashaKey } from '../services/sefaria';
import type {
  AppSettingsConfig,
  ChavuraInfo,
  ChavuraWeeklyDashboard,
  ParashaCalendarData,
  ShabbatNoteItem,
} from '../types';
import {
  playChestPeek,
  playChestRattle,
  playClick,
  playLocked,
  playStamp,
  playWave,
} from '../utils/sound';
import { ChavuraEmptyState } from './ChavuraEmptyState';
import { SingleFlameProgress } from './FlameProgress';
import type { ViewportPoint } from './FlyingPearls';
import { MemberAvatar } from './MemberAvatar';
import { ParchmentScrollDedication } from './ParchmentScrollDedication';
import { ShabbatNotesDeck } from './ShabbatNotesDeck';

interface ChavuraScreenProps {
  userId: string | null;
  isLocalMode: boolean;
  currentWeekParasha: ParashaCalendarData;
  appSettings: AppSettingsConfig;
  currentPearlsBalance: number;
  studyingUserIds: Set<string>;
  externalNoticeToast?: string | null;
  onClearExternalNotice?: () => void;
  onInitialLoadComplete?: () => void;
  onChavuraIdChanged: (chavuraId: string | null) => void;
  onOpenChavuraChestCelebration: (options: {
    initialPearls: number;
    bonusPearls: number;
    nextPearlsBalance: number;
  }) => void;
  onLaunchNoteRewardPearls: (options: {
    pearlsAwarded: number;
    nextPearlsBalance: number;
    originPoint: ViewportPoint;
  }) => void;
}

export function ChavuraScreen({
  userId,
  isLocalMode,
  currentWeekParasha,
  appSettings,
  currentPearlsBalance,
  studyingUserIds,
  externalNoticeToast,
  onClearExternalNotice,
  onInitialLoadComplete,
  onChavuraIdChanged,
  onOpenChavuraChestCelebration,
  onLaunchNoteRewardPearls,
}: ChavuraScreenProps) {
  const currentParashaKey = normalizeParashaKey(currentWeekParasha.englishName);

  const [loading, setLoading] = useState(true);
  const initialSignaledRef = useRef(false);
  const onInitialLoadCompleteRef = useRef(onInitialLoadComplete);
  onInitialLoadCompleteRef.current = onInitialLoadComplete;

  const [dashboard, setDashboard] = useState<ChavuraWeeklyDashboard | null>(
    null
  );
  const [notes, setNotes] = useState<ShabbatNoteItem[]>([]);
  const [hasClaimedNoteReward, setHasClaimedNoteReward] = useState(false);

  // Floating Ark Tap-to-Peek & Explain Modal State
  const [chestPeeking, setChestPeeking] = useState(false);
  const [chestPeekNonce, setChestPeekNonce] = useState(0);
  const [chestExplainOpen, setChestExplainOpen] = useState(false);
  const chestPeekTimerRef = useRef<number | null>(null);
  const chestExplainTimerRef = useRef<number | null>(null);

  // Live Studying Call Tooltip State (member userId)
  const [openCallTooltipUserId, setOpenCallTooltipUserId] = useState<
    string | null
  >(null);
  const callTooltipTimerRef = useRef<number | null>(null);

  // Header Popovers & Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDedication, setEditDedication] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leavingGroup, setLeavingGroup] = useState(false);
  const [claimingChest, setClaimingChest] = useState(false);

  // Playful wave-wiggle tap animation state on member waving hand button
  const [wavingMember, setWavingMember] = useState<{
    userId: string;
    nonce: number;
  } | null>(null);
  const waveTimerRef = useRef<number | null>(null);

  // Floating toast state (supports optional WhatsApp 1-tap follow-up CTA for 6s)
  const [floatingToast, setFloatingToast] = useState<{
    text: string;
    whatsappUrl?: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const signalInitialReady = useCallback(() => {
    if (!initialSignaledRef.current) {
      initialSignaledRef.current = true;
      onInitialLoadCompleteRef.current?.();
    }
  }, []);

  const showFloatingToast = useCallback(
    (text: string, whatsappUrl?: string, durationMs = 3200) => {
      setFloatingToast({ text, whatsappUrl });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setFloatingToast(null);
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (chestPeekTimerRef.current !== null) {
        window.clearTimeout(chestPeekTimerRef.current);
      }
      if (chestExplainTimerRef.current !== null) {
        window.clearTimeout(chestExplainTimerRef.current);
      }
      if (callTooltipTimerRef.current !== null) {
        window.clearTimeout(callTooltipTimerRef.current);
      }
      if (waveTimerRef.current !== null) {
        window.clearTimeout(waveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!chestExplainOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChestExplainOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [chestExplainOpen]);

  useEffect(() => {
    if (externalNoticeToast) {
      showFloatingToast(externalNoticeToast, undefined, 3600);
      onClearExternalNotice?.();
    }
  }, [externalNoticeToast, onClearExternalNotice, showFloatingToast]);

  const loadAllChavuraData = useCallback(
    async (silent = false) => {
      if (!userId || isLocalMode) {
        setDashboard(null);
        onChavuraIdChanged(null);
        setLoading(false);
        signalInitialReady();
        return;
      }

      if (!silent) {
        setLoading(true);
      }

      const dash = await fetchChavuraWeeklyDashboard({
        userId,
        parashaKey: currentParashaKey,
        fallbackGroupChestPearls: appSettings.groupChestPearls,
      });

      if (!dash) {
        setDashboard(null);
        setNotes([]);
        onChavuraIdChanged(null);
        setLoading(false);
        signalInitialReady();
        return;
      }

      setDashboard(dash);
      onChavuraIdChanged(dash.chavura.id);

      const notesBundle = await fetchChavuraShabbatNotes({
        chavuraId: dash.chavura.id,
        parashaKey: currentParashaKey,
        currentUserId: userId,
      });

      setNotes(notesBundle.notes);
      setHasClaimedNoteReward(notesBundle.hasClaimedWeeklyNoteReward);
      setLoading(false);
      signalInitialReady();
    },
    [
      userId,
      isLocalMode,
      currentParashaKey,
      appSettings.groupChestPearls,
      onChavuraIdChanged,
      signalInitialReady,
    ]
  );

  useEffect(() => {
    void loadAllChavuraData(false);
  }, [loadAllChavuraData]);

  const handleCopyInviteCode = async (code: string) => {
    playClick();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const buildWhatsappInviteHref = (chavura: ChavuraInfo): string => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const joinUrl = `${origin}/?join=${chavura.inviteCode}`;
    const msg = HE.chavura.whatsappInviteText(
      chavura.name,
      chavura.inviteCode,
      joinUrl
    );
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleOpenEditGroup = () => {
    if (!dashboard) return;
    playClick();
    setInviteOpen(false);
    setEditName(dashboard.chavura.name);
    setEditDedication(dashboard.chavura.dedication ?? '');
    setEditModalOpen(true);
  };

  const handleSaveGroupDetails = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!dashboard || savingGroup) return;
    const trimmedName = editName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 40) {
      playLocked();
      return;
    }

    playClick();
    setSavingGroup(true);
    const ok = await updateChavuraDetailsInCloud({
      chavuraId: dashboard.chavura.id,
      name: trimmedName,
      dedication: editDedication.trim(),
      studyTime: dashboard.chavura.studyTime ?? '',
    });
    setSavingGroup(false);

    if (ok) {
      playStamp();
      setEditModalOpen(false);
      showFloatingToast(HE.chavura.groupUpdatedToast);
      await loadAllChavuraData(true);
    } else {
      playLocked();
    }
  };

  const handleConfirmLeaveGroup = async () => {
    if (!dashboard || leavingGroup) return;
    playClick();
    setLeavingGroup(true);
    const ok = await leaveChavuraInCloud(dashboard.chavura.id);
    setLeavingGroup(false);
    setLeaveConfirmOpen(false);

    if (ok) {
      setDashboard(null);
      setNotes([]);
      onChavuraIdChanged(null);
      showFloatingToast(HE.chavura.leftGroupToast);
    } else {
      playLocked();
    }
  };

  const handleTapClaimChavuraTreasure = async () => {
    if (!dashboard || !userId || claimingChest) return;
    playClick();
    setClaimingChest(true);

    const prevPearls = currentPearlsBalance;
    const bonusTarget = dashboard.groupChestPearls;

    const res = await claimChavuraChestInCloud({
      userId,
      chavuraId: dashboard.chavura.id,
      parashaKey: currentParashaKey,
      expectedBonusPearls: bonusTarget,
      prevPearlsBalance: prevPearls,
    });

    setClaimingChest(false);

    if (!res.ok) {
      playLocked();
      return;
    }

    setDashboard((prev) =>
      prev ? { ...prev, myChestClaimed: true } : prev
    );

    onOpenChavuraChestCelebration({
      initialPearls: prevPearls,
      bonusPearls: res.pearlsAwarded,
      nextPearlsBalance: res.nextPearlsBalance,
    });
  };

  const handleTapFloatingChest = (canClaimNow: boolean) => {
    if (canClaimNow) {
      playChestPeek();
    } else {
      playChestRattle();
    }
    setChestPeeking(true);
    setChestPeekNonce((n) => n + 1);

    if (chestPeekTimerRef.current !== null) {
      window.clearTimeout(chestPeekTimerRef.current);
    }
    chestPeekTimerRef.current = window.setTimeout(() => {
      setChestPeeking(false);
    }, 780);

    if (chestExplainTimerRef.current !== null) {
      window.clearTimeout(chestExplainTimerRef.current);
      chestExplainTimerRef.current = null;
    }

    if (canClaimNow) {
      void handleTapClaimChavuraTreasure();
      return;
    }

    chestExplainTimerRef.current = window.setTimeout(() => {
      setChestExplainOpen(true);
    }, 260);
  };

  const handleToggleCallTooltip = (targetUserId: string) => {
    playClick();
    setOpenCallTooltipUserId((prev) => {
      const next = prev === targetUserId ? null : targetUserId;
      if (callTooltipTimerRef.current !== null) {
        window.clearTimeout(callTooltipTimerRef.current);
        callTooltipTimerRef.current = null;
      }
      if (next) {
        callTooltipTimerRef.current = window.setTimeout(() => {
          setOpenCallTooltipUserId(null);
        }, 3200);
      }
      return next;
    });
  };

  const buildWhatsappWaveHref = (memberDisplayName: string): string => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const msg = HE.chavura.whatsappWaveText(memberDisplayName, origin);
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleTapWaveMember = (targetUserId: string) => {
    playWave();
    setWavingMember((prev) => ({
      userId: targetUserId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    if (waveTimerRef.current !== null) {
      window.clearTimeout(waveTimerRef.current);
    }
    waveTimerRef.current = window.setTimeout(() => {
      setWavingMember((prev) =>
        prev?.userId === targetUserId ? null : prev
      );
    }, 560);
  };

  const handlePublishNote = async (
    content: string,
    existingNoteId: string | null,
    originPoint: ViewportPoint
  ): Promise<boolean> => {
    if (!dashboard || !userId) return false;

    const res = await publishShabbatNoteInCloud({
      chavuraId: dashboard.chavura.id,
      userId,
      parashaKey: currentParashaKey,
      content,
      existingNoteId,
      noteRewardPearls: appSettings.shabbatNotePearls,
      currentPearlsBalance,
    });

    if (!res.ok) return false;

    if (res.pearlsAwarded > 0) {
      setHasClaimedNoteReward(true);
      onLaunchNoteRewardPearls({
        pearlsAwarded: res.pearlsAwarded,
        nextPearlsBalance: res.nextPearlsBalance,
        originPoint,
      });
    } else {
      playStamp();
    }

    showFloatingToast(
      existingNoteId
        ? HE.chavura.noteUpdatedToast
        : HE.chavura.notePublishedToast
    );

    const refreshed = await fetchChavuraShabbatNotes({
      chavuraId: dashboard.chavura.id,
      parashaKey: currentParashaKey,
      currentUserId: userId,
    });
    setNotes(refreshed.notes);
    setHasClaimedNoteReward(refreshed.hasClaimedWeeklyNoteReward);

    if (res.pearlsAwarded > 0) {
      void loadAllChavuraData(true);
    }

    return true;
  };

  const handleToggleNoteLike = async (
    noteId: string,
    currentlyLiked: boolean
  ) => {
    if (!userId) return;

    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const delta = currentlyLiked ? -1 : 1;
        return {
          ...n,
          likedByMe: !currentlyLiked,
          likesCount: Math.max(0, n.likesCount + delta),
        };
      })
    );

    const ok = await toggleShabbatNoteLikeInCloud({
      noteId,
      userId,
      currentlyLiked,
    });

    if (!ok && dashboard) {
      const refreshed = await fetchChavuraShabbatNotes({
        chavuraId: dashboard.chavura.id,
        parashaKey: currentParashaKey,
        currentUserId: userId,
      });
      setNotes(refreshed.notes);
    }
  };

  if (isLocalMode || !userId) {
    return (
      <ChavuraEmptyState
        isLocalMode
        onGroupEntered={() => undefined}
      />
    );
  }

  // While CloudTransition curtains are closed & data loads, render zero loading text
  if (loading) {
    return <main className="relative z-10 flex-1 overflow-x-hidden" />;
  }

  if (!dashboard) {
    return (
      <>
        {floatingToast && (
          <div className="fixed bottom-[86px] inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
            <div className="pointer-events-auto bg-kviyus-fg text-kviyus-surface px-4 py-2.5 rounded-2xl shadow-soft-card text-xs font-medium flex items-center gap-2.5 animate-stamp-pop">
              <span>{floatingToast.text}</span>
            </div>
          </div>
        )}

        <ChavuraEmptyState
          onGroupEntered={(chavura, mode) => {
            if (chavura) {
              showFloatingToast(
                mode === 'joined'
                  ? HE.chavura.welcomeJoinedToast(chavura.name)
                  : HE.chavura.welcomeCreatedToast(chavura.name)
              );
            }
            void loadAllChavuraData(true);
          }}
        />
      </>
    );
  }

  const {
    chavura,
    myRole,
    totalAliyotCompleted,
    targetAliyot,
    myWeeklyAliyotCount,
    myChestClaimed,
    groupChestPearls,
    members,
  } = dashboard;

  const goalReached = totalAliyotCompleted >= targetAliyot;
  const canClaimTreasureNow =
    goalReached && myWeeklyAliyotCount >= 1 && !myChestClaimed;

  return (
    <main className="relative z-10 flex-1 flex flex-col gap-6 px-5 pt-2 pb-36 w-full max-w-full overflow-x-hidden">
      {/* Sleek Floating Action Toast Above Bottom Nav (with optional 1-tap WhatsApp share) */}
      {floatingToast && (
        <div className="fixed bottom-[88px] inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-[392px] bg-kviyus-fg/95 backdrop-blur-md text-kviyus-surface px-4 py-2.5 rounded-2xl shadow-[0_14px_34px_rgba(58,60,102,0.28)] flex items-center justify-between gap-2.5 animate-stamp-pop">
            <span className="text-xs font-medium truncate">
              {floatingToast.text}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {floatingToast.whatsappUrl && (
                <a
                  href={floatingToast.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playClick();
                    setFloatingToast(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-success text-white text-[11px] font-medium inline-flex items-center gap-1.5 hover:bg-success-hover transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{HE.chavura.sendAlsoWhatsappBtn}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setFloatingToast(null)}
                aria-label={HE.chavura.dismissBannerAria}
                className="w-6 h-6 rounded-full bg-white/15 text-kviyus-surface/80 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 1 — AIRY GROUP HEADER + WARM PARCHMENT SCROLL DEDICATION */}
      <header className="relative flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-ui font-medium text-[2rem] leading-[1.15] tracking-tight text-kviyus-fg text-start min-w-0 flex-1 break-words">
            {chavura.name}
          </h1>

          {/* Clean Frosted Circular Corner Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setInviteOpen((v) => !v);
                setCopiedCode(false);
              }}
              aria-label={HE.chavura.inviteAria}
              aria-expanded={inviteOpen}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50 ${
                inviteOpen
                  ? 'bg-kviyus-fg text-kviyus-surface shadow-[0_6px_18px_rgba(58,60,102,0.22)]'
                  : 'kviyus-icon-circle'
              }`}
            >
              <UserPlus className="w-[19px] h-[19px]" strokeWidth={1.75} />
            </button>

            {myRole === 'leader' && (
              <button
                type="button"
                onClick={handleOpenEditGroup}
                aria-label={HE.chavura.editGroupAria}
                className="w-11 h-11 rounded-full kviyus-icon-circle flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50"
              >
                <Pencil className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick();
                setInviteOpen(false);
                setLeaveConfirmOpen(true);
              }}
              aria-label={HE.chavura.leaveGroupAria}
              className="w-11 h-11 rounded-full kviyus-icon-circle hover:text-kviyus-coral flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50"
            >
              <LogOut className="w-[19px] h-[19px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Clean Airy Invite Popover */}
        {inviteOpen && (
          <div className="kviyus-popover p-4 flex flex-col gap-3 animate-stamp-pop text-kviyus-fg">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-kviyus-muted">
                {HE.chavura.inviteCodeTitle}
              </span>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setInviteOpen(false);
                }}
                aria-label={HE.chavura.cancelBtn}
                className="w-7 h-7 rounded-full bg-kviyus-sky/60 text-kviyus-fg hover:bg-kviyus-sky flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-kviyus-bg/85 border border-kviyus-sky/80 rounded-2xl px-4 py-2.5">
              <span
                dir="ltr"
                className="font-ui text-lg font-medium tracking-[0.24em] text-kviyus-fg select-all"
              >
                {chavura.inviteCode}
              </span>

              <button
                type="button"
                onClick={() => {
                  void handleCopyInviteCode(chavura.inviteCode);
                }}
                className="px-3 py-1.5 rounded-xl bg-kviyus-surface border border-kviyus-sky text-xs font-medium text-kviyus-fg inline-flex items-center gap-1.5 hover:bg-white transition-colors"
              >
                {copiedCode ? (
                  <Check
                    className="w-3.5 h-3.5 text-kviyus-success"
                    strokeWidth={2}
                  />
                ) : (
                  <Copy
                    className="w-3.5 h-3.5 text-kviyus-fg"
                    strokeWidth={1.75}
                  />
                )}
                <span>
                  {copiedCode
                    ? HE.chavura.copiedCodeBtn
                    : HE.chavura.copyCodeBtn}
                </span>
              </button>
            </div>

            <a
              href={buildWhatsappInviteHref(chavura)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playClick()}
              className="glow-button w-full !h-[46px] !text-sm !rounded-2xl"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
              <span>{HE.chavura.whatsappInviteBtn}</span>
            </a>
          </div>
        )}

        {/* Warm Cream Parchment Scroll Dedication */}
        {chavura.dedication && (
          <ParchmentScrollDedication dedication={chavura.dedication} />
        )}
      </header>

      {/* SECTION 2 — CHAVURA WEEKLY TREASURE ARK + FIERY WEBGL LIVING FLAME BAR */}
      <section className="relative flex flex-col items-center gap-4 pt-1 pb-2 overflow-visible">
        {/* Illustrated Ark Floating Gently in Soft Glory Clouds */}
        <div className="relative w-full flex items-center justify-center pt-2 pb-1">
          {/* Strictly Clipped Soft Clouds Backdrop (Zero Horizontal Overflow) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src="/illustrations/glory-cloud-1.png"
              alt=""
              loading="eager"
              decoding="async"
              className="absolute -start-10 top-4 w-[165px] opacity-85 animate-cloud-drift select-none"
            />
            <img
              src="/illustrations/glory-cloud-2.png"
              alt=""
              loading="eager"
              decoding="async"
              className="absolute -end-10 -top-2 w-[150px] opacity-80 animate-cloud-drift-reverse select-none"
            />
          </div>

          {/* Warm Radiant Halo Behind Ark (Illuminated Golden Glow When Goal Reached & Ready) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full kviyus-ark-halo transition-opacity duration-300 ${
              canClaimTreasureNow
                ? 'w-64 h-64 animate-chest-beacon opacity-100'
                : 'w-48 h-48 animate-aura-pulse opacity-85'
            }`}
          />

          <button
            type="button"
            disabled={claimingChest}
            onClick={() => handleTapFloatingChest(canClaimTreasureNow)}
            aria-label={HE.chavura.treasureChestTapAria}
            className="relative z-10 flex flex-col items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50 rounded-3xl transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97]"
          >
            <div
              key={chestPeeking ? `peek-${chestPeekNonce}` : 'ark-idle'}
              className={
                chestPeeking
                  ? 'animate-chavura-chest-peek-wobble'
                  : canClaimTreasureNow
                  ? 'animate-chest-invite-bounce'
                  : 'animate-parasha-chest-float'
              }
            >
              <img
                src="/illustrations/ark.png"
                alt={HE.chavura.treasureParashaTitle(
                  currentWeekParasha.hebrewName
                )}
                loading="eager"
                decoding="async"
                className={`relative z-10 w-[178px] sm:w-[190px] h-auto object-contain select-none ${
                  canClaimTreasureNow
                    ? 'drop-shadow-[0_14px_30px_rgba(248,217,168,0.85)]'
                    : 'drop-shadow-[0_10px_22px_rgba(248,217,168,0.45)]'
                }`}
              />
            </div>

            {/* Soft Glory Cloud Cradle Overlapping Base of Ark */}
            <img
              src="/illustrations/glory-cloud-3.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="pointer-events-none select-none relative z-20 -mt-10 w-[238px] sm:w-[254px] h-auto object-contain opacity-95"
            />
          </button>
        </div>

        {/* Fiery WebGL Living Flame Bar + Unmistakable Shared Group Goal Label */}
        <div className="relative z-10 w-full flex flex-col items-center gap-2 overflow-visible px-0.5">
          <SingleFlameProgress
            value={totalAliyotCompleted}
            total={Math.max(1, targetAliyot)}
            ariaLabel={HE.chavura.treasureProgressAria}
            ariaValueText={HE.chavura.treasureWeeklyLabel(
              totalAliyotCompleted,
              targetAliyot
            )}
          />

          <span className="text-[0.95rem] font-medium text-kviyus-fg tabular-nums tracking-tight">
            {HE.chavura.treasureWeeklyLabel(totalAliyotCompleted, targetAliyot)}
          </span>
        </div>

        {/* Ready Claim CTA / Claimed Pill / Quiet 1-Aliyah Requirement */}
        {myChestClaimed ? (
          <div className="relative z-10 px-4 py-1.5 rounded-full bg-kviyus-surface/90 border border-kviyus-success/45 shadow-sm inline-flex items-center gap-1.5">
            <Check
              className="w-4 h-4 text-kviyus-success"
              strokeWidth={2.2}
            />
            <span className="text-xs font-medium text-kviyus-fg">
              {HE.chavura.treasureClaimedBadge}
            </span>
          </div>
        ) : canClaimTreasureNow ? (
          <button
            type="button"
            disabled={claimingChest}
            onClick={() => {
              void handleTapClaimChavuraTreasure();
            }}
            className="glow-button relative z-10 w-full"
          >
            <img
              src="/illustrations/gem.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="w-6 h-6 object-contain shrink-0 gem-subtle-glow"
            />
            <span>
              {claimingChest
                ? HE.chavura.openingTreasureBtn
                : HE.chavura.openTreasureHeroBtn}
            </span>
          </button>
        ) : goalReached && myWeeklyAliyotCount === 0 ? (
          <span className="relative z-10 px-4 py-1.5 rounded-full bg-kviyus-surface/90 border border-kviyus-today text-xs font-medium text-kviyus-fg shadow-sm">
            {HE.chavura.needOneAliyahHint}
          </span>
        ) : null}
      </section>

      {/* SECTION 3 — BREATHABLE MEMBER CARDS, EXTERNAL RANKING, LIVE GREEN + WIGGLING PHONE, ICON-ONLY WAVING HAND WHATSAPP */}
      <section className="flex flex-col gap-3">
        {members.map((member, index) => {
          const rank = index + 1;
          const isMe = member.userId === userId;
          const isLiveStudying = studyingUserIds.has(member.userId);
          const isCallTooltipOpen = openCallTooltipUserId === member.userId;
          const isWaving = wavingMember?.userId === member.userId;

          const cardTierClass =
            rank === 1
              ? 'kviyus-member-card-1'
              : rank === 2
              ? 'kviyus-member-card-2'
              : rank === 3
              ? 'kviyus-member-card-3'
              : 'kviyus-member-card';

          const externalRankColorClass =
            rank === 1
              ? 'text-[#B57B22] font-medium text-[1.05rem]'
              : rank === 2
              ? 'text-kviyus-fg font-medium text-[1rem]'
              : rank === 3
              ? 'text-[#9F6344] font-medium text-[1rem]'
              : 'text-kviyus-muted font-normal text-[0.95rem]';

          return (
            <div
              key={member.userId}
              className="flex items-center gap-3 w-full"
            >
              {/* Crisp External Rank Number Outside on Start Margin */}
              <span
                aria-hidden="true"
                className={`w-5 text-center tabular-nums shrink-0 select-none ${externalRankColorClass}`}
              >
                {rank}
              </span>

              {/* Breathable Cream Member Card */}
              <div
                className={`relative flex-1 min-w-0 ${cardTierClass} px-4 py-3.5 flex items-center justify-between gap-3`}
              >
                {/* Start Side: Avatar + Stacked Name/Live Studying + Weekly Pearls */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <MemberAvatar
                    userId={member.userId}
                    displayName={member.displayName}
                    avatarUrl={member.avatarUrl}
                    size="md"
                    isStudyingLive={false}
                  />

                  <div className="flex flex-col min-w-0 gap-0.5 text-start">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[1rem] font-medium leading-snug text-kviyus-fg truncate">
                        {member.displayName}
                      </span>

                      {isLiveStudying && (
                        <div className="relative inline-flex items-center shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleCallTooltip(member.userId)
                            }
                            aria-label={HE.chavura.studyingCallAria(
                              member.displayName
                            )}
                            title={HE.chavura.studyingCallTooltip}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-success-soft border border-success/45 text-success-lip hover:bg-success/15 transition-colors focus:outline-none"
                          >
                            {/* Live Glowing Emerald Dot */}
                            <span className="relative inline-flex items-center justify-center w-2 h-2 shrink-0">
                              <span className="absolute -inset-0.5 rounded-full bg-success animate-live-ping" />
                              <span className="relative w-2 h-2 rounded-full live-emerald-orb animate-live-twinkle" />
                            </span>

                            {/* Wiggling Phone Icon */}
                            <Phone
                              size={13}
                              strokeWidth={1.75}
                              className="text-success-lip animate-phone-wiggle shrink-0"
                            />
                          </button>

                          {isCallTooltipOpen && (
                            <div
                              role="tooltip"
                              className="absolute bottom-[calc(100%+8px)] start-0 z-30 w-max max-w-[215px] rounded-2xl bg-kviyus-fg text-kviyus-surface px-3 py-1.5 text-[11px] font-medium leading-snug shadow-soft-card animate-stamp-pop text-start"
                            >
                              {HE.chavura.studyingCallTooltip}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Single Weekly Pearls Metric with Prominent Illustrated Gem */}
                    <div className="flex items-center gap-1.5">
                      <img
                        src="/illustrations/gem.png"
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className="w-[23px] h-[23px] object-contain shrink-0 gem-subtle-glow"
                      />
                      <span className="text-[0.95rem] font-normal text-kviyus-muted tabular-nums leading-none">
                        {member.weeklyPearls}
                      </span>
                    </div>
                  </div>
                </div>

                {/* End Side: Clean Icon-Only Waving Hand WhatsApp Button (Friends Only) */}
                {!isMe && (
                  <a
                    href={buildWhatsappWaveHref(member.displayName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleTapWaveMember(member.userId)}
                    aria-label={HE.chavura.waveInviteAria(member.displayName)}
                    className="kviyus-wave-btn w-11 h-11 flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50"
                  >
                    <Hand
                      key={isWaving ? `wave-${wavingMember.nonce}` : 'wave-idle'}
                      className={`w-5 h-5 wave-hand-icon ${
                        isWaving ? 'animate-hand-wave-wiggle' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* SECTION 4 — CLEAN INLINE "רעיון על הפרשה" HORIZONTAL STRIP */}
      <ShabbatNotesDeck
        notes={notes}
        currentUserId={userId}
        hasClaimedWeeklyNoteReward={hasClaimedNoteReward}
        shabbatNotePearls={appSettings.shabbatNotePearls}
        studyingUserIds={studyingUserIds}
        onPublishNote={handlePublishNote}
        onToggleLike={handleToggleNoteLike}
      />

      {/* TAP-TO-EXPLAIN CHAVURA TREASURE MODAL (matching group-screen-treasure.png) */}
      {chestExplainOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 animate-modal-scrim-in"
          onClick={() => {
            playClick();
            setChestExplainOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={HE.chavura.treasureParashaTitle(
              currentWeekParasha.hebrewName
            )}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[342px] kviyus-modal-card px-6 pb-6 pt-3 mt-16 flex flex-col items-center text-center animate-card-spring-enter"
          >
            <img
              src="/illustrations/cloud-ark.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="-mt-28 mb-1 w-[258px] max-w-[88%] h-auto object-contain select-none pointer-events-none relative z-10"
            />

            <h3 className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg">
              {HE.chavura.treasureParashaTitle(currentWeekParasha.hebrewName)}
            </h3>

            <p className="mt-2.5 text-[1rem] font-normal leading-relaxed text-kviyus-fg/85">
              {HE.chavura.treasureExplainBody(targetAliyot, groupChestPearls)}
            </p>

            <button
              type="button"
              onClick={() => {
                playClick();
                setChestExplainOpen(false);
              }}
              className="glow-button mt-6 w-full"
            >
              {HE.chavura.closeModalBtn}
            </button>
          </div>
        </div>
      )}

      {/* Leader Edit Chavura Details Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center kviyus-modal-scrim px-4 py-5 animate-modal-scrim-in"
          onClick={() => {
            if (!savingGroup) setEditModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={HE.chavura.editGroupTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[396px] kviyus-modal-card p-6 flex flex-col gap-4 animate-card-spring-enter text-start"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-ui font-medium text-[1.4rem] leading-tight text-kviyus-fg">
                {HE.chavura.editGroupTitle}
              </h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                aria-label={HE.chavura.cancelBtn}
                className="w-9 h-9 rounded-full bg-kviyus-sky/60 text-kviyus-fg hover:bg-kviyus-sky flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.85} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                void handleSaveGroupDetails(e);
              }}
              className="flex flex-col gap-3.5"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-chavura-name"
                  className="text-xs font-medium text-kviyus-fg"
                >
                  {HE.chavura.groupNameLabel}
                </label>
                <input
                  id="edit-chavura-name"
                  type="text"
                  maxLength={40}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-chavura-dedication"
                  className="text-xs font-medium text-kviyus-fg"
                >
                  {HE.chavura.dedicationLabel}
                </label>
                <textarea
                  id="edit-chavura-dedication"
                  rows={3}
                  maxLength={140}
                  value={editDedication}
                  onChange={(e) => setEditDedication(e.target.value)}
                  placeholder={HE.chavura.dedicationPlaceholder}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white resize-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={savingGroup}
                className="glow-button mt-1 w-full"
              >
                <Check className="w-4 h-4" strokeWidth={1.75} />
                <span>
                  {savingGroup
                    ? HE.chavura.savingGroupBtn
                    : HE.chavura.saveGroupBtn}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Quiet Leave Chavura Confirmation Modal */}
      {leaveConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 animate-modal-scrim-in"
          onClick={() => {
            if (!leavingGroup) setLeaveConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={HE.chavura.leaveGroupBtn}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] kviyus-modal-card p-6 flex flex-col gap-5 animate-card-spring-enter text-center"
          >
            <p className="text-[1.05rem] font-medium text-kviyus-fg leading-snug">
              {HE.chavura.leaveConfirmPrompt}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={leavingGroup}
                onClick={() => {
                  void handleConfirmLeaveGroup();
                }}
                className="py-3 rounded-2xl bg-kviyus-coral/25 hover:bg-kviyus-coral/40 text-kviyus-fg text-sm font-medium transition-colors"
              >
                {leavingGroup
                  ? HE.chavura.leavingBtn
                  : HE.chavura.leaveConfirmYes}
              </button>
              <button
                type="button"
                disabled={leavingGroup}
                onClick={() => {
                  playClick();
                  setLeaveConfirmOpen(false);
                }}
                className="py-3 rounded-2xl bg-kviyus-sky/60 hover:bg-kviyus-sky text-kviyus-fg text-sm font-medium transition-colors"
              >
                {HE.chavura.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
