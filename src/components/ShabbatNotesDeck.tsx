import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pencil, PenLine, ThumbsUp, X } from 'lucide-react';
import { HE } from '../i18n/he';
import type { ShabbatNoteItem } from '../types';
import { playClick, playLocked, playShkoyach } from '../utils/sound';
import { getTodayIsraelDate } from '../utils/streak';
import type { ViewportPoint } from './FlyingPearls';
import { MemberAvatar } from './MemberAvatar';

const MAX_NOTE_CHARS = 240;

interface ShabbatNotesDeckProps {
  notes: ShabbatNoteItem[];
  currentUserId: string;
  hasClaimedWeeklyNoteReward: boolean;
  shabbatNotePearls: number;
  studyingUserIds: Set<string>;
  onPublishNote: (
    content: string,
    existingNoteId: string | null,
    originPoint: ViewportPoint
  ) => Promise<boolean>;
  onToggleLike: (noteId: string, currentlyLiked: boolean) => Promise<void>;
}

function formatNoteDayLabel(isoTimestamp: string): string {
  try {
    const dt = new Date(isoTimestamp);
    if (Number.isNaN(dt.getTime())) return HE.chavura.todayLabel;

    const noteIsraelDate = getTodayIsraelDate(dt);
    const todayIsrael = getTodayIsraelDate();
    if (noteIsraelDate === todayIsrael) {
      return HE.chavura.todayLabel;
    }

    const [tY, tM, tD] = todayIsrael.split('-').map(Number);
    const [nY, nM, nD] = noteIsraelDate.split('-').map(Number);
    const diffDays = Math.round(
      (Date.UTC(tY, tM - 1, tD) - Date.UTC(nY, nM - 1, nD)) / 86_400_000
    );
    if (diffDays === 1) {
      return HE.chavura.yesterdayLabel;
    }

    const weekday = new Date(Date.UTC(nY, nM - 1, nD)).getUTCDay();
    return HE.chavura.weekdayLabels[weekday] ?? HE.chavura.todayLabel;
  } catch {
    return HE.chavura.todayLabel;
  }
}

/**
 * Clean inline "רעיון על הפרשה" section on ChavuraScreen (matching group-screen-notes.png):
 * - Crisp title-sm heading aligned to start
 * - Smooth horizontal swipe/scroll cards on warm/airy #FFFAEF surfaces
 * - Strict ownership: friends' cards show ONLY "שכוייח" pill; own card shows subtle edit icon
 * - Clean .glow-button to write weekly idea (+3 pearls reward preserved)
 */
export function ShabbatNotesDeck({
  notes,
  currentUserId,
  hasClaimedWeeklyNoteReward,
  shabbatNotePearls,
  studyingUserIds,
  onPublishNote,
  onToggleLike,
}: ShabbatNotesDeckProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const firstCardRef = useRef<HTMLElement | null>(null);

  const [bouncingNoteId, setBouncingNoteId] = useState<string | null>(null);

  // Writer Modal State
  const [writerOpen, setWriterOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<ShabbatNoteItem | null>(null);
  const [draftText, setDraftText] = useState('');
  const [confirmPublishStep, setConfirmPublishStep] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const publishConfirmBtnRef = useRef<HTMLButtonElement | null>(null);

  // Always sort newest/latest-edited first (updated_at DESC)
  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => {
      const aTime = Math.max(
        Date.parse(a.updatedAt) || 0,
        Date.parse(a.createdAt) || 0
      );
      const bTime = Math.max(
        Date.parse(b.updatedAt) || 0,
        Date.parse(b.createdAt) || 0
      );
      return bTime - aTime;
    });
  }, [notes]);

  const myOwnNote = useMemo(
    () => sortedNotes.find((n) => n.userId === currentUserId) ?? null,
    [sortedNotes, currentUserId]
  );

  // Reset strip to newest card when top note changes
  const topNoteKey = sortedNotes[0]
    ? `${sortedNotes[0].id}:${sortedNotes[0].updatedAt}`
    : '';
  useEffect(() => {
    if (firstCardRef.current && scrollContainerRef.current) {
      firstCardRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'start',
        block: 'nearest',
      });
    }
  }, [topNoteKey]);

  useEffect(() => {
    if (!writerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !publishing) {
        setWriterOpen(false);
        setConfirmPublishStep(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [writerOpen, publishing]);

  const openWriter = (targetToEdit: ShabbatNoteItem | null) => {
    playClick();
    setEditingNote(targetToEdit);
    setDraftText(targetToEdit?.content ?? '');
    setConfirmPublishStep(false);
    setWriterOpen(true);
  };

  const closeWriter = () => {
    if (publishing) return;
    playClick();
    setWriterOpen(false);
    setConfirmPublishStep(false);
  };

  const handleToggleShkoyach = async (note: ShabbatNoteItem) => {
    if (note.userId === currentUserId) return;
    if (!note.likedByMe) {
      playShkoyach();
    } else {
      playClick();
    }
    setBouncingNoteId(note.id);
    window.setTimeout(() => {
      setBouncingNoteId((prev) => (prev === note.id ? null : prev));
    }, 320);
    await onToggleLike(note.id, note.likedByMe);
  };

  const handleFinalConfirmPublish = async () => {
    if (publishing) return;
    const trimmed = draftText.trim();
    if (!trimmed) {
      playLocked();
      return;
    }

    playClick();
    setPublishing(true);

    const rect = publishConfirmBtnRef.current?.getBoundingClientRect();
    const originPoint: ViewportPoint = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight * 0.56 };

    const ok = await onPublishNote(
      trimmed,
      editingNote?.id ?? null,
      originPoint
    );
    setPublishing(false);

    if (ok) {
      setWriterOpen(false);
      setConfirmPublishStep(false);
    } else {
      playLocked();
    }
  };

  const showRewardBadge =
    !myOwnNote && !hasClaimedWeeklyNoteReward && shabbatNotePearls > 0;

  const showRewardInWriter =
    !editingNote &&
    !myOwnNote &&
    !hasClaimedWeeklyNoteReward &&
    shabbatNotePearls > 0;

  return (
    <>
      <section className="mt-3 flex flex-col gap-4 w-full max-w-full">
        {/* Clean Section Title (title-sm 24/500) */}
        <h2 className="font-ui font-medium text-[1.5rem] leading-tight text-kviyus-fg tracking-tight text-start">
          {HE.chavura.parashaIdeaHeading}
        </h2>

        {/* Horizontal Swipe/Scroll Cards Strip */}
        {sortedNotes.length > 0 && (
          <div
            ref={scrollContainerRef}
            className="flex items-stretch gap-3.5 w-full max-w-full overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
          >
            {sortedNotes.map((note, idx) => {
              const isOwnNote = note.userId === currentUserId;
              const isStudying = studyingUserIds.has(note.userId);
              const cardSurfaceClass =
                idx % 2 === 0
                  ? 'kviyus-note-card-warm'
                  : 'kviyus-note-card-cool';

              return (
                <article
                  key={note.id}
                  ref={idx === 0 ? firstCardRef : undefined}
                  className={`snap-start shrink-0 ${cardSurfaceClass} p-5 flex flex-col justify-between min-h-[206px] ${
                    sortedNotes.length > 1 ? 'w-[84%]' : 'w-full'
                  }`}
                >
                  <div>
                    {/* Card Author Header */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar
                          userId={note.userId}
                          displayName={note.authorName}
                          avatarUrl={note.authorAvatarUrl}
                          size="md"
                        />

                        <div className="flex flex-col text-start min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[1rem] font-medium text-kviyus-fg truncate leading-snug">
                              {note.authorName}
                            </span>
                            {isStudying && (
                              <span
                                title={HE.chavura.studyingNowTooltip}
                                aria-label={HE.chavura.studyingNowTooltip}
                                className="relative inline-flex items-center justify-center w-2 h-2 shrink-0"
                              >
                                <span className="absolute inset-0 rounded-full bg-success animate-live-ping" />
                                <span className="relative w-2 h-2 rounded-full live-emerald-orb animate-live-twinkle" />
                              </span>
                            )}
                          </div>
                          <span className="text-[0.85rem] font-normal text-kviyus-muted">
                            {formatNoteDayLabel(
                              note.updatedAt || note.createdAt
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Strict Ownership: ONLY the user's own card shows a subtle edit button */}
                      {isOwnNote && (
                        <button
                          type="button"
                          onClick={() => openWriter(note)}
                          aria-label={HE.chavura.editNoteAria}
                          className="w-8 h-8 rounded-full bg-kviyus-surface/85 hover:bg-white border border-kviyus-sky/80 text-kviyus-fg flex items-center justify-center transition-colors shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>

                    {/* Idea Body Text */}
                    <p className="mt-4 text-[1.0625rem] font-normal leading-[1.65] text-kviyus-fg text-start whitespace-pre-line break-words">
                      {note.content}
                    </p>
                  </div>

                  {/* Card Footer: Tactile Shkoyach Pill with Counter Aligned to End */}
                  {!isOwnNote ? (
                    <div className="mt-5 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleShkoyach(note);
                        }}
                        className={`px-4 py-2 rounded-2xl text-[0.95rem] font-medium inline-flex items-center gap-2 transition-all active:scale-95 ${
                          note.likedByMe
                            ? 'bg-kviyus-success-soft text-kviyus-fg shadow-[0_4px_14px_rgba(132,137,226,0.24)]'
                            : 'bg-kviyus-surface/95 hover:bg-white text-kviyus-fg border border-white shadow-[0_3px_12px_rgba(58,60,102,0.06)]'
                        } ${
                          bouncingNoteId === note.id
                            ? 'animate-shkoyach-bounce'
                            : ''
                        }`}
                      >
                        <ThumbsUp
                          className="w-4 h-4 shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>{HE.chavura.shkoyachBtn}</span>
                        {note.likesCount > 0 && (
                          <span
                            className={`w-6 h-6 rounded-full text-xs font-medium leading-none tabular-nums inline-flex items-center justify-center ${
                              note.likedByMe
                                ? 'bg-kviyus-surface/90 text-kviyus-fg'
                                : 'bg-kviyus-sky/65 text-kviyus-fg'
                            }`}
                          >
                            {note.likesCount}
                          </span>
                        )}
                      </button>
                    </div>
                  ) : note.likesCount > 0 ? (
                    <div className="mt-5 flex items-center justify-end">
                      <span className="px-3.5 py-1.5 rounded-2xl bg-kviyus-success-soft/60 text-kviyus-fg text-xs font-medium inline-flex items-center gap-1.5">
                        <ThumbsUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>{HE.chavura.shkoyachBtn}</span>
                        <span className="w-5 h-5 rounded-full bg-kviyus-surface/90 text-kviyus-fg text-[11px] inline-flex items-center justify-center tabular-nums">
                          {note.likesCount}
                        </span>
                      </span>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}

        {/* Clean .glow-button to Write Weekly Idea (Shown When User Hasn't Written Yet) */}
        {!myOwnNote && (
          <button
            type="button"
            onClick={() => openWriter(null)}
            className="glow-button w-full"
          >
            <PenLine className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{HE.chavura.writeIdeaBtn}</span>
            {showRewardBadge && (
              <span className="px-2.5 py-0.5 rounded-full bg-kviyus-surface/95 text-kviyus-fg text-xs font-medium inline-flex items-center gap-1 shadow-sm">
                <img
                  src="/illustrations/gem.png"
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  className="w-5 h-5 object-contain gem-subtle-glow"
                />
                <span>{HE.chavura.writerRewardPill(shabbatNotePearls)}</span>
              </span>
            )}
          </button>
        )}
      </section>

      {/* HARMONIZED WRITER MODAL */}
      {writerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center kviyus-modal-scrim px-4 py-5 animate-modal-scrim-in"
          onClick={closeWriter}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              editingNote ? HE.chavura.writerEditTitle : HE.chavura.writerNewTitle
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[396px] kviyus-modal-card p-6 flex flex-col gap-4 animate-card-spring-enter text-start"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h3 className="font-ui font-medium text-[1.4rem] leading-tight text-kviyus-fg">
                  {editingNote
                    ? HE.chavura.writerEditTitle
                    : HE.chavura.writerNewTitle}
                </h3>

                {showRewardInWriter && (
                  <span className="px-2.5 py-0.5 rounded-full bg-kviyus-today/55 text-kviyus-fg text-xs font-medium inline-flex items-center gap-1">
                    <img
                      src="/illustrations/gem.png"
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="w-5 h-5 object-contain gem-subtle-glow"
                    />
                    <span>
                      {HE.chavura.writerRewardPill(shabbatNotePearls)}
                    </span>
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={publishing}
                onClick={closeWriter}
                aria-label={HE.chavura.closeWriterAria}
                className="w-9 h-9 rounded-full bg-kviyus-sky/60 text-kviyus-fg hover:bg-kviyus-sky flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.85} />
              </button>
            </div>

            <div className="relative flex flex-col gap-1.5">
              <textarea
                rows={4}
                maxLength={MAX_NOTE_CHARS}
                disabled={publishing || confirmPublishStep}
                value={draftText}
                onChange={(e) =>
                  setDraftText(e.target.value.slice(0, MAX_NOTE_CHARS))
                }
                placeholder={HE.chavura.writerPlaceholder}
                className="w-full p-4 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-[0.95rem] font-normal leading-relaxed text-kviyus-fg placeholder:text-kviyus-muted/75 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors resize-none"
              />

              <div className="flex justify-end">
                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    draftText.length >= MAX_NOTE_CHARS - 15
                      ? 'text-kviyus-coral'
                      : 'text-kviyus-muted'
                  }`}
                >
                  {HE.chavura.writerCharCounter(
                    draftText.length,
                    MAX_NOTE_CHARS
                  )}
                </span>
              </div>
            </div>

            {!confirmPublishStep ? (
              <button
                type="button"
                disabled={!draftText.trim()}
                onClick={() => {
                  if (!draftText.trim()) return;
                  playClick();
                  setConfirmPublishStep(true);
                }}
                className="glow-button w-full"
              >
                <PenLine className="w-4 h-4" strokeWidth={1.75} />
                <span>
                  {editingNote
                    ? HE.chavura.updateNoteBtn
                    : HE.chavura.publishBtn}
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-kviyus-sky/45 border border-kviyus-success/40 p-4 flex flex-col gap-3 animate-stamp-pop text-start">
                <p className="text-sm font-medium text-kviyus-fg">
                  {HE.chavura.confirmPublishPrompt}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    ref={publishConfirmBtnRef}
                    type="button"
                    disabled={publishing}
                    onClick={() => {
                      void handleFinalConfirmPublish();
                    }}
                    className="glow-button !h-[44px] !px-4 !text-sm !rounded-2xl"
                  >
                    <Check className="w-4 h-4" strokeWidth={1.75} />
                    <span>
                      {publishing
                        ? HE.chavura.publishingBtn
                        : HE.chavura.confirmPublishYes}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => {
                      playClick();
                      setConfirmPublishStep(false);
                    }}
                    className="h-[44px] rounded-2xl bg-kviyus-surface text-kviyus-fg border border-kviyus-sky text-sm font-medium hover:bg-white transition-colors"
                  >
                    {HE.chavura.backToEditBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
