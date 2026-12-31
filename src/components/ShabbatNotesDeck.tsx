import { useEffect, useMemo, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import type { ShabbatNoteItem } from '../types';
import { readNoteDraft, saveNoteDraft } from '../utils/noteDraft';
import { playClick, playLocked, playShkoyach } from '../utils/sound';
import { getTodayIsraelDate } from '../utils/streak';
import type { ViewportPoint } from './FlyingPearls';
import { MemberAvatar } from './MemberAvatar';
import { Button, Chip, FormError, Icon, IconButton, Kicker, LinkButton, Modal, TextArea } from './ui';

const MAX_NOTE_CHARS = 240;

interface ShabbatNotesDeckProps {
  notes: ShabbatNoteItem[];
  currentUserId: string;
  chavuraId: string;
  parashaKey: string;
  hasClaimedWeeklyNoteReward: boolean;
  shabbatNotePearls: number;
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

/** The week's ideas on the parasha, newest first, and the form for writing one */
export function ShabbatNotesDeck({
  notes,
  currentUserId,
  chavuraId,
  parashaKey,
  hasClaimedWeeklyNoteReward,
  shabbatNotePearls,
  onPublishNote,
  onToggleLike,
}: ShabbatNotesDeckProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Writer Modal State
  const [writerOpen, setWriterOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<ShabbatNoteItem | null>(null);
  const [draftText, setDraftText] = useState('');
  const [confirmPublishStep, setConfirmPublishStep] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);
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
    // Only the strip moves, never the page
    scrollContainerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  }, [topNoteKey]);

  const draftPlace = (note: ShabbatNoteItem | null) => ({
    chavuraId,
    parashaKey,
    noteId: note?.id ?? null,
  });

  const handleDraftChange = (value: string) => {
    const text = value.slice(0, MAX_NOTE_CHARS);
    setDraftText(text);
    saveNoteDraft(currentUserId, draftPlace(editingNote), text);
  };

  const openWriter = (targetToEdit: ShabbatNoteItem | null) => {
    playClick();
    setEditingNote(targetToEdit);
    const draft = readNoteDraft(currentUserId, draftPlace(targetToEdit));
    setDraftText(draft ?? targetToEdit?.content ?? '');
    setPublishFailed(false);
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
    setPublishFailed(false);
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
      saveNoteDraft(currentUserId, draftPlace(editingNote), '');
      setWriterOpen(false);
      setConfirmPublishStep(false);
    } else {
      playLocked();
      setPublishFailed(true);
    }
  };

  const givesReward =
    !editingNote &&
    !myOwnNote &&
    !hasClaimedWeeklyNoteReward &&
    shabbatNotePearls > 0;

  const writeLabel = (text: string) => (
    <>
      {text}
      {givesReward && (
        <span className="flex items-center gap-1.5">
          <span dir="ltr">+{shabbatNotePearls}</span>
          <Icon name="gem" size={22} />
        </span>
      )}
    </>
  );
  const writerTitle = editingNote ? HE.chavura.writerEditTitle : HE.chavura.writerNewTitle;

  return (
    <section className="mt-7">
      <Kicker>{HE.chavura.parashaIdeaHeading}</Kicker>

      {sortedNotes.length > 0 && (
        <div
          ref={scrollContainerRef}
          className="no-scrollbar -mx-6 mt-3.5 flex snap-x snap-mandatory scroll-px-6 items-stretch gap-2.5 overflow-x-auto px-6"
        >
          {sortedNotes.map((note) => {
            const isOwnNote = note.userId === currentUserId;
            return (
              <article
                key={note.id}
                className={`on-white flex shrink-0 snap-start flex-col rounded-card bg-white p-[18px] ${
                  sortedNotes.length > 1 ? 'w-[86%]' : 'w-full'
                }`}
              >
                <header className="flex items-center gap-3">
                  <MemberAvatar displayName={note.authorName} avatarUrl={note.authorAvatarUrl} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-18 leading-snug">{note.authorName}</h3>
                    <p className="mt-0.5 text-14 text-ink-soft">
                      {formatNoteDayLabel(note.updatedAt || note.createdAt)}
                    </p>
                  </div>
                  {isOwnNote && (
                    <IconButton
                      name="pencil"
                      size={22}
                      label={HE.chavura.editNoteAria}
                      onClick={() => openWriter(note)}
                      className="-m-2"
                    />
                  )}
                </header>
                <p className="mb-4 mt-3.5 flex-1 whitespace-pre-line break-words text-20">
                  {note.content}
                </p>
                {isOwnNote ? (
                  note.likesCount > 0 && (
                    <p className="flex h-10 items-center gap-2 text-16 text-ink-soft">
                      <Icon name="thumbs-up" size={22} className="text-ink" />
                      {HE.chavura.shkoyachBtn} {note.likesCount}
                    </p>
                  )
                ) : (
                  <Chip
                    icon="thumbs-up"
                    selected={note.likedByMe}
                    onClick={() => void handleToggleShkoyach(note)}
                    className="self-start"
                  >
                    {HE.chavura.shkoyachBtn}
                    {note.likesCount > 0 && <span>{note.likesCount}</span>}
                  </Chip>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!myOwnNote && (
        <Button className="mt-3.5" onClick={() => openWriter(null)}>
          {writeLabel(HE.chavura.writeIdeaBtn)}
        </Button>
      )}

      {writerOpen && (
        <Modal
          onClose={closeWriter}
          closeOutside={!draftText.trim()}
          label={writerTitle}
          closeLabel={HE.chavura.closeWriterAria}
          character="writer"
          characterWidth={150}
        >
          <Kicker>{writerTitle}</Kicker>
          <TextArea
            className="mt-4"
            rows={6}
            maxLength={MAX_NOTE_CHARS}
            readOnly={publishing || confirmPublishStep}
            value={draftText}
            onChange={(event) => handleDraftChange(event.target.value)}
            label={writerTitle}
            hideLabel
            placeholder={HE.chavura.writerPlaceholder}
            counter={HE.chavura.writerCharCounter(draftText.length, MAX_NOTE_CHARS)}
          />

          {confirmPublishStep ? (
            <div role="group" aria-label={HE.chavura.confirmPublishPrompt}>
              <p className="mt-4 text-20">{HE.chavura.confirmPublishPrompt}</p>
              {publishFailed && <FormError>{HE.chavura.errors.notePublishFailed}</FormError>}
              <Button
                ref={publishConfirmBtnRef}
                className="mt-3.5"
                disabled={publishing}
                onClick={() => void handleFinalConfirmPublish()}
              >
                {publishing ? HE.chavura.publishingBtn : HE.chavura.confirmPublishYes}
              </Button>
              <LinkButton
                className="-mb-2 mt-2"
                disabled={publishing}
                onClick={() => {
                  playClick();
                  setPublishFailed(false);
                  setConfirmPublishStep(false);
                }}
              >
                {HE.chavura.backToEditBtn}
              </LinkButton>
            </div>
          ) : (
            <Button
              className="mt-4"
              disabled={!draftText.trim()}
              onClick={() => {
                playClick();
                setConfirmPublishStep(true);
              }}
            >
              {editingNote ? HE.chavura.updateNoteBtn : writeLabel(HE.chavura.publishBtn)}
            </Button>
          )}
        </Modal>
      )}
    </section>
  );
}
