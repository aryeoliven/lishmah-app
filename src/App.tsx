import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { BottomNavPill } from './components/BottomNavPill';
import { ChavuraScreen } from './components/ChavuraScreen';
import {
  CloudTransition,
  type CloudTransitionPhase,
} from './components/CloudTransition';
import { AboutModal } from './components/AboutModal';
import { FeedbackModal } from './components/FeedbackModal';
import { InviteModal } from './components/InviteModal';
import { InviteRewardNotice } from './components/InviteRewardNotice';
import { FlyingPearls, type ViewportPoint } from './components/FlyingPearls';
import { ParashaArchiveModal } from './components/ParashaArchiveModal';
import { ParashaBanner } from './components/ParashaBanner';
import { QuizScreen } from './components/QuizScreen';
import { ShabbatChestModal } from './components/ShabbatChestModal';
import { ShkoyachPopup } from './components/ShkoyachPopup';
import { ShopScreen } from './components/ShopScreen';
import { SteppingPath } from './components/SteppingPath';
import { StudyScreen } from './components/StudyScreen';
import { TopStatsBar } from './components/TopStatsBar';
import { FALLBACK_CALENDAR } from './data/fallbackParasha';
import { HE } from './i18n/he';
import { useTextEdits } from './i18n/textEdits';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  capturePendingJoinCodeFromUrl,
  clearPendingJoinCode,
  fetchMyChavuraMembership,
  joinChavuraByCode,
} from './services/chavuraService';
import {
  adminMarkSevenAliyotInCloud,
  adminResetParashaInCloud,
  fetchAndReconcileCloudState,
  removeUserAvatarInCloud,
  syncAliyahCompletionToCloud,
  syncParashaChestClaimToCloud,
  uploadUserAvatarToCloud,
} from './services/progressService';
import { logVisit } from './services/usageService';
import {
  fetchStepVerses,
  fetchWeeklyParasha,
  normalizeParashaKey,
} from './services/sefaria';
import type {
  AppSettingsConfig,
  CompletionEvaluation,
  FeedbackScreen,
  NavTab,
  ParashaCalendarData,
  StepNumber,
  UserProgress,
  VerseData,
  VerseFontSizeStep,
} from './types';
import { preloadStaticIllustrations } from './utils/preloadAssets';
import {
  playLocked,
  playNavigate,
  playPearlTick,
  playVictoryFanfare,
  setMusicContext,
} from './utils/sound';
import {
  ALL_SEVEN_STEPS,
  claimParashaChest,
  getMaxUnlockedAliyah,
  getPrimaryActiveAliyah,
  loadCachedAppSettings,
  loadUserProgress,
  recordAliyahCompletionWithEvaluation,
  saveCachedAppSettings,
  saveUserProgress,
} from './utils/storage';
import { setAppBusyCheck } from './utils/appUpdate';

type AppMode = 'home' | 'study' | 'quiz';

function getSessionDisplayName(session: Session | null): string {
  if (!session?.user) return HE.account.defaultReaderName;
  const metaName =
    session.user.user_metadata?.display_name ??
    session.user.user_metadata?.full_name ??
    session.user.user_metadata?.name;
  if (typeof metaName === 'string' && metaName.trim()) {
    return metaName.trim();
  }
  const emailPrefix = session.user.email?.split('@')[0];
  return emailPrefix || HE.account.defaultReaderName;
}

export function App() {
  // Redraws the app when an admin's text edits arrive
  useTextEdits();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(
    isSupabaseConfigured
  );
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [localPreviewActive, setLocalPreviewActive] = useState(false);

  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(() =>
    capturePendingJoinCodeFromUrl()
  );
  const autoJoinRunningRef = useRef(false);
  const [chavuraExternalToast, setChavuraExternalToast] = useState<
    string | null
  >(null);
  const [chavuraRefreshKey, setChavuraRefreshKey] = useState(0);

  const [appSettings, setAppSettings] = useState<AppSettingsConfig>(() =>
    loadCachedAppSettings()
  );
  const appSettingsRef = useRef<AppSettingsConfig>(appSettings);
  appSettingsRef.current = appSettings;

  const [progress, setProgress] = useState<UserProgress>(() => {
    return loadUserProgress(null);
  });
  const progressRef = useRef<UserProgress>(progress);
  progressRef.current = progress;

  const [currentWeekParasha, setCurrentWeekParasha] =
    useState<ParashaCalendarData | null>(null);
  const [selectedPastParasha, setSelectedPastParasha] =
    useState<ParashaCalendarData | null>(null);
  const [knownPastParashiot, setKnownPastParashiot] = useState<
    ParashaCalendarData[]
  >([]);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [adminBypassDayLock, setAdminBypassDayLock] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('path');
  // Bumped on every screen change, so the top bar closes its open popover
  const [navChangeNonce, setNavChangeNonce] = useState(0);
  const [mode, setMode] = useState<AppMode>('home');

  // The screen the feedback form was opened from; null while it is closed
  const [feedbackScreen, setFeedbackScreen] = useState<FeedbackScreen | null>(
    null
  );
  const handleCloseFeedback = useCallback(() => setFeedbackScreen(null), []);
  const [aboutOpen, setAboutOpen] = useState(false);
  const handleCloseAbout = useCallback(() => setAboutOpen(false), []);

  // The invite screen opens from the pearls popover, and by itself once,
  // after the first study ever
  const [inviteOpen, setInviteOpen] = useState(false);
  const inviteAfterFirstStudyRef = useRef(false);
  const handleCloseInvite = useCallback(() => setInviteOpen(false), []);

  // Silent auto-update must never reload in the middle of learning, a quiz
  // writing feedback or reading the About screen
  const appBusyRef = useRef(false);
  appBusyRef.current =
    mode !== 'home' || feedbackScreen !== null || aboutOpen;
  useEffect(() => {
    setAppBusyCheck(() => appBusyRef.current);
  }, []);

  // Stage 3 Realtime Presence State (stays connected across Home + Study + Quiz)
  const [activeChavuraId, setActiveChavuraId] = useState<string | null>(null);
  const [studyingUserIds, setStudyingUserIds] = useState<Set<string>>(
    () => new Set()
  );
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);
  const presenceSubscribedRef = useRef(false);

  // Flying Pearls to Home/Group TopStatsBar (e.g. +3 Shabbat Note publish reward)
  const homePearlCounterRef = useRef<HTMLButtonElement>(null);
  const [homePearlImpactNonce, setHomePearlImpactNonce] = useState(0);
  const [homeFlyState, setHomeFlyState] = useState<{
    active: boolean;
    count: number;
    origins: ViewportPoint[];
    finalTargetPearls: number | null;
  }>({ active: false, count: 0, origins: [], finalTargetPearls: null });

  const [cloudPhase, setCloudPhase] = useState<CloudTransitionPhase>('idle');
  const cloudTimersRef = useRef<number[]>([]);
  const awaitingChavuraCloudRef = useRef(false);
  const chavuraLoadedForCloudRef = useRef(false);
  const cloudMinHoldReachedRef = useRef(false);

  const [selectedStep, setSelectedStep] = useState<StepNumber>(1);
  const [stepVerses, setStepVerses] = useState<VerseData[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(false);

  const [recentlyCompletedStep, setRecentlyCompletedStep] =
    useState<StepNumber | null>(null);
  const [scrollToSummitSignal, setScrollToSummitSignal] = useState(0);
  const recentBounceTimerRef = useRef<number | null>(null);

  const [chestModalState, setChestModalState] = useState<{
    open: boolean;
    kind: 'parasha' | 'chavura';
    initialPearls: number;
    bonusPearls: number;
    chavuraNextPearls?: number;
  }>({
    open: false,
    kind: 'parasha',
    initialPearls: 0,
    bonusPearls: 10,
  });

  const activeUserId = session?.user?.id ?? null;
  const isAuthenticatedAdmin = Boolean(
    session?.user && progress.isAdmin === true
  );
  const isActivelyStudying = mode === 'study' || mode === 'quiz';
  const isActivelyStudyingRef = useRef<boolean>(isActivelyStudying);
  isActivelyStudyingRef.current = isActivelyStudying;

  const activeParasha = selectedPastParasha ?? currentWeekParasha;
  const currentWeekKey = normalizeParashaKey(
    currentWeekParasha?.englishName ?? FALLBACK_CALENDAR.englishName
  );
  const activeParashaId = normalizeParashaKey(
    activeParasha?.englishName ?? FALLBACK_CALENDAR.englishName
  );
  const isPastParasha = Boolean(
    selectedPastParasha && activeParashaId !== currentWeekKey
  );

  const currentStepRecords = progress.parashaProgress[activeParashaId] ?? {};
  const isChestClaimed = Boolean(progress.claimedChests[activeParashaId]);

  const maxUnlockedStep = getMaxUnlockedAliyah();
  const primaryActiveStep: StepNumber = isPastParasha
    ? ALL_SEVEN_STEPS.find((s) => !currentStepRecords[s]?.completed) ?? 7
    : getPrimaryActiveAliyah(currentStepRecords);

  const unlockAllSteps =
    isPastParasha || (isAuthenticatedAdmin && adminBypassDayLock);

  useEffect(() => {
    document.title = HE.brand;
    preloadStaticIllustrations();
  }, []);

  // Context-aware background music volume ducking (soft ambient on Home/Chavura/Victory, whisper-quiet in Study)
  useEffect(() => {
    setMusicContext(mode === 'study' || mode === 'quiz' ? 'study' : 'ambient');
  }, [mode]);

  useEffect(() => {
    if (!isAuthenticatedAdmin) {
      setAdminOpen(false);
      setAdminBypassDayLock(false);
    }
  }, [isAuthenticatedAdmin]);

  useEffect(() => {
    return () => {
      for (const id of cloudTimersRef.current) {
        window.clearTimeout(id);
      }
      if (recentBounceTimerRef.current !== null) {
        window.clearTimeout(recentBounceTimerRef.current);
      }
    };
  }, []);

  // Listen to Supabase Auth session & PASSWORD_RECOVERY events
  useEffect(() => {
    if (!supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      if (currentSession?.user) {
        const cached = loadUserProgress(currentSession.user.id);
        const withName: UserProgress = {
          ...cached,
          displayName:
            cached.displayName !== HE.account.defaultReaderName
              ? cached.displayName
              : getSessionDisplayName(currentSession),
        };
        progressRef.current = withName;
        setProgress(withName);
      }
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);

        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        }

        if (nextSession?.user) {
          const cached = loadUserProgress(nextSession.user.id);
          const withName: UserProgress = {
            ...cached,
            displayName:
              cached.displayName !== HE.account.defaultReaderName
                ? cached.displayName
                : getSessionDisplayName(nextSession),
          };
          progressRef.current = withName;
          setProgress(withName);
        } else if (event === 'SIGNED_OUT') {
          setMode('home');
          setActiveTab('path');
          setIsPasswordRecovery(false);
          setSelectedPastParasha(null);
          setArchiveOpen(false);
          setAdminOpen(false);
          setAdminBypassDayLock(false);
          setFeedbackScreen(null);
          setAboutOpen(false);
          setInviteOpen(false);
          inviteAfterFirstStudyRef.current = false;
          setActiveChavuraId(null);
          setStudyingUserIds(new Set());
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Fetch current Israel weekly Parasha on boot & warm today's Aliyah cache
  useEffect(() => {
    let mounted = true;

    async function initParasha() {
      const calendar = await fetchWeeklyParasha();
      if (!mounted) return;
      setCurrentWeekParasha(calendar);

      const key = normalizeParashaKey(calendar.englishName);
      const warmStep = getPrimaryActiveAliyah(
        progressRef.current.parashaProgress[key] ?? {}
      );
      void fetchStepVerses(calendar, warmStep);
    }

    void initParasha();
    return () => {
      mounted = false;
    };
  }, []);

  // Reconcile authenticated user state with Supabase cloud tables whenever session or activeParashaId changes
  useEffect(() => {
    if (!session?.user || isPasswordRecovery) return;
    if (!activeParasha) return;

    const userId = session.user.id;
    const fallbackName = getSessionDisplayName(session);

    let cancelled = false;

    void fetchAndReconcileCloudState({
      userId,
      fallbackDisplayName: fallbackName,
      parashaKey: activeParashaId,
      localSnapshot: progressRef.current,
    }).then(({ progress: reconciled, settings }) => {
      if (cancelled) return;
      // Pearls that arrived while this was loading (an invite reward) stay
      const merged: UserProgress = {
        ...reconciled,
        pearls: Math.max(reconciled.pearls, progressRef.current.pearls),
      };
      progressRef.current = merged;
      setProgress(merged);
      saveUserProgress(merged, userId);
      appSettingsRef.current = settings;
      setAppSettings(settings);
    });

    return () => {
      cancelled = true;
    };
  }, [session, activeParasha, activeParashaId, isPasswordRecovery]);

  // Usage: log a visit when the app is opened or brought back to the front
  useEffect(() => {
    if (!activeUserId || isPasswordRecovery) return;
    const log = () => {
      if (document.visibilityState === 'visible') void logVisit(activeUserId);
    };
    log();
    document.addEventListener('visibilitychange', log);
    return () => document.removeEventListener('visibilitychange', log);
  }, [activeUserId, isPasswordRecovery]);

  // Pearls for friends who joined through this user's invite
  const handleInviteRewards = useCallback(
    (balance: number) => {
      const updated: UserProgress = {
        ...progressRef.current,
        pearls: Math.max(progressRef.current.pearls, balance),
      };
      progressRef.current = updated;
      setProgress(updated);
      saveUserProgress(updated, activeUserId);
      setHomePearlImpactNonce((n) => n + 1);
    },
    [activeUserId]
  );
  const getKnownPearls = useCallback(() => progressRef.current.pearls, []);

  // Discover user's Chavura membership on login so Realtime Presence works from any screen
  useEffect(() => {
    if (!activeUserId || isPasswordRecovery) {
      setActiveChavuraId(null);
      return;
    }

    let cancelled = false;
    void fetchMyChavuraMembership(activeUserId).then((membership) => {
      if (cancelled) return;
      setActiveChavuraId(membership?.chavura.id ?? null);
    });

    return () => {
      cancelled = true;
    };
  }, [activeUserId, isPasswordRecovery]);

  // Seamless 5-second WhatsApp `?join=CODE` auto-join once authenticated
  useEffect(() => {
    if (
      !activeUserId ||
      isPasswordRecovery ||
      !pendingJoinCode ||
      autoJoinRunningRef.current
    ) {
      return;
    }

    autoJoinRunningRef.current = true;
    const codeToJoin = pendingJoinCode;
    clearPendingJoinCode();
    setPendingJoinCode(null);

    void joinChavuraByCode(codeToJoin)
      .then((res) => {
        setMode('home');
        setActiveTab('group');

        if (res.ok) {
          playVictoryFanfare(false);
          if (res.chavura) {
            setActiveChavuraId(res.chavura.id);
            setChavuraExternalToast(
              HE.chavura.welcomeJoinedToast(res.chavura.name)
            );
          }
          setChavuraRefreshKey((k) => k + 1);
        } else {
          playLocked();
          setChavuraExternalToast(res.errorMessage);
          setChavuraRefreshKey((k) => k + 1);
        }
      })
      .finally(() => {
        autoJoinRunningRef.current = false;
      });
  }, [activeUserId, isPasswordRecovery, pendingJoinCode]);

  // Supabase Realtime Presence channel `chavura:${chavura.id}`
  useEffect(() => {
    const client = supabase;
    if (!client || !activeUserId || !activeChavuraId) {
      setStudyingUserIds(new Set());
      presenceSubscribedRef.current = false;
      presenceChannelRef.current = null;
      return;
    }

    const channel = client.channel(`chavura:${activeChavuraId}`, {
      config: {
        presence: {
          key: activeUserId,
        },
      },
    });

    presenceChannelRef.current = channel;
    presenceSubscribedRef.current = false;

    const pushCurrentPresence = () => {
      if (!presenceSubscribedRef.current) return;
      void channel.track({
        user_id: activeUserId,
        is_studying: isActivelyStudyingRef.current,
        updated_at: Date.now(),
      });
    };

    const syncPresenceUsers = () => {
      const state = channel.presenceState();
      const liveSet = new Set<string>();
      for (const [presenceKey, entries] of Object.entries(state)) {
        if (!Array.isArray(entries)) continue;
        for (const item of entries as Record<string, unknown>[]) {
          const uid =
            typeof item.user_id === 'string' && item.user_id
              ? item.user_id
              : presenceKey;
          if (uid && item.is_studying === true) {
            liveSet.add(uid);
          }
        }
      }
      setStudyingUserIds(liveSet);
    };

    channel
      .on('presence', { event: 'sync' }, syncPresenceUsers)
      .on('presence', { event: 'join' }, syncPresenceUsers)
      .on('presence', { event: 'leave' }, syncPresenceUsers)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          presenceSubscribedRef.current = true;
          pushCurrentPresence();
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          presenceSubscribedRef.current = false;
        }
      });

    const handleVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible') {
        pushCurrentPresence();
      }
    };

    const handlePageHide = () => {
      if (presenceSubscribedRef.current) {
        void channel.untrack();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrOnline);
    window.addEventListener('online', handleVisibilityOrOnline);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
      window.removeEventListener('online', handleVisibilityOrOnline);
      window.removeEventListener('pagehide', handlePageHide);
      if (presenceSubscribedRef.current) {
        void channel.untrack();
      }
      presenceSubscribedRef.current = false;
      presenceChannelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [activeUserId, activeChavuraId]);

  // Broadcast live studying transitions (`is_studying: true` ONLY on Study/Quiz screen)
  useEffect(() => {
    const channel = presenceChannelRef.current;
    if (!channel || !presenceSubscribedRef.current || !activeUserId) return;

    void channel.track({
      user_id: activeUserId,
      is_studying: isActivelyStudying,
      updated_at: Date.now(),
    });
  }, [isActivelyStudying, activeUserId]);

  const runCloudTransition = useCallback((onMidpointSwap: () => void) => {
    awaitingChavuraCloudRef.current = false;
    for (const id of cloudTimersRef.current) {
      window.clearTimeout(id);
    }
    cloudTimersRef.current = [];

    setCloudPhase('closing');

    const tCover = window.setTimeout(() => {
      setCloudPhase('covered');
      onMidpointSwap();
    }, 210);

    const tPart = window.setTimeout(() => {
      setCloudPhase('parting');
    }, 260);

    const tIdle = window.setTimeout(() => {
      setCloudPhase('idle');
    }, 510);

    cloudTimersRef.current.push(tCover, tPart, tIdle);
  }, []);

  const partChavuraClouds = useCallback(() => {
    if (!awaitingChavuraCloudRef.current) return;
    awaitingChavuraCloudRef.current = false;

    for (const id of cloudTimersRef.current) {
      window.clearTimeout(id);
    }
    cloudTimersRef.current = [];

    setCloudPhase('parting');
    const tIdle = window.setTimeout(() => {
      setCloudPhase('idle');
    }, 250);
    cloudTimersRef.current.push(tIdle);
  }, []);

  const handleChavuraInitialLoadComplete = useCallback(() => {
    chavuraLoadedForCloudRef.current = true;
    if (awaitingChavuraCloudRef.current && cloudMinHoldReachedRef.current) {
      partChavuraClouds();
    }
  }, [partChavuraClouds]);

  const handleChangeNavTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab === activeTab) return;
      setNavChangeNonce((n) => n + 1);

      if (nextTab === 'group') {
        for (const id of cloudTimersRef.current) {
          window.clearTimeout(id);
        }
        cloudTimersRef.current = [];

        awaitingChavuraCloudRef.current = true;
        chavuraLoadedForCloudRef.current = false;
        cloudMinHoldReachedRef.current = false;

        setCloudPhase('closing');

        const tCover = window.setTimeout(() => {
          setCloudPhase('covered');
          setActiveTab('group');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }, 210);

        const tMinHold = window.setTimeout(() => {
          cloudMinHoldReachedRef.current = true;
          if (chavuraLoadedForCloudRef.current) {
            partChavuraClouds();
          }
        }, 260);

        const tSafetyPart = window.setTimeout(() => {
          partChavuraClouds();
        }, 950);

        cloudTimersRef.current.push(tCover, tMinHold, tSafetyPart);
        return;
      }

      runCloudTransition(() => {
        setActiveTab(nextTab);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    },
    [activeTab, partChavuraClouds, runCloudTransition]
  );

  const handleSignOut = useCallback(async () => {
    if (supabase && session) {
      await supabase.auth.signOut();
      return;
    }
    setLocalPreviewActive(false);
  }, [session]);

  const handleUploadAvatar = useCallback(
    async (file: File): Promise<boolean> => {
      if (!activeUserId) return false;
      const res = await uploadUserAvatarToCloud({
        userId: activeUserId,
        file,
      });
      if (!res.ok || !res.avatarUrl) return false;

      const updated: UserProgress = {
        ...progressRef.current,
        avatarUrl: res.avatarUrl,
      };
      progressRef.current = updated;
      setProgress(updated);
      saveUserProgress(updated, activeUserId);
      setChavuraRefreshKey((k) => k + 1);
      return true;
    },
    [activeUserId]
  );

  const handleRemoveAvatar = useCallback(async (): Promise<boolean> => {
    if (!activeUserId) return false;
    const ok = await removeUserAvatarInCloud(activeUserId);
    if (!ok) return false;

    const updated: UserProgress = {
      ...progressRef.current,
      avatarUrl: null,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveUserProgress(updated, activeUserId);
    setChavuraRefreshKey((k) => k + 1);
    return true;
  }, [activeUserId]);

  const handleSelectArchiveParasha = useCallback(
    (chosen: ParashaCalendarData, isCurrentWeek: boolean) => {
      setArchiveOpen(false);
      setRecentlyCompletedStep(null);
      setScrollToSummitSignal(0);

      if (isCurrentWeek) {
        setSelectedPastParasha(null);
      } else {
        setSelectedPastParasha(chosen);
        const key = normalizeParashaKey(chosen.englishName);
        const firstUnfinished =
          ALL_SEVEN_STEPS.find(
            (s) => !progressRef.current.parashaProgress[key]?.[s]?.completed
          ) ?? 1;
        void fetchStepVerses(chosen, firstUnfinished);
      }
    },
    []
  );

  const handleReturnToCurrentWeek = useCallback(() => {
    setSelectedPastParasha(null);
    setRecentlyCompletedStep(null);
    setScrollToSummitSignal(0);
  }, []);

  // The logo always leads home: the path tab, on this week's parasha
  const handleGoHome = useCallback(() => {
    setNavChangeNonce((n) => n + 1);
    setArchiveOpen(false);
    handleReturnToCurrentWeek();
    if (activeTab !== 'path') {
      handleChangeNavTab('path');
    }
  }, [activeTab, handleChangeNavTab, handleReturnToCurrentWeek]);

  const handleSelectStep = useCallback(
    (stepNumber: StepNumber) => {
      const targetParasha = activeParasha ?? FALLBACK_CALENDAR;

      let fetchedResult: VerseData[] | null = null;
      setSelectedStep(stepNumber);
      setLoadingVerses(true);

      void fetchStepVerses(targetParasha, stepNumber).then((verses) => {
        fetchedResult = verses;
        setStepVerses(verses);
        setLoadingVerses(false);
      });

      runCloudTransition(() => {
        if (!fetchedResult) {
          setStepVerses([]);
        }
        setMode('study');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    },
    [activeParasha, runCloudTransition]
  );

  const handleToggleTaamim = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, showTaamim: !prev.showTaamim };
      progressRef.current = next;
      saveUserProgress(next, activeUserId);
      return next;
    });
  }, [activeUserId]);

  const handleChangeFontSize = useCallback(
    (nextStep: VerseFontSizeStep) => {
      setProgress((prev) => {
        const next = { ...prev, fontSizeStep: nextStep };
        progressRef.current = next;
        saveUserProgress(next, activeUserId);
        return next;
      });
    },
    [activeUserId]
  );

  const handleFinishRounds = useCallback((studiedVerses: VerseData[]) => {
    setStepVerses(studiedVerses);
    setMode('quiz');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleRecordCompletion = useCallback(
    (earnedPearls: number): CompletionEvaluation => {
      const targetParasha = activeParasha ?? FALLBACK_CALENDAR;
      const stepDef = targetParasha.steps.find(
        (s) => s.stepNumber === selectedStep
      );
      const xpReward = stepDef?.xpReward ?? (selectedStep >= 6 ? 75 : 50);

      const isFirstStudy = progressRef.current.lastStudyDate === null;
      const { nextProgress, evaluation } =
        recordAliyahCompletionWithEvaluation(
          progressRef.current,
          activeParashaId,
          selectedStep,
          earnedPearls,
          xpReward,
          appSettingsRef.current,
          activeUserId
        );

      progressRef.current = nextProgress;
      setProgress(nextProgress);
      if (isFirstStudy && activeUserId) inviteAfterFirstStudyRef.current = true;

      if (activeUserId) {
        void syncAliyahCompletionToCloud({
          userId: activeUserId,
          parashaKey: activeParashaId,
          parashaHe: targetParasha.hebrewName,
          stepNumber: selectedStep,
          evaluation,
          nextProgress,
        });
      }

      return evaluation;
    },
    [activeParasha, selectedStep, activeParashaId, activeUserId]
  );

  const handleReturnFromVictory = useCallback(
    (completedStep: StepNumber, allSevenNowCompleted: boolean) => {
      playNavigate();
      runCloudTransition(() => {
        setMode('home');
        setRecentlyCompletedStep(completedStep);

        const chestAlreadyClaimed = Boolean(
          progressRef.current.claimedChests[activeParashaId]
        );

        if (allSevenNowCompleted && !chestAlreadyClaimed) {
          setScrollToSummitSignal((n) => n + 1);
        }

        if (recentBounceTimerRef.current !== null) {
          window.clearTimeout(recentBounceTimerRef.current);
        }
        recentBounceTimerRef.current = window.setTimeout(() => {
          setRecentlyCompletedStep(null);
          if (
            inviteAfterFirstStudyRef.current &&
            !isActivelyStudyingRef.current
          ) {
            inviteAfterFirstStudyRef.current = false;
            setInviteOpen(true);
          }
        }, 1800);
      });
    },
    [activeParashaId, runCloudTransition]
  );

  const handleReturnHome = useCallback(() => {
    playNavigate();
    runCloudTransition(() => {
      setMode('home');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  }, [runCloudTransition]);

  const handleOpenParashaChest = useCallback(() => {
    setChestModalState({
      open: true,
      kind: 'parasha',
      initialPearls: progressRef.current.pearls,
      bonusPearls: appSettingsRef.current.chestBonusPearls,
    });
  }, []);

  const handleOpenChavuraChestCelebration = useCallback(
    (opts: {
      initialPearls: number;
      bonusPearls: number;
      nextPearlsBalance: number;
    }) => {
      setChestModalState({
        open: true,
        kind: 'chavura',
        initialPearls: opts.initialPearls,
        bonusPearls: opts.bonusPearls,
        chavuraNextPearls: opts.nextPearlsBalance,
      });
    },
    []
  );

  const handleCommitChestClaim = useCallback(() => {
    if (chestModalState.kind === 'chavura') {
      const targetPearls =
        chestModalState.chavuraNextPearls ??
        progressRef.current.pearls + chestModalState.bonusPearls;
      const updated: UserProgress = {
        ...progressRef.current,
        pearls: targetPearls,
      };
      progressRef.current = updated;
      setProgress(updated);
      saveUserProgress(updated, activeUserId);
      setChavuraRefreshKey((k) => k + 1);
      return;
    }

    const prevPearls = progressRef.current.pearls;
    const updated = claimParashaChest(
      progressRef.current,
      activeParashaId,
      appSettingsRef.current,
      activeUserId
    );
    progressRef.current = updated;
    setProgress(updated);

    const awarded = updated.pearls - prevPearls;
    if (activeUserId && awarded > 0) {
      void syncParashaChestClaimToCloud({
        userId: activeUserId,
        parashaKey: activeParashaId,
        pearlsAwarded: awarded,
        nextPearlsBalance: updated.pearls,
      });
    }
  }, [chestModalState, activeParashaId, activeUserId]);

  const handleFinishCloseChest = useCallback(() => {
    setChestModalState((s) => ({ ...s, open: false }));
  }, []);

  const handleLaunchNoteRewardPearls = useCallback(
    (opts: {
      pearlsAwarded: number;
      nextPearlsBalance: number;
      originPoint: ViewportPoint;
    }) => {
      if (opts.pearlsAwarded <= 0) return;
      const origins = Array.from({ length: opts.pearlsAwarded }, (_, idx) => ({
        x: opts.originPoint.x + (idx - 1) * 14,
        y: opts.originPoint.y,
      }));
      setHomeFlyState({
        active: true,
        count: opts.pearlsAwarded,
        origins,
        finalTargetPearls: opts.nextPearlsBalance,
      });
    },
    []
  );

  const handleAdminSettingsUpdated = useCallback(
    (nextSettings: AppSettingsConfig) => {
      appSettingsRef.current = nextSettings;
      setAppSettings(nextSettings);
      saveCachedAppSettings(nextSettings);
    },
    []
  );

  const handleAdminMarkSeven = useCallback(async (): Promise<boolean> => {
    if (!activeUserId || !isAuthenticatedAdmin) return false;
    const targetParasha = activeParasha ?? FALLBACK_CALENDAR;
    const { ok, nextProgress } = await adminMarkSevenAliyotInCloud({
      userId: activeUserId,
      parashaKey: activeParashaId,
      parashaHe: targetParasha.hebrewName,
      currentProgress: progressRef.current,
    });
    if (!ok) return false;

    progressRef.current = nextProgress;
    setProgress(nextProgress);
    setActiveTab('path');
    setScrollToSummitSignal((n) => n + 1);
    return true;
  }, [activeUserId, isAuthenticatedAdmin, activeParasha, activeParashaId]);

  const handleAdminResetParasha = useCallback(async (): Promise<boolean> => {
    if (!activeUserId || !isAuthenticatedAdmin) return false;
    const { ok, nextProgress } = await adminResetParashaInCloud({
      userId: activeUserId,
      parashaKey: activeParashaId,
      currentProgress: progressRef.current,
    });
    if (!ok) return false;

    progressRef.current = nextProgress;
    setProgress(nextProgress);
    setRecentlyCompletedStep(null);
    setScrollToSummitSignal(0);
    return true;
  }, [activeUserId, isAuthenticatedAdmin, activeParashaId]);

  const showAuthGate =
    (!isSupabaseConfigured && !localPreviewActive) ||
    (isSupabaseConfigured && (!session || isPasswordRecovery));

  const isGroupSurface =
    !showAuthGate && mode === 'home' && activeTab === 'group';
  // Content scrolls under the top bar and the nav, so both are less transparent
  const isScrollingSurface = isGroupSurface || activeTab === 'shop';

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-outer-bg flex justify-center">
      <span aria-hidden="true" className="sr-only font-torah">
        {HE.brand}
      </span>

      <CloudTransition phase={cloudPhase} />

      {/* Global Floating "שכוייח" Celebration Popup Across Any Active Screen */}
      <ShkoyachPopup
        userId={activeUserId}
        activeTab={activeTab}
        mode={mode}
        enabled={!showAuthGate && isSupabaseConfigured}
      />

      {/* Flying Pearls overlay for inline rewards on Home/Chavura (e.g. +3 Shabbat Note publish) */}
      <FlyingPearls
        active={homeFlyState.active}
        count={homeFlyState.count}
        sourcePoints={homeFlyState.origins}
        targetRef={homePearlCounterRef}
        staggerMs={85}
        onPearlImpact={(idx) => {
          playPearlTick(idx);
          setHomePearlImpactNonce((n) => n + 1);
          setProgress((prev) => {
            const updated: UserProgress = {
              ...prev,
              pearls: prev.pearls + 1,
            };
            progressRef.current = updated;
            saveUserProgress(updated, activeUserId);
            return updated;
          });
        }}
        onComplete={() => {
          const targetBal = homeFlyState.finalTargetPearls;
          if (typeof targetBal === 'number') {
            setProgress((prev) => {
              if (prev.pearls >= targetBal) return prev;
              const synced = { ...prev, pearls: targetBal };
              progressRef.current = synced;
              saveUserProgress(synced, activeUserId);
              return synced;
            });
          }
          setHomeFlyState({
            active: false,
            count: 0,
            origins: [],
            finalTargetPearls: null,
          });
        }}
      />

      {chestModalState.open && !showAuthGate && (
        <ShabbatChestModal
          streak={progress.streak}
          longestStreak={progress.longestStreak}
          flamesBalance={progress.flamesBalance}
          initialPearls={chestModalState.initialPearls}
          bonusPearls={chestModalState.bonusPearls}
          chestKind={chestModalState.kind}
          onCommitClaim={handleCommitChestClaim}
          onFinishClose={handleFinishCloseChest}
        />
      )}

      {archiveOpen && !showAuthGate && (
        <ParashaArchiveModal
          open={archiveOpen}
          currentWeekParasha={currentWeekParasha ?? FALLBACK_CALENDAR}
          activeParashaId={activeParashaId}
          userId={activeUserId}
          localProgress={progress}
          onSelectParasha={handleSelectArchiveParasha}
          onArchiveItemsLoaded={setKnownPastParashiot}
          onClose={() => setArchiveOpen(false)}
        />
      )}

      {feedbackScreen && activeUserId && !showAuthGate && (
        <FeedbackModal
          userId={activeUserId}
          screen={feedbackScreen}
          onClose={handleCloseFeedback}
        />
      )}

      {aboutOpen && activeUserId && !showAuthGate && (
        <AboutModal
          userId={activeUserId}
          onOpenFeedback={() => {
            setAboutOpen(false);
            setFeedbackScreen('about');
          }}
          onClose={handleCloseAbout}
        />
      )}

      {inviteOpen && activeUserId && !showAuthGate && (
        <InviteModal
          userId={activeUserId}
          pearls={appSettings.invitePearls}
          onClose={handleCloseInvite}
        />
      )}

      {activeUserId && !showAuthGate && mode === 'home' && (
        <InviteRewardNotice
          key={activeUserId}
          getKnownPearls={getKnownPearls}
          onRewards={handleInviteRewards}
        />
      )}

      {isAuthenticatedAdmin && adminOpen && !showAuthGate && (
        <AdminPanel
          open={adminOpen}
          activeParasha={activeParasha ?? FALLBACK_CALENDAR}
          currentWeekParasha={currentWeekParasha ?? FALLBACK_CALENDAR}
          knownPastParashiot={knownPastParashiot}
          appSettings={appSettings}
          bypassDayLock={adminBypassDayLock}
          onToggleBypassDayLock={() => setAdminBypassDayLock((v) => !v)}
          onSettingsUpdated={handleAdminSettingsUpdated}
          onAdminMarkSeven={handleAdminMarkSeven}
          onAdminResetParasha={handleAdminResetParasha}
          onArchiveItemsLoaded={setKnownPastParashiot}
          onClose={() => {
            setAdminOpen(false);
            setChavuraRefreshKey((k) => k + 1);
          }}
        />
      )}

      <div
        className={`relative w-full max-w-[430px] min-h-[100dvh] flex flex-col overflow-x-clip sm:border-x sm:border-border-subtle sm:shadow-soft-card transition-colors duration-200 ${
          isGroupSurface ? 'kviyus-group-canvas' : 'bg-study-bg'
        }`}
      >
        {authChecking ? (
          <div className="flex-1 min-h-[100dvh] path-sky-canvas" />
        ) : showAuthGate ? (
          <AuthScreen
            isConfigured={isSupabaseConfigured}
            forceRecoveryMode={isPasswordRecovery}
            hasPendingInvite={Boolean(pendingJoinCode)}
            onContinueLocal={() => {
              const localSnap = loadUserProgress(null);
              progressRef.current = localSnap;
              setProgress(localSnap);
              setLocalPreviewActive(true);
            }}
            onRecoveryComplete={() => {
              setIsPasswordRecovery(false);
            }}
          />
        ) : (
          <>
            {mode === 'home' && (
              <>
                <TopStatsBar
                  streak={progress.streak}
                  longestStreak={progress.longestStreak}
                  flamesBalance={progress.flamesBalance}
                  pearls={progress.pearls}
                  displayName={progress.displayName}
                  avatarUrl={progress.avatarUrl}
                  userId={activeUserId}
                  isLocalMode={!isSupabaseConfigured}
                  isAdmin={isAuthenticatedAdmin}
                  surfaceMode={isScrollingSurface ? 'group' : 'study'}
                  onOpenAdmin={() => setAdminOpen(true)}
                  onOpenFeedback={
                    activeUserId ? () => setFeedbackScreen(activeTab) : undefined
                  }
                  onOpenAbout={
                    activeUserId ? () => setAboutOpen(true) : undefined
                  }
                  onOpenInvite={
                    activeUserId ? () => setInviteOpen(true) : undefined
                  }
                  invitePearls={appSettings.invitePearls}
                  onUploadAvatar={handleUploadAvatar}
                  onRemoveAvatar={handleRemoveAvatar}
                  onSignOut={handleSignOut}
                  pearlCounterRef={homePearlCounterRef}
                  impactNonce={homePearlImpactNonce}
                  closePopoversSignal={navChangeNonce}
                  onBrandClick={handleGoHome}
                />

                {activeTab === 'path' ? (
                  <main className="relative flex-1 flex flex-col -mt-[64px] kviyus-mountain-shell">
                    <div className="absolute top-[64px] inset-x-0 z-30 pointer-events-none">
                      <div className="pointer-events-auto">
                        <ParashaBanner
                          parasha={activeParasha}
                          isPastParasha={isPastParasha}
                          onOpenArchive={() => setArchiveOpen(true)}
                          onReturnToCurrentWeek={handleReturnToCurrentWeek}
                        />
                      </div>
                    </div>
                    <SteppingPath
                      stepRecords={currentStepRecords}
                      maxUnlockedStep={maxUnlockedStep}
                      primaryActiveStep={primaryActiveStep}
                      unlockAllSteps={unlockAllSteps}
                      isPastParasha={isPastParasha}
                      isChestClaimed={isChestClaimed}
                      chestBonusPearls={appSettings.chestBonusPearls}
                      recentlyCompletedStep={recentlyCompletedStep}
                      scrollToSummitSignal={scrollToSummitSignal}
                      onSelectStep={handleSelectStep}
                      onOpenParashaChest={handleOpenParashaChest}
                    />
                  </main>
                ) : activeTab === 'shop' ? (
                  <ShopScreen
                    pearls={progress.pearls}
                    onReturnToPath={() => handleChangeNavTab('path')}
                  />
                ) : (
                  <ChavuraScreen
                    key={chavuraRefreshKey}
                    userId={activeUserId}
                    isLocalMode={!isSupabaseConfigured}
                    currentWeekParasha={currentWeekParasha ?? FALLBACK_CALENDAR}
                    appSettings={appSettings}
                    currentPearlsBalance={progress.pearls}
                    studyingUserIds={studyingUserIds}
                    externalNoticeToast={chavuraExternalToast}
                    onClearExternalNotice={() => setChavuraExternalToast(null)}
                    onInitialLoadComplete={handleChavuraInitialLoadComplete}
                    onChavuraIdChanged={setActiveChavuraId}
                    onOpenChavuraChestCelebration={
                      handleOpenChavuraChestCelebration
                    }
                    onLaunchNoteRewardPearls={handleLaunchNoteRewardPearls}
                  />
                )}

                <BottomNavPill
                  activeTab={activeTab}
                  surfaceMode={isScrollingSurface ? 'group' : 'light'}
                  onChangeTab={handleChangeNavTab}
                />
              </>
            )}

            {mode === 'study' && (
              <StudyScreen
                stepNumber={selectedStep}
                verses={stepVerses}
                loading={loadingVerses}
                showTaamim={progress.showTaamim}
                fontSizeStep={progress.fontSizeStep}
                onToggleTaamim={handleToggleTaamim}
                onChangeFontSize={handleChangeFontSize}
                onOpenFeedback={
                  activeUserId ? () => setFeedbackScreen('study') : undefined
                }
                onExit={handleReturnHome}
                onFinishRounds={handleFinishRounds}
              />
            )}

            {mode === 'quiz' && (
              <QuizScreen
                parashaKey={activeParashaId}
                stepNumber={selectedStep}
                verses={stepVerses}
                streak={progress.streak}
                longestStreak={progress.longestStreak}
                flamesBalance={progress.flamesBalance}
                totalPearls={progress.pearls}
                onRecordCompletion={handleRecordCompletion}
                onRunCloudTransition={runCloudTransition}
                onReturnToPath={handleReturnFromVictory}
                onExit={handleReturnHome}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
