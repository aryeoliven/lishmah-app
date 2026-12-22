export type TranslationMode = 'onkelos' | 'rashi' | 'en';

export type NavTab = 'path' | 'group' | 'shop';

/** Where feedback was sent from. Keep in sync with the check on `feedback.screen`. */
export type FeedbackScreen = NavTab | 'study';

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

export interface AdminFeedbackItem {
  id: string;
  screen: FeedbackScreen;
  message: string;
  authorName: string;
  createdAt: string;
}
