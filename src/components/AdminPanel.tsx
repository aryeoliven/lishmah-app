import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { HE } from '../i18n/he';
import {
  adminDeleteChavuraInCloud,
  adminDeleteShabbatNoteInCloud,
  fetchAdminModerationData,
} from '../services/chavuraService';
import { updateAppSettingsInCloud } from '../services/progressService';
import {
  bulkImportQuestionsJsonInCloud,
  deleteCuratedQuestionInCloud,
  fetchCuratedQuestionsForAliyah,
  saveCuratedQuestionInCloud,
} from '../services/questionService';
import {
  fetchPastParashiotBatch,
  loadCachedParashaArchive,
  normalizeParashaKey,
} from '../services/sefaria';
import type {
  AdminChavuraSummary,
  AdminShabbatNoteSummary,
  AppSettingsConfig,
  CuratedQuestionRow,
  CuratedQuestionType,
  ParashaCalendarData,
  StepNumber,
} from '../types';
import { playClick, playLocked, playStamp } from '../utils/sound';
import { ALL_SEVEN_STEPS } from '../utils/storage';
import { AdminFeedbackTab } from './AdminFeedbackTab';
import { AdminTextsTab } from './AdminTextsTab';

type AdminTab = keyof typeof HE.admin.tabs;

const QUESTION_TYPES: readonly CuratedQuestionType[] = [
  'multiple_choice',
  'fill_blank',
  'binary',
];

interface AdminPanelProps {
  open: boolean;
  activeParasha: ParashaCalendarData;
  currentWeekParasha: ParashaCalendarData;
  knownPastParashiot: ParashaCalendarData[];
  appSettings: AppSettingsConfig;
  bypassDayLock: boolean;
  onToggleBypassDayLock: () => void;
  onSettingsUpdated: (next: AppSettingsConfig) => void;
  onAdminMarkSeven: () => Promise<boolean>;
  onAdminResetParasha: () => Promise<boolean>;
  onArchiveItemsLoaded?: (items: ParashaCalendarData[]) => void;
  onClose: () => void;
}

export function AdminPanel({
  open,
  activeParasha,
  currentWeekParasha,
  knownPastParashiot,
  appSettings,
  bypassDayLock,
  onToggleBypassDayLock,
  onSettingsUpdated,
  onAdminMarkSeven,
  onAdminResetParasha,
  onArchiveItemsLoaded,
  onClose,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('settings');
  const [toast, setToast] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Tab 1: Settings Draft State
  const [basePearlsDraft, setBasePearlsDraft] = useState<number>(
    appSettings.baseAliyahPearls
  );
  const [chestBonusDraft, setChestBonusDraft] = useState<number>(
    appSettings.chestBonusPearls
  );
  const [shabbatNotePearlsDraft, setShabbatNotePearlsDraft] = useState<number>(
    appSettings.shabbatNotePearls
  );
  const [groupChestPearlsDraft, setGroupChestPearlsDraft] = useState<number>(
    appSettings.groupChestPearls
  );
  const [invitePearlsDraft, setInvitePearlsDraft] = useState<number>(
    appSettings.invitePearls
  );
  const [shabbatSafeDraft, setShabbatSafeDraft] = useState<boolean>(
    appSettings.shabbatSafeStreak
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Tab 2: Question Bank State
  const activeParashaKey = normalizeParashaKey(activeParasha.englishName);
  const currentWeekKey = normalizeParashaKey(currentWeekParasha.englishName);

  const [selectedParashaKey, setSelectedParashaKey] =
    useState<string>(activeParashaKey);
  const [selectedAliyah, setSelectedAliyah] = useState<StepNumber>(1);
  const [pastOptions, setPastOptions] =
    useState<ParashaCalendarData[]>(knownPastParashiot);
  const [questionsList, setQuestionsList] = useState<CuratedQuestionRow[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorType, setEditorType] =
    useState<CuratedQuestionType>('multiple_choice');
  const [editorPrompt, setEditorPrompt] = useState('');
  const [editorOptions, setEditorOptions] = useState<[string, string, string]>([
    '',
    '',
    '',
  ]);
  const [editorCorrectIdx, setEditorCorrectIdx] = useState<number>(0);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkJsonText, setBulkJsonText] = useState('');
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const editorCardRef = useRef<HTMLDivElement | null>(null);

  // Tab 3: Testing Tools State
  const [markingSeven, setMarkingSeven] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resettingParasha, setResettingParasha] = useState(false);

  // Tab 4: Chavura Moderation State
  const [modLoading, setModLoading] = useState(false);
  const [modGroups, setModGroups] = useState<AdminChavuraSummary[]>([]);
  const [modNotes, setModNotes] = useState<AdminShabbatNoteSummary[]>([]);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<
    string | null
  >(null);
  const [confirmDeleteModNoteId, setConfirmDeleteModNoteId] = useState<
    string | null
  >(null);

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Sync settings draft & default active Parasha whenever Admin Panel opens
  useEffect(() => {
    if (!open) return;
    setBasePearlsDraft(appSettings.baseAliyahPearls);
    setChestBonusDraft(appSettings.chestBonusPearls);
    setShabbatNotePearlsDraft(appSettings.shabbatNotePearls);
    setGroupChestPearlsDraft(appSettings.groupChestPearls);
    setInvitePearlsDraft(appSettings.invitePearls);
    setShabbatSafeDraft(appSettings.shabbatSafeStreak);
    setSelectedParashaKey(activeParashaKey);
    setConfirmResetOpen(false);
    setConfirmDeleteId(null);
    setConfirmDeleteGroupId(null);
    setConfirmDeleteModNoteId(null);
  }, [open, appSettings, activeParashaKey]);

  useEffect(() => {
    if (knownPastParashiot.length > 0) {
      setPastOptions(knownPastParashiot);
    }
  }, [knownPastParashiot]);

  // Populate Parasha dropdown with cached or freshly fetched past Parashiot when opening Questions tab
  useEffect(() => {
    if (!open || activeTab !== 'questions') return;
    if (pastOptions.length > 0) return;

    const cached = loadCachedParashaArchive(currentWeekKey);
    if (cached && cached.items.length > 0) {
      setPastOptions(cached.items);
      onArchiveItemsLoaded?.(cached.items);
      return;
    }

    let cancelled = false;
    void fetchPastParashiotBatch({
      currentWeekParashaId: currentWeekKey,
      existingItems: [],
      startWeekOffset: 1,
      weeksToScan: 8,
    }).then((fetched) => {
      if (cancelled) return;
      setPastOptions(fetched.items);
      onArchiveItemsLoaded?.(fetched.items);
    });

    return () => {
      cancelled = true;
    };
  }, [open, activeTab, pastOptions.length, currentWeekKey, onArchiveItemsLoaded]);

  const selectableParashiot = useMemo(() => {
    const map = new Map<string, { key: string; hebrewName: string }>();
    const addItem = (item: ParashaCalendarData) => {
      const k = normalizeParashaKey(item.englishName);
      if (!map.has(k)) {
        map.set(k, { key: k, hebrewName: item.hebrewName });
      }
    };
    addItem(activeParasha);
    addItem(currentWeekParasha);
    for (const p of pastOptions) {
      addItem(p);
    }
    return Array.from(map.values());
  }, [activeParasha, currentWeekParasha, pastOptions]);

  const loadCuratedQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const rows = await fetchCuratedQuestionsForAliyah(
        selectedParashaKey,
        selectedAliyah
      );
      setQuestionsList(rows);
    } finally {
      setLoadingQuestions(false);
    }
  }, [selectedParashaKey, selectedAliyah]);

  useEffect(() => {
    if (!open || activeTab !== 'questions') return;
    void loadCuratedQuestions();
  }, [open, activeTab, loadCuratedQuestions]);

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

  const resetQuestionEditor = () => {
    setEditingId(null);
    setEditorType('multiple_choice');
    setEditorPrompt('');
    setEditorOptions(['', '', '']);
    setEditorCorrectIdx(0);
  };

  const loadModeration = useCallback(async () => {
    setModLoading(true);
    try {
      const data = await fetchAdminModerationData();
      setModGroups(data.groups);
      setModNotes(data.notes);
    } finally {
      setModLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || activeTab !== 'moderation') return;
    void loadModeration();
  }, [open, activeTab, loadModeration]);

  const handleSaveSettings = async () => {
    if (savingSettings) return;
    playClick();
    setSavingSettings(true);

    const nextSettings: AppSettingsConfig = {
      baseAliyahPearls: Math.max(0, Math.round(basePearlsDraft)),
      chestBonusPearls: Math.max(0, Math.round(chestBonusDraft)),
      shabbatNotePearls: Math.max(0, Math.round(shabbatNotePearlsDraft)),
      groupChestPearls: Math.max(0, Math.round(groupChestPearlsDraft)),
      invitePearls: Math.max(0, Math.round(invitePearlsDraft)),
      shabbatSafeStreak: shabbatSafeDraft,
    };

    const ok = await updateAppSettingsInCloud(nextSettings);
    setSavingSettings(false);

    if (ok) {
      playStamp();
      onSettingsUpdated(nextSettings);
      showToast(HE.admin.settingsTab.savedToast, false);
    } else {
      playLocked();
      showToast(HE.admin.settingsTab.saveErrorToast, true);
    }
  };

  const handleSelectEditorType = (nextType: CuratedQuestionType) => {
    playClick();
    setEditorType(nextType);
    if (nextType === 'binary' && editorCorrectIdx > 1) {
      setEditorCorrectIdx(0);
    }
  };

  const handleStartEditQuestion = (row: CuratedQuestionRow) => {
    playClick();
    setConfirmDeleteId(null);
    setEditingId(row.id);
    setEditorType(row.question_type);
    setEditorPrompt(row.prompt);
    setEditorOptions([
      row.options[0] ?? '',
      row.options[1] ?? '',
      row.options[2] ?? '',
    ]);
    setEditorCorrectIdx(row.correct_index);

    window.setTimeout(() => {
      editorCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
  };

  const handleSubmitQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingQuestion) return;

    const optionCount = editorType === 'binary' ? 2 : 3;
    const activeOpts = editorOptions
      .slice(0, optionCount)
      .map((s) => s.trim());

    if (!editorPrompt.trim() || activeOpts.some((o) => !o)) {
      playLocked();
      showToast(HE.admin.questionsTab.validationMissingFields, true);
      return;
    }

    const existingTarget = editingId
      ? questionsList.find((q) => q.id === editingId)
      : undefined;
    const nextSortOrder = existingTarget
      ? existingTarget.sort_order
      : questionsList.reduce((max, q) => Math.max(max, q.sort_order), 0) + 1;

    playClick();
    setSavingQuestion(true);

    const ok = await saveCuratedQuestionInCloud({
      id: editingId ?? undefined,
      parashaKey: selectedParashaKey,
      aliyahNum: selectedAliyah,
      questionType: editorType,
      prompt: editorPrompt.trim(),
      options: activeOpts,
      correctIndex: Math.min(editorCorrectIdx, optionCount - 1),
      sortOrder: nextSortOrder,
    });

    setSavingQuestion(false);

    if (ok) {
      playStamp();
      resetQuestionEditor();
      showToast(HE.admin.questionsTab.questionSavedToast, false);
      await loadCuratedQuestions();
    } else {
      playLocked();
      showToast(HE.admin.questionsTab.questionErrorToast, true);
    }
  };

  const handleConfirmDeleteQuestion = async (questionId: string) => {
    playClick();
    const ok = await deleteCuratedQuestionInCloud(questionId);
    setConfirmDeleteId(null);

    if (ok) {
      if (editingId === questionId) {
        resetQuestionEditor();
      }
      showToast(HE.admin.questionsTab.questionDeletedToast, false);
      await loadCuratedQuestions();
    } else {
      playLocked();
      showToast(HE.admin.questionsTab.questionErrorToast, true);
    }
  };

  const handleBulkImport = async () => {
    if (bulkImporting) return;
    setBulkError(null);
    playClick();
    setBulkImporting(true);

    const res = await bulkImportQuestionsJsonInCloud(
      selectedParashaKey,
      bulkJsonText
    );
    setBulkImporting(false);

    if (res.ok) {
      playStamp();
      setBulkJsonText('');
      setBulkOpen(false);
      showToast(
        HE.admin.questionsTab.bulkSuccessToast(res.importedCount ?? 0),
        false
      );
      await loadCuratedQuestions();
    } else {
      playLocked();
      setBulkError(res.errorMessage ?? HE.admin.questionsTab.bulkInvalidJson);
    }
  };

  const handleMarkSevenAction = async () => {
    if (markingSeven) return;
    playClick();
    setMarkingSeven(true);
    const ok = await onAdminMarkSeven();
    setMarkingSeven(false);

    if (ok) {
      playStamp();
      onClose();
    } else {
      playLocked();
      showToast(HE.admin.testingTab.actionErrorToast, true);
    }
  };

  const handleConfirmResetParasha = async () => {
    if (resettingParasha) return;
    playClick();
    setResettingParasha(true);
    const ok = await onAdminResetParasha();
    setResettingParasha(false);
    setConfirmResetOpen(false);

    if (ok) {
      playStamp();
      showToast(HE.admin.testingTab.resetDoneToast, false);
    } else {
      playLocked();
      showToast(HE.admin.testingTab.actionErrorToast, true);
    }
  };

  const handleModDeleteGroup = async (groupId: string) => {
    playClick();
    const ok = await adminDeleteChavuraInCloud(groupId);
    setConfirmDeleteGroupId(null);

    if (ok) {
      showToast(HE.admin.moderationTab.groupDeletedToast, false);
      setModGroups((prev) => prev.filter((g) => g.id !== groupId));
      await loadModeration();
    } else {
      playLocked();
      showToast(HE.admin.moderationTab.moderationErrorToast, true);
    }
  };

  const handleModDeleteNote = async (noteId: string) => {
    playClick();
    const ok = await adminDeleteShabbatNoteInCloud(noteId);
    setConfirmDeleteModNoteId(null);

    if (ok) {
      showToast(HE.admin.moderationTab.noteDeletedToast, false);
      setModNotes((prev) => prev.filter((n) => n.id !== noteId));
    } else {
      playLocked();
      showToast(HE.admin.moderationTab.moderationErrorToast, true);
    }
  };

  if (!open) return null;

  const visibleOptionCount = editorType === 'binary' ? 2 : 3;

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-outer-bg">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={HE.admin.title}
        className="relative w-full max-w-[430px] h-[100dvh] bg-study-bg sm:border-x sm:border-border-subtle flex flex-col overflow-hidden"
      >
        {/* Quiet Floating Confirmation / Error Toast */}
        {toast && (
          <div className="fixed top-16 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
            <div
              className={`px-4 py-2 rounded-full text-xs font-bold shadow-soft-card flex items-center gap-2 animate-stamp-pop ${
                toast.isError
                  ? 'bg-danger-soft border border-danger-lip text-danger-lip'
                  : 'bg-nav-dark text-surface'
              }`}
            >
              {toast.isError ? (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
              ) : (
                <Check
                  className="w-3.5 h-3.5 text-success-muted shrink-0"
                  strokeWidth={1.5}
                />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        {/* Top Bar Header */}
        <header className="bg-surface border-b border-border-subtle px-4 pt-3.5 pb-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-soft border border-primary-ring flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-primary" strokeWidth={1.5} />
            </div>
            <h2 className="text-base font-bold text-ink truncate">
              {HE.admin.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            aria-label={HE.admin.closeAria}
            className="w-9 h-9 rounded-xl bg-surface-subtle border border-border-subtle text-ink-secondary hover:text-ink flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </header>

        {/* Admin Tabs */}
        <div className="bg-surface px-3.5 pb-3 border-b border-border-subtle shrink-0">
          <div className="flex gap-0.5 overflow-x-auto bg-surface-subtle p-1 rounded-xl border border-border-subtle">
            {(
              [
                'settings',
                'questions',
                'testing',
                'moderation',
                'feedback',
                'texts',
              ] as const
            ).map((tabKey) => {
              const isTabActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => {
                    playClick();
                    setActiveTab(tabKey);
                  }}
                  className={`flex-auto shrink-0 py-2 px-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                    isTabActive
                      ? 'bg-surface text-ink border border-border-subtle shadow-soft-card'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {HE.admin.tabs[tabKey]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Content */}
        <main className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 torah-scroll">
          {/* TAB 1: APP SETTINGS */}
          {activeTab === 'settings' && (
            <div className="tactile-card p-4 flex flex-col gap-4 animate-card-spring-enter">
              {/* Base Aliyah Pearls Stepper */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.basePearlsLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setBasePearlsDraft((v) => Math.max(0, v - 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.5} />
                  </button>

                  <span className="w-11 text-center text-base font-bold text-ink tabular-nums">
                    {basePearlsDraft}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setBasePearlsDraft((v) => Math.min(50, v + 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Parasha Chest Bonus Pearls Stepper */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.chestBonusLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setChestBonusDraft((v) => Math.max(0, v - 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.5} />
                  </button>

                  <span className="w-11 text-center text-base font-bold text-ink tabular-nums">
                    {chestBonusDraft}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setChestBonusDraft((v) => Math.min(250, v + 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Shabbat Note Bonus Pearls Stepper */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.shabbatNotePearlsLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShabbatNotePearlsDraft((v) => Math.max(0, v - 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.5} />
                  </button>

                  <span className="w-11 text-center text-base font-bold text-ink tabular-nums">
                    {shabbatNotePearlsDraft}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShabbatNotePearlsDraft((v) => Math.min(100, v + 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Weekly Chavura Chest Bonus Pearls Stepper */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.groupChestPearlsLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setGroupChestPearlsDraft((v) => Math.max(0, v - 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.5} />
                  </button>

                  <span className="w-11 text-center text-base font-bold text-ink tabular-nums">
                    {groupChestPearlsDraft}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setGroupChestPearlsDraft((v) => Math.min(250, v + 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Friend Invite Pearls Stepper */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.invitePearlsLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setInvitePearlsDraft((v) => Math.max(0, v - 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" strokeWidth={1.5} />
                  </button>

                  <span className="w-11 text-center text-base font-bold text-ink tabular-nums">
                    {invitePearlsDraft}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setInvitePearlsDraft((v) => Math.min(250, v + 1));
                    }}
                    className="w-9 h-9 tactile-btn-surface flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Shabbat-Safe Streak Toggle */}
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="text-sm font-bold text-ink text-start">
                  {HE.admin.settingsTab.shabbatSafeLabel}
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={shabbatSafeDraft}
                  onClick={() => {
                    playClick();
                    setShabbatSafeDraft((v) => !v);
                  }}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold border-1.5 transition-all ${
                    shabbatSafeDraft
                      ? 'bg-success text-surface border-success-lip shadow-tactile-success-sm'
                      : 'bg-surface-subtle text-ink-secondary border-border-subtle'
                  }`}
                >
                  {shabbatSafeDraft
                    ? HE.admin.settingsTab.activeState
                    : HE.admin.settingsTab.inactiveState}
                </button>
              </div>

              {/* 3D Indigo Save Settings CTA */}
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => {
                  void handleSaveSettings();
                }}
                className={`mt-2 w-full py-3 text-sm font-bold flex items-center justify-center gap-2 ${
                  savingSettings
                    ? 'bg-primary-soft text-primary border-1.5 border-primary rounded-xl cursor-default'
                    : 'tactile-btn-primary'
                }`}
              >
                <Check className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {savingSettings
                    ? HE.admin.settingsTab.savingBtn
                    : HE.admin.settingsTab.saveBtn}
                </span>
              </button>
            </div>
          )}

          {/* TAB 2: QUESTION BANK */}
          {activeTab === 'questions' && (
            <div className="flex flex-col gap-3.5 animate-card-spring-enter">
              {/* Parasha & Aliyah 1-7 Selectors */}
              <div className="tactile-card p-3.5 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5 text-start">
                  <label
                    htmlFor="admin-parasha-select"
                    className="text-xs font-bold text-ink-secondary"
                  >
                    {HE.admin.questionsTab.parashaSelectLabel}
                  </label>
                  <select
                    id="admin-parasha-select"
                    value={selectedParashaKey}
                    onChange={(e) => {
                      playClick();
                      setSelectedParashaKey(e.target.value);
                      resetQuestionEditor();
                      setConfirmDeleteId(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-sm font-bold text-ink focus:outline-none focus:border-primary"
                  >
                    {selectableParashiot.map((item) => (
                      <option key={item.key} value={item.key}>
                        {`${HE.banner.parashaPrefix} ${item.hebrewName} (\u2066${item.key}\u2069)`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 text-start">
                  <span className="text-xs font-bold text-ink-secondary">
                    {HE.admin.questionsTab.aliyahSelectLabel}
                  </span>
                  <div className="grid grid-cols-7 gap-1">
                    {ALL_SEVEN_STEPS.map((num) => {
                      const isSelected = selectedAliyah === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            playClick();
                            setSelectedAliyah(num);
                            resetQuestionEditor();
                            setConfirmDeleteId(null);
                          }}
                          className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                            isSelected
                              ? 'bg-primary text-surface border-primary-lip'
                              : 'bg-surface-subtle text-ink-secondary border-border-subtle hover:text-ink'
                          }`}
                        >
                          {HE.steps.aliyot[num].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Existing Curated Questions List */}
              <div className="clean-chrome-card p-3.5 flex flex-col gap-2.5 text-start">
                <h3 className="text-xs font-bold text-ink-secondary">
                  {HE.admin.questionsTab.existingHeading(questionsList.length)}
                </h3>

                {loadingQuestions ? (
                  <p className="text-xs font-medium text-ink-muted py-3 text-center">
                    {HE.quiz.loadingQuiz}
                  </p>
                ) : questionsList.length === 0 ? (
                  <p className="text-xs font-medium text-ink-secondary py-2 leading-relaxed">
                    {HE.admin.questionsTab.emptyList}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {questionsList.map((row) => {
                      const isDeleting = confirmDeleteId === row.id;
                      const isEditingThis = editingId === row.id;

                      return (
                        <div
                          key={row.id}
                          className={`rounded-xl border p-3 flex flex-col gap-2 ${
                            isEditingThis
                              ? 'bg-primary-soft border-primary'
                              : 'bg-surface border-border-subtle'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-border-subtle text-[10px] font-bold text-ink-secondary">
                              {
                                HE.admin.questionsTab.typeLabels[
                                  row.question_type
                                ]
                              }
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartEditQuestion(row)}
                                className="px-2 py-1 rounded-lg bg-surface-subtle hover:bg-primary-soft border border-border-subtle text-[11px] font-bold text-ink inline-flex items-center gap-1 transition-colors"
                              >
                                <Pencil className="w-3 h-3" strokeWidth={1.5} />
                                <span>{HE.admin.questionsTab.editBtn}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  playClick();
                                  setConfirmDeleteId(
                                    isDeleting ? null : row.id
                                  );
                                }}
                                className="px-2 py-1 rounded-lg bg-surface-subtle hover:bg-danger-soft border border-border-subtle hover:border-danger-lip text-[11px] font-bold text-ink-secondary hover:text-danger-lip inline-flex items-center gap-1 transition-colors"
                              >
                                <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                                <span>{HE.admin.questionsTab.deleteBtn}</span>
                              </button>
                            </div>
                          </div>

                          <p className="font-torah text-sm font-medium text-ink leading-relaxed whitespace-pre-line">
                            {row.prompt}
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {row.options.map((optText, idx) => {
                              const isCorrect = idx === row.correct_index;
                              return (
                                <span
                                  key={idx}
                                  className={`px-2 py-0.5 rounded-lg text-xs font-torah border ${
                                    isCorrect
                                      ? 'bg-success-soft border-success text-success-lip font-bold'
                                      : 'bg-surface-subtle border-border-subtle text-ink-secondary'
                                  }`}
                                >
                                  {optText}
                                </span>
                              );
                            })}
                          </div>

                          {isDeleting && (
                            <div className="mt-1 rounded-xl bg-danger-soft border border-danger-lip px-3 py-2 flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-danger-lip">
                                {HE.admin.questionsTab.confirmDeletePrompt}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void handleConfirmDeleteQuestion(row.id);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-danger text-surface text-[11px] font-bold"
                                >
                                  {HE.admin.questionsTab.confirmDeleteYes}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-surface text-ink border border-border-subtle text-[11px] font-bold"
                                >
                                  {HE.admin.questionsTab.cancelBtn}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Direct Card Editor to Add / Edit a Curated Question */}
              <div
                ref={editorCardRef}
                className="tactile-card p-4 flex flex-col gap-3.5 text-start"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">
                    {editingId
                      ? HE.admin.questionsTab.editorEditHeading
                      : HE.admin.questionsTab.editorNewHeading}
                  </h3>

                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        resetQuestionEditor();
                      }}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      {HE.admin.questionsTab.cancelEditBtn}
                    </button>
                  )}
                </div>

                {/* Question Type Pill Selector */}
                <div className="grid grid-cols-3 gap-1.5">
                  {QUESTION_TYPES.map((qType) => {
                    const active = editorType === qType;
                    return (
                      <button
                        key={qType}
                        type="button"
                        onClick={() => handleSelectEditorType(qType)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-primary text-surface border-primary-lip'
                            : 'bg-surface-subtle text-ink-secondary border-border-subtle hover:text-ink'
                        }`}
                      >
                        {HE.admin.questionsTab.typeLabels[qType]}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    void handleSubmitQuestion(e);
                  }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="admin-q-prompt"
                      className="text-xs font-bold text-ink-secondary"
                    >
                      {HE.admin.questionsTab.promptLabel}
                    </label>
                    <textarea
                      id="admin-q-prompt"
                      rows={3}
                      value={editorPrompt}
                      onChange={(e) => setEditorPrompt(e.target.value)}
                      placeholder={HE.admin.questionsTab.promptPlaceholder}
                      className="w-full p-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-sm font-torah text-ink placeholder:font-ui placeholder:text-xs placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-ink-secondary">
                      {HE.admin.questionsTab.optionsLabel}
                    </span>

                    {Array.from({ length: visibleOptionCount }, (_, idx) => {
                      const isCorrect = editorCorrectIdx === idx;
                      return (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isCorrect}
                            aria-label={HE.admin.questionsTab.correctRadioAria(
                              idx
                            )}
                            onClick={() => {
                              playClick();
                              setEditorCorrectIdx(idx);
                            }}
                            className={`w-8 h-8 rounded-full border-1.5 flex items-center justify-center shrink-0 transition-all ${
                              isCorrect
                                ? 'bg-success text-surface border-success-lip shadow-tactile-success-sm'
                                : 'bg-surface-subtle text-transparent border-border-subtle hover:border-ink'
                            }`}
                          >
                            <Check className="w-4 h-4" strokeWidth={1.5} />
                          </button>

                          <input
                            type="text"
                            value={editorOptions[idx] ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditorOptions((prev) => {
                                const copy: [string, string, string] = [
                                  prev[0],
                                  prev[1],
                                  prev[2],
                                ];
                                copy[idx] = val;
                                return copy;
                              });
                            }}
                            placeholder={HE.admin.questionsTab.optionPlaceholder(
                              idx
                            )}
                            className={`flex-1 px-3 py-2 rounded-xl border text-sm font-torah text-ink placeholder:font-ui placeholder:text-xs placeholder:text-ink-muted focus:outline-none ${
                              isCorrect
                                ? 'bg-success-soft border-success'
                                : 'bg-surface-subtle border-border-subtle focus:border-primary focus:bg-surface'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    disabled={savingQuestion}
                    className={`mt-1 w-full py-3 text-sm font-bold flex items-center justify-center gap-2 ${
                      savingQuestion
                        ? 'bg-primary-soft text-primary border-1.5 border-primary rounded-xl cursor-default'
                        : 'tactile-btn-primary'
                    }`}
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                    <span>
                      {savingQuestion
                        ? HE.admin.questionsTab.savingQuestionBtn
                        : editingId
                        ? HE.admin.questionsTab.updateQuestionBtn
                        : HE.admin.questionsTab.addQuestionBtn}
                    </span>
                  </button>
                </form>
              </div>

              {/* Collapsible Fast JSON Bulk Import Panel */}
              <div className="clean-chrome-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setBulkOpen((v) => !v);
                    setBulkError(null);
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-start hover:bg-surface-subtle transition-colors"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                    <Upload className="w-4 h-4 text-primary" strokeWidth={1.5} />
                    <span>{HE.admin.questionsTab.bulkImportToggle}</span>
                  </span>
                  {bulkOpen ? (
                    <ChevronUp
                      className="w-4 h-4 text-ink-secondary"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <ChevronDown
                      className="w-4 h-4 text-ink-secondary"
                      strokeWidth={1.5}
                    />
                  )}
                </button>

                {bulkOpen && (
                  <div className="px-4 pb-4 pt-1 flex flex-col gap-2.5 text-start border-t border-border-subtle">
                    <p className="text-[11px] font-medium text-ink-secondary leading-relaxed">
                      {HE.admin.questionsTab.bulkImportHint}
                    </p>

                    <textarea
                      dir="ltr"
                      rows={5}
                      value={bulkJsonText}
                      onChange={(e) => {
                        setBulkJsonText(e.target.value);
                        setBulkError(null);
                      }}
                      className="w-full p-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-mono text-ink text-start focus:outline-none focus:border-primary focus:bg-surface"
                    />

                    {bulkError && (
                      <div className="rounded-xl bg-danger-soft border border-danger-lip px-3 py-2 flex items-start gap-2">
                        <AlertCircle
                          className="w-4 h-4 text-danger-lip shrink-0 mt-0.5"
                          strokeWidth={1.5}
                        />
                        <p className="text-xs font-semibold text-danger-lip leading-snug">
                          {bulkError}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={bulkImporting || !bulkJsonText.trim()}
                      onClick={() => {
                        void handleBulkImport();
                      }}
                      className={`w-full py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 ${
                        bulkImporting || !bulkJsonText.trim()
                          ? 'bg-surface-subtle text-ink-muted border border-border-subtle rounded-xl cursor-default'
                          : 'tactile-btn-primary'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {bulkImporting
                          ? HE.admin.questionsTab.bulkImportingBtn
                          : HE.admin.questionsTab.bulkImportBtn}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: TESTING TOOLS (ADMIN'S OWN ACCOUNT ONLY) */}
          {activeTab === 'testing' && (
            <div className="flex flex-col gap-3.5 animate-card-spring-enter">
              <div className="rounded-2xl bg-primary-soft border border-primary-ring px-4 py-2.5 flex items-center gap-2 text-start">
                <Shield
                  className="w-4 h-4 text-primary shrink-0"
                  strokeWidth={1.5}
                />
                <span className="text-xs font-bold text-primary">
                  {HE.admin.testingTab.accountOnlyNotice}
                </span>
              </div>

              <div className="tactile-card p-4 flex flex-col gap-4 text-start">
                {/* Bypass Day Lock Toggle */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-ink">
                      {HE.admin.testingTab.bypassDayLockLabel}
                    </span>
                    <span className="text-[11px] font-medium text-ink-secondary">
                      {HE.admin.testingTab.bypassDayLockDesc}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={bypassDayLock}
                    onClick={() => {
                      playClick();
                      onToggleBypassDayLock();
                    }}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold border-1.5 shrink-0 transition-all ${
                      bypassDayLock
                        ? 'bg-success text-surface border-success-lip shadow-tactile-success-sm'
                        : 'bg-surface-subtle text-ink-secondary border-border-subtle'
                    }`}
                  >
                    {bypassDayLock
                      ? HE.admin.settingsTab.activeState
                      : HE.admin.settingsTab.inactiveState}
                  </button>
                </div>

                <hr className="border-border-subtle" />

                {/* Mark 7 Aliyot (Treasure Chest Testing) */}
                <button
                  type="button"
                  disabled={markingSeven}
                  onClick={() => {
                    void handleMarkSevenAction();
                  }}
                  className={`w-full py-3 text-sm font-bold flex items-center justify-center gap-2 ${
                    markingSeven
                      ? 'bg-gold-soft text-gold-lip border-1.5 border-gold rounded-xl cursor-default'
                      : 'tactile-btn-gold'
                  }`}
                >
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                  <span>
                    {markingSeven
                      ? HE.admin.testingTab.markingSevenBtn
                      : HE.admin.testingTab.markSevenBtn}
                  </span>
                </button>

                {/* Danger-Accent Reset Progress on Active Parasha */}
                {!confirmResetOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setConfirmResetOpen(true);
                    }}
                    className="w-full py-3 tactile-btn-danger text-sm font-bold flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                    <span>{HE.admin.testingTab.resetParashaBtn}</span>
                  </button>
                ) : (
                  <div className="rounded-2xl bg-danger-soft border-1.5 border-danger-lip p-3.5 flex flex-col gap-3">
                    <p className="text-xs font-bold text-danger-lip leading-relaxed">
                      {HE.admin.testingTab.resetConfirmPrompt}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={resettingParasha}
                        onClick={() => {
                          void handleConfirmResetParasha();
                        }}
                        className="py-2 rounded-xl bg-danger text-surface border border-danger-lip text-xs font-bold"
                      >
                        {resettingParasha
                          ? HE.admin.testingTab.resettingBtn
                          : HE.admin.testingTab.resetConfirmYes}
                      </button>
                      <button
                        type="button"
                        disabled={resettingParasha}
                        onClick={() => {
                          playClick();
                          setConfirmResetOpen(false);
                        }}
                        className="py-2 rounded-xl bg-surface text-ink border border-border-subtle text-xs font-bold"
                      >
                        {HE.admin.questionsTab.cancelBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CHAVURA & SHABBAT NOTES MODERATION */}
          {activeTab === 'moderation' && (
            <div className="flex flex-col gap-4 animate-card-spring-enter">
              {modLoading ? (
                <div className="clean-chrome-card p-6 text-center">
                  <p className="text-xs font-bold text-ink-secondary">
                    {HE.admin.moderationTab.loading}
                  </p>
                </div>
              ) : (
                <>
                  {/* All Active Chavurot */}
                  <div className="tactile-card p-3.5 flex flex-col gap-2.5 text-start">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-ink-secondary">
                        {HE.admin.moderationTab.groupsHeading(modGroups.length)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          void loadModeration();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-primary-soft border border-border-subtle text-[11px] font-bold text-ink inline-flex items-center gap-1 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                        <span>{HE.admin.moderationTab.refreshBtn}</span>
                      </button>
                    </div>

                    {modGroups.length === 0 ? (
                      <p className="text-xs font-medium text-ink-muted py-2">
                        {HE.admin.moderationTab.emptyGroups}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {modGroups.map((grp) => {
                          const isDeletingGrp =
                            confirmDeleteGroupId === grp.id;
                          return (
                            <div
                              key={grp.id}
                              className="rounded-xl bg-surface-subtle border border-border-subtle p-3 flex flex-col gap-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-ink truncate">
                                    {grp.name}
                                  </p>
                                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-md bg-surface border border-border-subtle text-[10.5px] font-bold text-ink-secondary">
                                      {HE.admin.moderationTab.inviteCodeTag(
                                        grp.inviteCode
                                      )}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-primary-soft border border-primary-ring text-[10.5px] font-bold text-primary">
                                      {HE.admin.moderationTab.membersCountTag(
                                        grp.memberCount
                                      )}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setConfirmDeleteGroupId(
                                      isDeletingGrp ? null : grp.id
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-surface hover:bg-danger-soft border border-border-subtle hover:border-danger-lip text-[11px] font-bold text-ink-secondary hover:text-danger-lip inline-flex items-center gap-1 shrink-0 transition-colors"
                                >
                                  <Trash2
                                    className="w-3 h-3"
                                    strokeWidth={1.5}
                                  />
                                  <span>
                                    {HE.admin.moderationTab.deleteGroupBtn}
                                  </span>
                                </button>
                              </div>

                              {grp.dedication && (
                                <p className="text-xs font-medium text-ink-secondary leading-snug">
                                  {grp.dedication}
                                </p>
                              )}

                              {isDeletingGrp && (
                                <div className="rounded-xl bg-danger-soft border border-danger-lip px-3 py-2 flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-danger-lip">
                                    {
                                      HE.admin.moderationTab
                                        .confirmDeleteGroupPrompt
                                    }
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void handleModDeleteGroup(grp.id);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-danger text-surface text-[11px] font-bold"
                                    >
                                      {HE.admin.moderationTab.confirmDeleteYes}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playClick();
                                        setConfirmDeleteGroupId(null);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-surface text-ink border border-border-subtle text-[11px] font-bold"
                                    >
                                      {HE.admin.questionsTab.cancelBtn}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Recent Shabbat Notes Across All Groups */}
                  <div className="tactile-card p-3.5 flex flex-col gap-2.5 text-start">
                    <h3 className="text-xs font-bold text-ink-secondary">
                      {HE.admin.moderationTab.notesHeading(modNotes.length)}
                    </h3>

                    {modNotes.length === 0 ? (
                      <p className="text-xs font-medium text-ink-muted py-2">
                        {HE.admin.moderationTab.emptyNotes}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {modNotes.map((note) => {
                          const isDeletingNote =
                            confirmDeleteModNoteId === note.id;
                          return (
                            <div
                              key={note.id}
                              className="rounded-xl bg-surface-subtle border border-border-subtle p-3 flex flex-col gap-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                  <span className="text-xs font-bold text-ink">
                                    {note.authorName}
                                  </span>
                                  {note.chavuraName && (
                                    <span className="px-2 py-0.2 rounded-md bg-surface border border-border-subtle text-[10.5px] font-semibold text-ink-secondary">
                                      {note.chavuraName}
                                    </span>
                                  )}
                                  {note.parashaKey && (
                                    <span className="px-2 py-0.2 rounded-md bg-gold-soft border border-gold text-[10.5px] font-bold text-gold-lip">
                                      {`\u2066${note.parashaKey}\u2069`}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setConfirmDeleteModNoteId(
                                      isDeletingNote ? null : note.id
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-surface hover:bg-danger-soft border border-border-subtle hover:border-danger-lip text-[11px] font-bold text-ink-secondary hover:text-danger-lip inline-flex items-center gap-1 shrink-0 transition-colors"
                                >
                                  <Trash2
                                    className="w-3 h-3"
                                    strokeWidth={1.5}
                                  />
                                  <span>
                                    {HE.admin.moderationTab.deleteNoteBtn}
                                  </span>
                                </button>
                              </div>

                              <p className="text-xs font-medium text-ink leading-relaxed whitespace-pre-line break-words">
                                {note.content}
                              </p>

                              {isDeletingNote && (
                                <div className="rounded-xl bg-danger-soft border border-danger-lip px-3 py-2 flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-danger-lip">
                                    {
                                      HE.admin.moderationTab
                                        .confirmDeleteNotePrompt
                                    }
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void handleModDeleteNote(note.id);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-danger text-surface text-[11px] font-bold"
                                    >
                                      {HE.admin.moderationTab.confirmDeleteYes}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playClick();
                                        setConfirmDeleteModNoteId(null);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-surface text-ink border border-border-subtle text-[11px] font-bold"
                                    >
                                      {HE.admin.questionsTab.cancelBtn}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 5: USER FEEDBACK */}
          {activeTab === 'feedback' && <AdminFeedbackTab />}

          {/* TAB 6: APP TEXTS */}
          {activeTab === 'texts' && <AdminTextsTab />}
        </main>
      </div>
    </div>
  );
}
