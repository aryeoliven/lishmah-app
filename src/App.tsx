import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { ChavuraGuest } from './components/ChavuraGuest';
import { ChavuraScreen } from './components/ChavuraScreen';
import { AboutModal } from './components/AboutModal';
import { FeedbackModal } from './components/FeedbackModal';
import { FirstStudyModal } from './components/FirstStudyModal';
import { InviteModal } from './components/InviteModal';
import { ReminderModal } from './components/ReminderModal';
import { DEFAULT_TIME, describePlan } from './components/ReminderSettings';
import { InviteRewardNotice } from './components/InviteRewardNotice';
import { FlyingPearls, type ViewportPoint } from './components/FlyingPearls';
import { OfflineScreen } from './components/OfflineScreen';
import { Onboarding } from './components/Onboarding';
import { ParashaArchiveDrawer } from './components/ParashaArchiveDrawer';
import { ParashaBanner } from './components/ParashaBanner';
import { QuizScreen } from './components/QuizScreen';
import { ShabbatChestModal } from './components/ShabbatChestModal';
import { Toast } from './components/ui';
import { ShkoyachPopup } from './components/ShkoyachPopup';
import { ShopScreen } from './components/ShopScreen';
import { SteppingPath } from './components/SteppingPath';
import { SignUpGate, type GateReason } from './components/SignUpGate';
import { StudyScreen } from './components/StudyScreen';
import { TopStatsBar } from './components/TopStatsBar';
import { FALLBACK_CALENDAR } from './data/fallbackParasha';
import { HE } from './i18n/he';
import { useTextEdits } from './i18n/textEdits';
import { isSupabaseConfigured, readStoredSession, supabase } from './lib/supabase';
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
  fetchAppSettings,
  removeUserAvatarInCloud,
  syncAliyahCompletionToCloud,
  syncParashaChestClaimToCloud,
  updateDisplayNameInCloud,
  uploadUserAvatarToCloud,
} from './services/progressService';
import { continueFromBrowser } from './services/handoffService';
import { fetchOnboardingSplit, syncOnboarding } from './services/onboardingService';
import { deleteAccount, type DeleteAccountResult } from './services/authService';
import { forgetThisPhone } from './services/reminderService';
import { logVisit } from './services/usageService';
import {
  fetchNextParasha,
  fetchStepVerses,
  fetchWeeklyParasha,
  isParashaSaved,
  normalizeParashaKey,
  saveParashaForOffline,
} from './services/sefaria';
import type {
  AppSettingsConfig,
  CompletionEvaluation,
  FeedbackScreen,
  NavTab,
  ParashaCalendarData,
  StepNumber,
  TranslationMode,
  UserProgress,
  VerseData,
  VerseFontSizeStep,
} from './types';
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
  areAllSevenAliyotCompleted,
  getMaxUnlockedAliyah,
  getPrimaryActiveAliyah,
  loadCachedAppSettings,
  loadUserProgress,
  readGuestProgress,
  recordAliyahCompletionWithEvaluation,
  saveCachedAppSettings,
  saveUserProgress,
} from './utils/storage';
import { setAppBusyCheck } from './utils/appUpdate';
import { useBackGesture } from './utils/backGesture';
import { noteStudyCompleted, takeFirstStudyPopup } from './utils/firstStudy';
import {
  adoptGuest,
  isGuest,
  noteGuestStudy,
  saveSignUpReturn,
  setGuest,
  takeGuestOffer,
  takeSignUpReturn,
} from './utils/guest';
import {
  needsOnboarding,
  noteGuestStudyDay,
  readOnboarding,
  readOnboardingPreview,
  startOnboarding,
  updateOnboarding,
  type OnboardingState,
  type SignUpReason,
} from './utils/onboarding';
import { getCurrentStreak, getTodayIsraelDate } from './utils/streak';
import { forgetDevice } from './utils/forgetDevice';
import { getPushSupport, isPushConfigured, isPushOff } from './utils/push';
import { useReminder } from './utils/useReminder';
import { readStudyPlace, saveStudyPlace, type StudyPlace } from './utils/studyPlace';

type AppMode = 'home' | 'study' | 'quiz';

function getSessionDisplayName(session: Session | null): string {
  if (!session?.user) return HE.account.defaultReaderName;
  const { display_name: chosen, full_name: fullName, name } = session.user.user_metadata ?? {};
  if (typeof chosen === 'string' && chosen.trim()) return chosen.trim();
  // From Google comes the full name. Only the first name is shown, as in handle_new_user.
  const googleName = fullName || name;
  if (typeof googleName === 'string' && googleName.trim()) {
    return googleName.trim().split(/\s+/)[0];
  }
  const emailPrefix = session.user.email?.split('@')[0];
  return emailPrefix || HE.account.defaultReaderName;
}

/** The stone sinks, the storm passes and the climber reaches the next stone */
const AFTER_COMPLETION_MS = 9000;
/** The mountain and today's text come first; the rest of the parasha is saved after them */
const SAVE_AHEAD_DELAY_MS = 4000;
/** On a weak connection, how long to wait for the sign-in to be renewed before opening anyway */
const SESSION_WAIT_MS = 2500;
/** Opened now from a link to a chavura. Read here, because the app strips it from the address. */
const cameByInvite = new URLSearchParams(window.location.search).has('join');
const onboardingPreview = readOnboardingPreview();
/** Without an account a message can only come from us by mail */
const mailToUs = () => {
  window.location.href = `mailto:${HE.legal.contactEmail}`;
};
const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'instant' });

export function App() {
  // Redraws the app when an admin's text edits arrive
  useTextEdits();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(
    isSupabaseConfigured
  );
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [localPreviewActive, setLocalPreviewActive] = useState(false);

  // Without an account: in the app, in the onboarding, or on the sign-in screen
  const [guest, setGuestState] = useState(() => isGuest() && !cameByInvite);
  const [onboarding, setOnboarding] = useState<OnboardingState | null>(null);
  const [preview, setPreview] = useState(onboardingPreview);
  /** The form of the sign-in screen, opened over the app or the onboarding */
  const [authForm, setAuthForm] = useState<'signin' | 'signup' | null>(null);
  const [gate, setGate] = useState<GateReason | null>(null);
  /** Chosen before there was an account to send to */
  const [wantedHour, setWantedHour] = useState(() => readOnboarding()?.hour ?? null);
  const [chavuraStart, setChavuraStart] = useState<'join' | 'create'>('join');
  // Signed up to turn on the reminders: their screen opens as soon as it can
  const [wantsReminder, setWantsReminder] = useState(false);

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
    const saved = loadUserProgress(null);
    // On a new home screen app of an iPhone only the cookie knows what was chosen
    const chosen = readGuestProgress() ? undefined : readOnboarding()?.commentary;
    return chosen ? { ...saved, translationMode: chosen } : saved;
  });
  const progressRef = useRef<UserProgress>(progress);
  progressRef.current = progress;

  const [currentWeekParasha, setCurrentWeekParasha] =
    useState<ParashaCalendarData | null>(null);
  const [selectedPastParasha, setSelectedPastParasha] =
    useState<ParashaCalendarData | null>(null);
  const [nextParasha, setNextParasha] = useState<ParashaCalendarData | null>(null);
  const [knownPastParashiot, setKnownPastParashiot] = useState<
    ParashaCalendarData[]
  >([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  // Opened without a connection, until the user goes on or the connection is back
  const [offline, setOffline] = useState(() => !navigator.onLine);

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
  // after the second study. After the first one come our questions.
  const [inviteOpen, setInviteOpen] = useState(false);
  const [firstStudyOpen, setFirstStudyOpen] = useState(false);
  const handleCloseFirstStudy = useCallback(() => setFirstStudyOpen(false), []);
  const handleCloseInvite = useCallback(() => setInviteOpen(false), []);

  // Silent auto-update must never reload in the middle of learning, a quiz
  // writing feedback, reading the About screen or setting a reminder
  const appBusyRef = useRef(false);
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

  const [selectedStep, setSelectedStep] = useState<StepNumber>(1);
  const [stepVerses, setStepVerses] = useState<VerseData[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [versesFailed, setVersesFailed] = useState(false);
  const versesRequestRef = useRef(0);
  // Where the user stopped last time in the aliyah that is open now
  const [resumeAt, setResumeAt] = useState<StudyPlace | null>(null);
  // What the reading itself gave, counted before the quiz
  const readingResultRef = useRef<CompletionEvaluation | null>(null);
  // An aliyah was opened before we knew which parasha it is
  const waitingForParashaRef = useRef(false);
  // Bumped when the connection is back, to send what was studied without it
  const [syncNonce, setSyncNonce] = useState(0);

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
  const {
    reminder,
    setReminder,
    isLoaded: isReminderLoaded,
    open: reminderOpen,
    setOpen: setReminderOpen,
    lost: lostReminder,
    openLost: openLostReminder,
    wantsStudy,
    studyOpened,
  } = useReminder(isPasswordRecovery ? null : activeUserId);
  const [reminderToast, setReminderToast] = useState<string | null>(null);
  useEffect(() => {
    if (!reminderToast) return;
    const timer = window.setTimeout(() => setReminderToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [reminderToast]);
  appBusyRef.current =
    mode !== 'home' ||
    feedbackScreen !== null ||
    firstStudyOpen ||
    aboutOpen ||
    gate !== null ||
    authForm !== null ||
    onboarding !== null ||
    preview !== null ||
    reminderOpen !== null;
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

  // Whoever finished the whole parasha of this week goes on to the next one, on any day
  const isCurrentWeekDone = areAllSevenAliyotCompleted(
    progress.parashaProgress[currentWeekKey] ?? {}
  );
  const nextParashaId = nextParasha?.parashaId ?? null;
  const isNextParasha = isPastParasha && activeParashaId === nextParashaId;
  const isNextParashaDone =
    nextParashaId !== null &&
    areAllSevenAliyotCompleted(progress.parashaProgress[nextParashaId] ?? {});

  useEffect(() => {
    setNextParasha(null);
    if (!isCurrentWeekDone || !currentWeekParasha || currentWeekParasha.isFallback) return;
    let left = false;
    void fetchNextParasha(currentWeekKey).then((found) => {
      if (!left) setNextParasha(found);
    });
    return () => {
      left = true;
    };
  }, [isCurrentWeekDone, currentWeekParasha, currentWeekKey]);

  const maxUnlockedStep = getMaxUnlockedAliyah();
  const primaryActiveStep: StepNumber = isPastParasha
    ? ALL_SEVEN_STEPS.find((s) => !currentStepRecords[s]?.completed) ?? 7
    : getPrimaryActiveAliyah(currentStepRecords);

  const unlockAllSteps =
    isPastParasha || (isAuthenticatedAdmin && adminBypassDayLock);

  useEffect(() => {
    document.title = HE.brand;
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

    /** What was done without an account moves to it, and the app goes on from the same place */
    const enterAccount = (user: Session['user']) => {
      adoptGuest(user);
      setGuestState(false);
      setOnboarding(null);
      setAuthForm(null);
      setGate(null);
      const goOn = takeSignUpReturn();
      if (!goOn) return;
      setActiveTab(goOn.tab);
      if (goOn.createChavura) setChavuraStart('create');
      if (goOn.reason === 'reminder') setWantsReminder(true);
    };

    let opened = false;
    const openWith = (currentSession: Session | null) => {
      if (!mounted) return;
      opened = true;
      setSession(currentSession);
      if (currentSession?.user) {
        enterAccount(currentSession.user);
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
    };

    // Without a connection, or with a weak one, whoever is signed in on this device goes in
    const openWithStored = () => {
      const stored = readStoredSession();
      if (stored && !opened) openWith(stored);
    };
    if (!navigator.onLine) openWithStored();
    const waitTimer = window.setTimeout(openWithStored, SESSION_WAIT_MS);

    const auth = supabase.auth;
    void continueFromBrowser().then(() => auth.getSession()).then(({ data }) => {
      window.clearTimeout(waitTimer);
      if (data.session || !opened) openWith(data.session ?? readStoredSession());
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!mounted) return;
        // The renewal failed for lack of a connection: still signed in on this device
        if (!nextSession && event !== 'SIGNED_OUT' && readStoredSession()) return;
        setSession(nextSession);

        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        }

        if (nextSession?.user) {
          enterAccount(nextSession.user);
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
          const empty = loadUserProgress(null);
          progressRef.current = empty;
          setProgress(empty);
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
          setFirstStudyOpen(false);
          setWantsReminder(false);
          setActiveChavuraId(null);
          setStudyingUserIds(new Set());
        }
      }
    );

    return () => {
      mounted = false;
      window.clearTimeout(waitTimer);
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
      if (calendar.isFallback) setOffline(true);

      const key = normalizeParashaKey(calendar.englishName);
      const warmStep = getPrimaryActiveAliyah(
        progressRef.current.parashaProgress[key] ?? {}
      );
      void fetchStepVerses(calendar, warmStep).catch(() => undefined);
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

    const reconcile = async () => {
      const snapshot = progressRef.current;
      const { progress: reconciled, settings } = await fetchAndReconcileCloudState({
        userId,
        fallbackDisplayName: fallbackName,
        parashaKey: activeParashaId,
        localSnapshot: snapshot,
      });
      if (cancelled) return;
      // On a weak connection the answer can arrive after more was studied, or the name changed. It knows
      // nothing of that, so ask again instead of going back.
      const now = progressRef.current;
      if (
        now.parashaProgress !== snapshot.parashaProgress ||
        now.claimedChests !== snapshot.claimedChests ||
        now.lastStudyDate !== snapshot.lastStudyDate ||
        now.displayName !== snapshot.displayName ||
        now.avatarUrl !== snapshot.avatarUrl
      ) {
        void reconcile();
        return;
      }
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
    };
    void reconcile();

    return () => {
      cancelled = true;
    };
  }, [session, activeParasha, activeParashaId, isPasswordRecovery, syncNonce]);

  // Left open overnight: the streak and the aliyah of the day move to the new day
  const [, setToday] = useState(getTodayIsraelDate);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setToday(getTodayIsraelDate());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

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

  // Without an account: the amounts of pearls, and the counts of the onboarding test
  const isOutside = isSupabaseConfigured && !authChecking && !session;
  useEffect(() => {
    if (!isOutside) return;
    void fetchAppSettings().then((settings) => {
      appSettingsRef.current = settings;
      setAppSettings(settings);
    });
  }, [isOutside]);
  useEffect(() => {
    if (authChecking) return;
    // Also once after signing up, to tie the phone to the account
    const send = () => {
      if (document.visibilityState === 'visible') void syncOnboarding();
    };
    send();
    document.addEventListener('visibilitychange', send);
    return () => document.removeEventListener('visibilitychange', send);
  }, [authChecking, activeUserId]);

  // The first opening ever: which of the two versions of the onboarding this phone gets
  const wantsOnboarding = isOutside && !guest && !preview && needsOnboarding();
  useEffect(() => {
    if (!wantsOnboarding) return;
    let left = false;
    void (readOnboarding() ? Promise.resolve('both' as const) : fetchOnboardingSplit()).then(
      (split) => {
        if (left) return;
        setOnboarding(startOnboarding(split));
        void syncOnboarding();
      }
    );
    return () => {
      left = true;
    };
  }, [wantsOnboarding]);

  const enterAsGuest = useCallback(() => {
    setGuest(true);
    setGuestState(true);
    setOnboarding(null);
    setAuthForm(null);
    setActiveTab('path');
  }, []);

  /** Going to sign up: what for, and where to go on afterwards */
  const leaveToSignUp = useCallback(
    (reason: SignUpReason, createChavura = false) => {
      updateOnboarding({ from: reason });
      void syncOnboarding();
      saveSignUpReturn({ tab: activeTab, reason, createChavura });
    },
    [activeTab]
  );
  const openAuthForm = useCallback(
    (form: 'signin' | 'signup', reason: SignUpReason, createChavura = false) => {
      leaveToSignUp(reason, createChavura);
      setGate(null);
      setAuthForm(form);
      scrollToTop();
    },
    [leaveToSignUp]
  );

  const handleChangeTranslation = useCallback(
    (translationMode: TranslationMode) => {
      const next = { ...progressRef.current, translationMode };
      progressRef.current = next;
      setProgress(next);
      saveUserProgress(next, activeUserId);
    },
    [activeUserId]
  );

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

    setActiveChavuraId(null); // Never the chavura of whoever was signed in before
    let cancelled = false;
    const discover = () => {
      fetchMyChavuraMembership(activeUserId)
        .then((membership) => {
          if (!cancelled) setActiveChavuraId(membership?.chavura.id ?? null);
        })
        .catch((err) => console.error(err)); // Not loaded is not "no chavura"
    };
    discover();
    window.addEventListener('online', discover);

    return () => {
      cancelled = true;
      window.removeEventListener('online', discover);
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

  const handleChangeNavTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab === activeTab) return;
      setNavChangeNonce((n) => n + 1);
      setActiveTab(nextTab);
      scrollToTop();
    },
    [activeTab]
  );

  const handleSignOut = useCallback(async () => {
    if (supabase && session) {
      await forgetThisPhone();
      await supabase.auth.signOut();
      return;
    }
    setLocalPreviewActive(false);
  }, [session]);

  const handleRename = useCallback(
    async (name: string): Promise<boolean> => {
      if (!activeUserId) return false;
      const saved = await updateDisplayNameInCloud(activeUserId, name);
      if (!saved) return false;

      const updated: UserProgress = { ...progressRef.current, displayName: saved };
      progressRef.current = updated;
      setProgress(updated);
      saveUserProgress(updated, activeUserId);
      setChavuraRefreshKey((k) => k + 1);
      return true;
    },
    [activeUserId]
  );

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

  const handleDeleteAccount = useCallback(async (): Promise<DeleteAccountResult> => {
    // The database refuses too. Asked here first, so that the photo is not deleted for nothing.
    if (progressRef.current.isAdmin) return 'admin';
    if (!(await handleRemoveAvatar())) return 'failed';
    const result = await deleteAccount();
    if (result === 'deleted') {
      await forgetThisPhone();
      forgetDevice();
    }
    return result;
  }, [handleRemoveAvatar]);

  const handleAccountDeleted = useCallback(() => {
    // Once more, for anything the open app saved in between
    forgetDevice();
    window.location.replace('/');
  }, []);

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
        void fetchStepVerses(chosen, firstUnfinished).catch(() => undefined);
      }
    },
    []
  );

  const handleReturnToCurrentWeek = useCallback(() => {
    setSelectedPastParasha(null);
    setRecentlyCompletedStep(null);
    setScrollToSummitSignal(0);
  }, []);

  const handleRetryConnection = useCallback(async () => {
    const calendar = await fetchWeeklyParasha();
    setCurrentWeekParasha(calendar);
    setOffline(!navigator.onLine || Boolean(calendar.isFallback));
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

  // Fills the cache while the mountain comes close to the stone
  const handlePrepareStep = useCallback(
    (stepNumber: StepNumber) => {
      if (activeParasha) void fetchStepVerses(activeParasha, stepNumber).catch(() => undefined);
    },
    [activeParasha]
  );

  const loadVerses = useCallback((parasha: ParashaCalendarData, stepNumber: StepNumber) => {
    const request = ++versesRequestRef.current;
    setStepVerses([]);
    setVersesFailed(false);
    setLoadingVerses(true);
    fetchStepVerses(parasha, stepNumber)
      .then(
        (verses) => {
          if (request === versesRequestRef.current) setStepVerses(verses);
        },
        () => {
          if (request === versesRequestRef.current) setVersesFailed(true);
        }
      )
      .finally(() => {
        if (request === versesRequestRef.current) setLoadingVerses(false);
      });
  }, []);

  // Goes on from where the user stopped: a verse, or a question in the quiz
  const openStep = useCallback(
    (parasha: ParashaCalendarData, stepNumber: StepNumber) => {
      const place = readStudyPlace(
        activeUserId,
        normalizeParashaKey(parasha.englishName),
        stepNumber
      );
      setResumeAt(place);
      if (place?.stage === 'quiz') {
        versesRequestRef.current++;
        setStepVerses([]);
        setVersesFailed(false);
        setMode('quiz');
      } else {
        setMode('study');
        loadVerses(parasha, stepNumber);
      }
    },
    [activeUserId, loadVerses]
  );

  const handlePlace = useCallback(
    (place: StudyPlace | null) =>
      saveStudyPlace(activeUserId, activeParashaId, selectedStep, place),
    [activeUserId, activeParashaId, selectedStep]
  );

  const handleSelectStep = useCallback(
    (stepNumber: StepNumber) => {
      setSelectedStep(stepNumber);
      readingResultRef.current = null;
      scrollToTop();

      if (activeParasha) {
        openStep(activeParasha, stepNumber);
      } else {
        versesRequestRef.current++;
        waitingForParashaRef.current = true;
        setMode('study');
        setStepVerses([]);
        setVersesFailed(false);
        setLoadingVerses(true);
      }
    },
    [activeParasha, openStep]
  );

  useEffect(() => {
    if (!activeParasha || !waitingForParashaRef.current) return;
    waitingForParashaRef.current = false;
    if (mode !== 'study') return;
    // Nothing is saved and there is no connection: the screen at home explains
    if (activeParasha.isFallback) setMode('home');
    else openStep(activeParasha, selectedStep);
  }, [activeParasha, openStep, mode, selectedStep]);

  const handleRetryVerses = useCallback(() => {
    if (activeParasha) loadVerses(activeParasha, selectedStep);
  }, [activeParasha, loadVerses, selectedStep]);

  // The connection is back: what was missing arrives by itself
  useEffect(() => {
    const onOnline = () => {
      setSyncNonce((n) => n + 1);
      // Not in the middle of a study: the parasha it is counted for must not change
      if (mode === 'home') void handleRetryConnection();
      if (versesFailed && mode === 'study') handleRetryVerses();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [handleRetryConnection, handleRetryVerses, mode, versesFailed]);

  // Saves the whole parasha on the device, and then next week's
  useEffect(() => {
    if (!activeParasha || (!activeUserId && !guest)) return;
    let running = false;
    const save = () => {
      if (running || !navigator.onLine) return;
      running = true;
      void saveParashaForOffline(activeParasha)
        .catch(() => undefined) // Goes on at the next opening, or when the connection is back
        .finally(() => {
          running = false;
        });
    };
    const timer = window.setTimeout(save, SAVE_AHEAD_DELAY_MS);
    window.addEventListener('online', save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', save);
    };
  }, [activeParasha, activeUserId, guest]);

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

  const recordCompletion = useCallback(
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

      if (activeUserId) {
        noteStudyCompleted(activeUserId, isFirstStudy);
        void syncAliyahCompletionToCloud({
          userId: activeUserId,
          parashaKey: activeParashaId,
          parashaHe: targetParasha.hebrewName,
          stepNumber: selectedStep,
          evaluation,
          nextProgress,
        });
      } else if (evaluation.outcome === 'first-completion') {
        noteGuestStudy(nextProgress);
        noteGuestStudyDay();
        void syncOnboarding();
      }

      return evaluation;
    },
    [activeParasha, selectedStep, activeParashaId, activeUserId]
  );

  // The aliyah is done once it was read twice; the quiz only adds pearls to it
  const handleFinishRounds = useCallback(
    (studiedVerses: VerseData[]) => {
      readingResultRef.current = recordCompletion(0);
      setStepVerses(studiedVerses);
      setResumeAt(null);
      setMode('quiz');
      scrollToTop();
    },
    [recordCompletion]
  );

  const handleFinishQuiz = useCallback(
    (earnedPearls: number) => {
      const pearlsBefore = progressRef.current.pearls;
      const quiz = recordCompletion(earnedPearls);
      handlePlace(null);
      const first = readingResultRef.current;
      if (!first) return { evaluation: quiz, pearlsBefore };
      // One celebration for both
      return {
        pearlsBefore: pearlsBefore - first.totalPearlsAwarded,
        evaluation: {
          ...quiz,
          outcome: first.outcome === 'first-completion' ? first.outcome : quiz.outcome,
          baseAwarded: first.baseAwarded + quiz.baseAwarded,
          totalPearlsAwarded: first.totalPearlsAwarded + quiz.totalPearlsAwarded,
          prevBestQuizPearls: first.prevBestQuizPearls,
          earnedFlameToday: first.earnedFlameToday || quiz.earnedFlameToday,
        },
      };
    },
    [handlePlace, recordCompletion]
  );

  const handleReturnFromVictory = useCallback(
    (completedStep: StepNumber, allSevenNowCompleted: boolean) => {
      playNavigate();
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
      }, AFTER_COMPLETION_MS);
    },
    [activeParashaId]
  );

  const handleReturnHome = useCallback(() => {
    playNavigate();
    setMode('home');
    scrollToTop();
  }, []);

  // Leaving the quiz: the aliyah that was read now is celebrated on the mountain
  const handleExitQuiz = useCallback(() => {
    const reading = readingResultRef.current;
    if (reading?.outcome === 'first-completion') {
      handleReturnFromVictory(selectedStep, reading.allSevenNowCompleted);
      scrollToTop();
    } else {
      handleReturnHome();
    }
  }, [handleReturnFromVictory, handleReturnHome, selectedStep]);

  const handleOpenParashaChest = useCallback(() => {
    if (isSupabaseConfigured && !activeUserId) {
      setGate('chest');
      return;
    }
    setChestModalState({
      open: true,
      kind: 'parasha',
      initialPearls: progressRef.current.pearls,
      bonusPearls: appSettingsRef.current.chestBonusPearls,
    });
  }, [activeUserId]);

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

  /** Something else fills the screen: the sign-in screen or the onboarding */
  const isAppHidden =
    preview !== null ||
    authForm !== null ||
    (!isSupabaseConfigured && !localPreviewActive) ||
    (isSupabaseConfigured && ((!session && !guest) || isPasswordRecovery));
  const isGuestInApp = isSupabaseConfigured && !session && !isAppHidden;
  const canHaveReminders = isPushConfigured && getPushSupport() !== 'unsupported';

  // The phone's back gesture: study to the mountain, a tab to the path tab, and another
  // parasha to this week's. Only from there it leaves the app.
  useBackGesture(!isAppHidden && selectedPastParasha !== null, handleReturnToCurrentWeek);
  useBackGesture(!isAppHidden && activeTab !== 'path', () => handleChangeNavTab('path'));
  useBackGesture(!isAppHidden && mode !== 'home', () =>
    mode === 'quiz' ? handleExitQuiz() : handleReturnHome()
  );

  // After the first studies something opens by itself, once the celebration on
  // the mountain is over and nothing else is on the screen
  const canOpenByItself =
    mode === 'home' &&
    activeTab === 'path' &&
    !isAppHidden &&
    recentlyCompletedStep === null &&
    !chestModalState.open &&
    !archiveOpen &&
    !adminOpen &&
    !aboutOpen &&
    !inviteOpen &&
    gate === null &&
    feedbackScreen === null &&
    reminderOpen === null;
  useEffect(() => {
    if (!activeUserId || !canOpenByItself) return;
    if (wantsReminder) {
      if (!isReminderLoaded) return;
      setWantsReminder(false);
      if (reminder && !reminder.on) {
        // Not again by itself after the first study
        takeFirstStudyPopup(activeUserId, true);
        setReminderOpen('asked');
        return;
      }
    }
    // Someone who came to learn learns first
    if (wantsStudy) return;
    if (lostReminder) {
      openLostReminder();
      return;
    }
    // Without the server's answer it is not known whether to offer reminders, so all wait for it
    if (isPushConfigured && !reminder) return;
    const support = getPushSupport();
    const canOfferReminder =
      reminder !== null && !reminder.on && (support === 'ready' || support === 'home-screen');
    const popup = takeFirstStudyPopup(activeUserId, canOfferReminder);
    if (popup === 'reminder') setReminderOpen('first');
    if (popup === 'feedback') setFirstStudyOpen(true);
    if (popup === 'invite') setInviteOpen(true);
  }, [
    activeUserId,
    canOpenByItself,
    wantsStudy,
    lostReminder,
    openLostReminder,
    reminder,
    setReminderOpen,
    wantsReminder,
    isReminderLoaded,
  ]);

  // Without an account, only one thing opens by itself: the offer to keep what was studied
  useEffect(() => {
    if (!isGuestInApp || !canOpenByItself) return;
    const studies = takeGuestOffer();
    if (studies) setGate(studies === 1 ? 'firstStudy' : 'study');
  }, [isGuestInApp, canOpenByItself]);

  const currentWeekRecords = progress.parashaProgress[currentWeekKey] ?? {};
  const todayStep = getPrimaryActiveAliyah(currentWeekRecords);
  const isTodayStudied = currentWeekRecords[todayStep]?.completed === true;

  // A tapped reminder goes straight to the study. Once a week, it begins with whatever is first.
  useEffect(() => {
    if (!wantsStudy || !currentWeekParasha || isAppHidden) return;
    // Without the calendar it would open the wrong parasha
    if (mode !== 'home' || currentWeekParasha.isFallback) {
      studyOpened();
      return;
    }
    if (activeTab !== 'path') setActiveTab('path');
    if (selectedPastParasha) setSelectedPastParasha(null);
    if (activeTab !== 'path' || selectedPastParasha || !canOpenByItself || !isReminderLoaded) return;
    studyOpened();
    const step =
      (reminder?.weekday ?? null) === null
        ? todayStep
        : ALL_SEVEN_STEPS.find((s) => s <= maxUnlockedStep && !currentWeekRecords[s]?.completed);
    if (step && !currentWeekRecords[step]?.completed) handleSelectStep(step);
  }, [
    wantsStudy,
    studyOpened,
    currentWeekParasha,
    isAppHidden,
    mode,
    activeTab,
    selectedPastParasha,
    canOpenByItself,
    isReminderLoaded,
    reminder,
    todayStep,
    maxUnlockedStep,
    currentWeekRecords,
    handleSelectStep,
  ]);

  // A parasha that is saved whole simply opens, with or without a connection
  const showOffline =
    offline &&
    activeTab === 'path' &&
    currentWeekParasha !== null &&
    !isParashaSaved(currentWeekParasha);

  return (
    <div className="min-h-[100dvh] isolate w-full max-w-full overflow-x-clip bg-sand flex justify-center">
      {/* Global Floating "שכוייח" Celebration Popup Across Any Active Screen */}
      <ShkoyachPopup
        userId={activeUserId}
        activeTab={activeTab}
        mode={mode}
        enabled={!isAppHidden && isSupabaseConfigured}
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

      {chestModalState.open && !isAppHidden && (
        <ShabbatChestModal
          initialPearls={chestModalState.initialPearls}
          bonusPearls={chestModalState.bonusPearls}
          chestKind={chestModalState.kind}
          onCommitClaim={handleCommitChestClaim}
          onFinishClose={handleFinishCloseChest}
        />
      )}

      {archiveOpen && !isAppHidden && (
        <ParashaArchiveDrawer
          currentWeekParasha={currentWeekParasha ?? FALLBACK_CALENDAR}
          activeParashaId={activeParashaId}
          userId={activeUserId}
          localProgress={progress}
          onSelectParasha={handleSelectArchiveParasha}
          onArchiveItemsLoaded={setKnownPastParashiot}
          onClose={() => setArchiveOpen(false)}
        />
      )}

      {feedbackScreen && activeUserId && !isAppHidden && (
        <FeedbackModal
          userId={activeUserId}
          screen={feedbackScreen}
          onClose={handleCloseFeedback}
        />
      )}

      {gate && isGuestInApp && (
        <SignUpGate
          reason={gate}
          hour={wantedHour ?? DEFAULT_TIME}
          isHourChosen={wantedHour !== null}
          onChangeHour={(hour) => {
            setWantedHour(hour);
            updateOnboarding({ hour });
          }}
          onLeave={() => leaveToSignUp(gate === 'firstStudy' ? 'study' : gate)}
          onEmail={() => openAuthForm('signup', gate === 'firstStudy' ? 'study' : gate)}
          onClose={() => setGate(null)}
        />
      )}

      {aboutOpen && !isAppHidden && (
        <AboutModal
          userId={activeUserId}
          onOpenFeedback={() => {
            if (!activeUserId) return mailToUs();
            setAboutOpen(false);
            setFeedbackScreen('about');
          }}
          onClose={handleCloseAbout}
        />
      )}

      {firstStudyOpen && activeUserId && !isAppHidden && (
        <FirstStudyModal userId={activeUserId} onClose={handleCloseFirstStudy} />
      )}

      {inviteOpen && activeUserId && !isAppHidden && (
        <InviteModal
          userId={activeUserId}
          pearls={appSettings.invitePearls}
          onClose={handleCloseInvite}
        />
      )}

      {activeUserId && reminder && reminderOpen && !isAppHidden && (
        <ReminderModal
          userId={activeUserId}
          reminder={reminder.time || !wantedHour ? reminder : { ...reminder, time: wantedHour }}
          opening={reminderOpen}
          studiedToday={isTodayStudied}
          onChange={setReminder}
          onSaved={setReminderToast}
          onClose={() => setReminderOpen(null)}
        />
      )}

      {reminderToast && (
        <Toast onClose={() => setReminderToast(null)}>{reminderToast}</Toast>
      )}

      {activeUserId && !isAppHidden && mode === 'home' && (
        <InviteRewardNotice
          key={activeUserId}
          getKnownPearls={getKnownPearls}
          onRewards={handleInviteRewards}
        />
      )}

      {isAuthenticatedAdmin && adminOpen && !isAppHidden && (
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
        className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-x-clip"
      >
        {/* The paper stays in place while long pages scroll over it */}
        <div
          aria-hidden="true"
          className="paper paper-backdrop -z-10"
        />
        {authChecking ? (
          <div className="paper min-h-[100dvh] flex-1" />
        ) : preview && !isPasswordRecovery ? (
          <Onboarding
            variant={preview}
            onProgress={() => undefined}
            onFinish={() => {
              window.history.replaceState({}, '', window.location.pathname);
              setPreview(null);
            }}
            onSignIn={() => setPreview(null)}
          />
        ) : wantsOnboarding && !authForm ? (
          onboarding ? (
            <Onboarding
              variant={onboarding.variant}
              startAt={readOnboarding()?.step}
              onProgress={(step, answers) => {
                updateOnboarding({
                  ...answers,
                  step: Math.max(step, readOnboarding()?.step ?? 1),
                });
                if (answers.commentary) handleChangeTranslation(answers.commentary);
                if (answers.hour !== undefined) setWantedHour(answers.hour);
                void syncOnboarding();
              }}
              onFinish={() => {
                updateOnboarding({ finished: true });
                void syncOnboarding();
                enterAsGuest();
              }}
              onSignIn={() => openAuthForm('signin', 'onboarding')}
            />
          ) : (
            <div className="paper min-h-[100dvh] flex-1" />
          )
        ) : isAppHidden ? (
          <AuthScreen
            key={authForm}
            startAt={authForm ?? undefined}
            onClose={() => {
              takeSignUpReturn();
              setAuthForm(null);
            }}
            onContinueAsGuest={enterAsGuest}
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
                  streak={getCurrentStreak(
                    progress.streak,
                    progress.lastStudyDate,
                    appSettings.shabbatSafeStreak
                  )}
                  longestStreak={progress.longestStreak}
                  studiedToday={
                    progress.lastStudyDate === getTodayIsraelDate()
                  }
                  pearls={progress.pearls}
                  displayName={progress.displayName}
                  avatarUrl={progress.avatarUrl}
                  isLocalMode={!isSupabaseConfigured}
                  onOpenAdmin={
                    isAuthenticatedAdmin ? () => setAdminOpen(true) : undefined
                  }
                  onOpenFeedback={
                    activeUserId
                      ? () => setFeedbackScreen(activeTab)
                      : isGuestInApp
                        ? mailToUs
                        : undefined
                  }
                  onOpenAbout={
                    activeUserId || isGuestInApp ? () => setAboutOpen(true) : undefined
                  }
                  onOpenInvite={
                    activeUserId
                      ? () => setInviteOpen(true)
                      : isGuestInApp
                        ? () => setGate('invite')
                        : undefined
                  }
                  onOpenReminders={
                    reminder
                      ? () => setReminderOpen('asked')
                      : isGuestInApp && canHaveReminders
                        ? () => setGate('reminder')
                        : undefined
                  }
                  reminderNote={
                    isGuestInApp && wantedHour
                      ? HE.guest.remindersNote(wantedHour)
                      : !reminder?.on || !reminder.time
                      ? HE.reminders.menuOff
                      : isPushOff()
                        ? HE.reminders.menuLost
                        : describePlan({ time: reminder.time, weekday: reminder.weekday })
                  }
                  invitePearls={appSettings.invitePearls}
                  onRename={handleRename}
                  onUploadAvatar={handleUploadAvatar}
                  onRemoveAvatar={handleRemoveAvatar}
                  onDeleteAccount={handleDeleteAccount}
                  onAccountDeleted={handleAccountDeleted}
                  onSignOut={handleSignOut}
                  onSignIn={isGuestInApp ? () => openAuthForm('signin', 'menu') : undefined}
                  onKeepPearls={isGuestInApp ? () => setGate('pearls') : undefined}
                  pearlCounterRef={homePearlCounterRef}
                  impactNonce={homePearlImpactNonce}
                  closeSignal={navChangeNonce}
                  onBrandClick={handleGoHome}
                />

                {showOffline && currentWeekParasha ? (
                  <OfflineScreen
                    isPartlySaved={!currentWeekParasha.isFallback}
                    onContinue={() => setOffline(false)}
                    onRetry={handleRetryConnection}
                  />
                ) : activeTab === 'path' ? (
                  <SteppingPath
                    header={
                      <ParashaBanner
                        parasha={activeParasha}
                        isPastParasha={isPastParasha}
                        isNextParasha={isNextParasha}
                        onOpenArchive={() => setArchiveOpen(true)}
                        onReturnToCurrentWeek={handleReturnToCurrentWeek}
                      />
                    }
                    stepRecords={currentStepRecords}
                    maxUnlockedStep={maxUnlockedStep}
                    primaryActiveStep={primaryActiveStep}
                    unlockAllSteps={unlockAllSteps}
                    isPastParasha={isPastParasha}
                    isChestClaimed={isChestClaimed}
                    chestBonusPearls={appSettings.chestBonusPearls}
                    recentlyCompletedStep={recentlyCompletedStep}
                    scrollToSummitSignal={scrollToSummitSignal}
                    nextParashaName={
                      nextParasha && !isNextParashaDone ? nextParasha.hebrewName : null
                    }
                    onOpenNextParasha={() => {
                      if (nextParasha) handleSelectArchiveParasha(nextParasha, false);
                    }}
                    onPrepareStep={handlePrepareStep}
                    onSelectStep={handleSelectStep}
                    onOpenParashaChest={handleOpenParashaChest}
                    isFirstTime={isGuestInApp && progress.lastStudyDate === null}
                    onOfferReminder={
                      reminder && !reminder.on
                        ? () => setReminderOpen('asked')
                        : undefined
                    }
                  />
                ) : activeTab === 'shop' ? (
                  <ShopScreen
                    pearls={progress.pearls}
                    onReturnToPath={() => handleChangeNavTab('path')}
                    onSignUp={isGuestInApp ? () => setGate('shop') : undefined}
                  />
                ) : isGuestInApp ? (
                  <ChavuraGuest
                    isInvited={pendingJoinCode !== null}
                    onSignUp={(goal) => openAuthForm('signup', 'chavura', goal === 'create')}
                  />
                ) : (
                  <ChavuraScreen
                    key={chavuraRefreshKey}
                    startAt={chavuraStart}
                    userId={activeUserId}
                    isLocalMode={!isSupabaseConfigured}
                    currentWeekParasha={currentWeekParasha ?? FALLBACK_CALENDAR}
                    appSettings={appSettings}
                    currentPearlsBalance={progress.pearls}
                    studyingUserIds={studyingUserIds}
                    externalNoticeToast={chavuraExternalToast}
                    onClearExternalNotice={() => setChavuraExternalToast(null)}
                    onChavuraIdChanged={setActiveChavuraId}
                    onOpenChavuraChestCelebration={
                      handleOpenChavuraChestCelebration
                    }
                    onLaunchNoteRewardPearls={handleLaunchNoteRewardPearls}
                  />
                )}

                {!showOffline && (
                  <BottomNav
                    activeTab={activeTab}
                    onChangeTab={handleChangeNavTab}
                  />
                )}
              </>
            )}

            {mode === 'study' && (
              <StudyScreen
                // Starts anew when the verses arrive, at the place that was kept
                key={stepVerses.length > 0 ? 'open' : 'waiting'}
                startAt={resumeAt?.stage === 'reading' ? resumeAt : null}
                onPlace={handlePlace}
                verses={stepVerses}
                loading={loadingVerses}
                failed={versesFailed}
                onRetry={handleRetryVerses}
                showTaamim={progress.showTaamim}
                fontSizeStep={progress.fontSizeStep}
                translationMode={progress.translationMode}
                onChangeTranslation={handleChangeTranslation}
                onToggleTaamim={handleToggleTaamim}
                onChangeFontSize={handleChangeFontSize}
                onOpenFeedback={
                  activeUserId
                    ? () => setFeedbackScreen('study')
                    : isGuestInApp
                      ? mailToUs
                      : undefined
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
                saved={resumeAt?.stage === 'quiz' ? resumeAt : null}
                onPlace={handlePlace}
                onRecordCompletion={handleFinishQuiz}
                onReturnToPath={handleReturnFromVictory}
                onExit={handleExitQuiz}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
