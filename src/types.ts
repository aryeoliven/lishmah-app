export type TranslationMode = 'onkelos' | 'rashi' | 'en';

export type NavTab = 'path' | 'group' | 'shop';

/** Where feedback was sent from. Keep in sync with the check on `feedback.screen`. */
export type FeedbackScreen = NavTab | 'study' | 'about';

export type StepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type VerseFontSizeStep = 0 | 1 | 2 | 3;

export interface VerseData {
  id: string;
  chapter: number;
  verseNumber: number;
  indexInStep: number;
  hebrewWithTaamim: string;
  hebrewClean: string;
  onkelosWithTaamim: string;
  onkelosClean: string;
  rashi: string;
  /** Rashi did not load, which is not the same as no Rashi on this verse */
  rashiMissing?: boolean;
  english: string;
}

export interface StepDefinition {
  stepNumber: StepNumber;
  refs: string[];
  isFridayCluster: boolean;
  xpReward: number;
}

export interface ParashaCalendarData {
  parashaId: string;
  hebrewName: string;
  englishName: string;
  fullRef: string;
  steps: StepDefinition[];
  fetchedAt: number;
  isFallback?: boolean;
}

export interface ParashaProgressSummary {
  completedCount: number;
  chestClaimed: boolean;
}

export interface StepCompletionRecord {
  completed: boolean;
  bestQuizPearls: number;
  baseClaimed: boolean;
  completedAt: string;
  /** Legacy field migrated automatically to bestQuizPearls */
  pearls?: number;
}

export interface AppSettingsConfig {
  baseAliyahPearls: number;
  chestBonusPearls: number;
  shabbatSafeStreak: boolean;
  shabbatNotePearls: number;
  groupChestPearls: number;
  /** For the inviter, per friend who joins */
  invitePearls: number;
}

export type CompletionOutcomeMode =
  | 'first-completion'
  | 'replay-improved'
  | 'replay-review';

export interface CompletionEvaluation {
  outcome: CompletionOutcomeMode;
  baseAwarded: number;
  quizDeltaAwarded: number;
  totalPearlsAwarded: number;
  prevBestQuizPearls: number;
  newBestQuizPearls: number;
  earnedFlameToday: boolean;
  allSevenNowCompleted: boolean;
}

export interface UserProgress {
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  xp: number;
  streak: number;
  longestStreak: number;
  flamesBalance: number;
  pearls: number;
  lastStudyDate: string | null;
  parashaProgress: Record<string, Record<number, StepCompletionRecord>>;
  claimedChests: Record<string, boolean>;
  muted: boolean;
  showTaamim: boolean;
  fontSizeStep: VerseFontSizeStep;
  /** What opens after reading the verse twice */
  translationMode: TranslationMode;
}

export type QuizQuestionType = 'fill-blank' | 'multiple-choice' | 'binary-order';

export type CuratedQuestionType = 'multiple_choice' | 'fill_blank' | 'binary';

export interface CuratedQuestionRow {
  id: string;
  parasha_key: string;
  aliyah_num: StepNumber;
  language: string;
  question_type: CuratedQuestionType;
  prompt: string;
  options: string[];
  correct_index: number;
  sort_order: number;
}

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  promptLabel: string;
  verseContext?: string;
  verseRefBadge?: string;
  options: {
    id: string;
    text: string;
    subBadge?: string;
    isTorahFont?: boolean;
  }[];
  correctOptionId: string;
}

export type ChavuraRole = 'leader' | 'member';

export interface ChavuraInfo {
  id: string;
  name: string;
  inviteCode: string;
  dedication: string | null;
  studyTime: string | null;
  createdBy: string;
  maxMembers: number;
}

export interface ChavuraMemberStanding {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  role: ChavuraRole;
  weeklyPearls: number;
  weeklyAliyotCount: number;
  studiedToday: boolean;
}

export interface ChavuraWeeklyDashboard {
  chavura: ChavuraInfo;
  myRole: ChavuraRole;
  totalAliyotCompleted: number;
  targetAliyot: number;
  myWeeklyAliyotCount: number;
  myChestClaimed: boolean;
  groupChestPearls: number;
  members: ChavuraMemberStanding[];
}

export type ChavuraInteractionType = 'encourage' | 'nudge';

export interface IncomingChavuraInteraction {
  id: string;
  chavuraId: string;
  fromUserId: string;
  senderName: string;
  senderAvatarUrl: string | null;
  interactionType: ChavuraInteractionType;
  createdAt: string;
}

export interface ShabbatNoteItem {
  id: string;
  chavuraId: string;
  userId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  parashaKey: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  likesCount: number;
  likedByMe: boolean;
}

export interface AdminChavuraSummary {
  id: string;
  name: string;
  inviteCode: string;
  dedication: string | null;
  studyTime: string | null;
  memberCount: number;
  createdAt: string;
}

export interface AdminShabbatNoteSummary {
  id: string;
  content: string;
  parashaKey: string;
  chavuraName: string;
  authorName: string;
  createdAt: string;
}

export type UsageFrequency = 'new' | 'daily' | 'weekly' | 'monthly' | 'dormant';
export type UsageSource = 'invite' | 'link' | 'direct' | 'unknown';
export type UsageDevice = 'ios' | 'android' | 'desktop';

/** Built by the `user_context` database function. Dates are YYYY-MM-DD. */
export interface UserContext {
  joined: string;
  daysSinceJoined: number;
  lastActive: string | null;
  activeDays30: number;
  frequency: UsageFrequency;
  visits30: number;
  aliyot: number;
  studyDays: number;
  parashot: number;
  streak: number;
  longestStreak: number;
  pearls: number;
  chavura: string | null;
  notes: number;
  feedbackCount: number;
  /** Missing in feedback written before invites were counted */
  invitesShared?: number;
  friendsJoined?: number;
  device: UsageDevice | null;
  installed: boolean | null;
  source: UsageSource;
  inviter: string | null;
  inviterInferred: boolean;
  referrer: string | null;
}

export interface UsageTotals {
  newUsers: number;
  activeUsers: number;
  studyingUsers: number;
  aliyot: number;
  visits: number;
}

export interface AdminUsageUser {
  id: string;
  name: string;
  isAdmin: boolean;
  context: UserContext;
}

/** The answers after the first study. Keep in sync with the checks on `feedback`. */
export type StudyLiked = 'yes' | 'okay' | 'no';
/** Asked until 31.12.2026. Since then the onboarding asks how to study. */
export type LearningWay = 'verse' | 'all' | 'rashi' | 'app' | 'other';

export interface FirstStudyAnswers {
  liked: StudyLiked;
  way: LearningWay | null;
}

export interface AdminFeedbackItem {
  id: string;
  screen: FeedbackScreen;
  message: string;
  createdAt: string;
  name: string;
  /** The author as they were when writing */
  context: UserContext;
}

/** Who gets which onboarding: half and half, or one version for everyone */
export type OnboardingSplit = 'both' | 'short' | 'long';

/** One version of the onboarding. Every number is of people, unless it says otherwise. */
export interface OnboardingNumbers {
  people: number;
  /** Reached screen 1 to 5 */
  reached: number[];
  finished: number;
  studied: number;
  /** Aliyot of all of them together */
  aliyot: number;
  signedUp: number;
  studiedSignedUp: number;
  /** Out of those who began at least a day ago, and at least a week ago */
  couldReturn: number;
  returned: number;
  couldStay: number;
  stayed: number;
  /** Averages for one person; null while there is nobody */
  daysPerWeek: number | null;
  visitsPerWeek: number | null;
  rashi: number;
  onkelos: number;
  reminder: number;
}

/** Built by the `get_admin_onboarding` database function. Dates are YYYY-MM-DD. */
export interface AdminOnboarding {
  split: OnboardingSplit;
  startedOn: string | null;
  today: string;
  variants: Record<'short' | 'long', OnboardingNumbers>;
  signupFrom: Record<string, number>;
}

/** Built by the `get_admin_usage` database function. */
export interface AdminUsage {
  from: string;
  to: string;
  step: 'day' | 'week' | 'month';
  trackingSince: string | null;
  totalUsers: number;
  totals: UsageTotals;
  before: UsageTotals | null;
  series: { start: string; active: number; aliyot: number }[];
  /** Completions of aliyah 1 to 7 */
  aliyot: number[];
  quizAverage: number | null;
  inChavura: number;
  notes: number;
  encouragements: number;
  /** From `get_admin_about_usage`; null when it could not be loaded */
  about: { people: number; opens: number } | null;
  /** Accounts deleted by their users; null when it could not be loaded */
  deletedAccounts: number | null;
  /** From `get_admin_reminders`; null when it could not be loaded */
  reminders: AdminReminderStats | null;
  invites: { shared: number; sharers: number; joined: number; pearls: number };
  users: AdminUsageUser[];
  feedback: AdminFeedbackItem[];
  /** One for each user who answered; null when they could not be loaded */
  firstStudy: FirstStudyAnswers[] | null;
}

/** Built by the `get_admin_reminders` database function. `sent`, `opened` and `studied` count reminders, the rest people. */
export interface AdminReminderStats {
  onNow: number;
  weekly: number;
  /** How many have a reminder on now at each hour, and on each day for the weekly ones. Missing until the database is updated. */
  hours?: { hour: number; users: number }[];
  days?: { weekday: number; users: number }[];
  offered: number;
  turnedOn: number;
  turnedOff: number;
  blocked: number;
  /** Turned notifications off outside the app, and turned them on again */
  lost: number;
  regained: number;
  homeScreen: number;
  resumed: number;
  sent: number;
  opened: number;
  studied: number;
  /** By text, a key of PUSH_TEXTS */
  texts: { id: string; sent: number; opened: number; studied: number }[];
}

/** Built by the `get_admin_shop` database function. */
export interface AdminShopStats {
  trackingSince: string | null;
  /** By target: 'shop', 'prize:<id>' or 'filter:<id>'. Missing means never opened. */
  targets: Record<string, { users: number; views: number } | undefined>;
}
