import { useCallback, useEffect, useRef, useState } from 'react';
import { HE } from '../i18n/he';
import {
  claimChavuraChestInCloud,
  fetchChavuraShabbatNotes,
  fetchChavuraWeeklyDashboard,
  leaveChavuraInCloud,
  publishShabbatNoteInCloud,
  sendChavuraInteractionInCloud,
  toggleShabbatNoteLikeInCloud,
  updateChavuraDetailsInCloud,
} from '../services/chavuraService';
import { normalizeParashaKey } from '../services/sefaria';
import type {
  AppSettingsConfig,
  ChavuraMemberStanding,
  ChavuraWeeklyDashboard,
  ParashaCalendarData,
  ShabbatNoteItem,
} from '../types';
import { buildGroupInviteHref, logInviteShare } from '../services/inviteService';
import {
  playChestPeek,
  playChestRattle,
  playClick,
  playLocked,
  playStamp,
} from '../utils/sound';
import { ChavuraEmptyState } from './ChavuraEmptyState';
import type { ViewportPoint } from './FlyingPearls';
import { MemberAvatar } from './MemberAvatar';
import { ShabbatNotesDeck } from './ShabbatNotesDeck';
import { ShkoyachButton } from './ShkoyachButton';
import {
  Button,
  Character,
  Field,
  FormError,
  HitArea,
  Icon,
  InlineLink,
  Kicker,
  LinkButton,
  Modal,
  ProgressBar,
  TextArea,
  Toast,
} from './ui';

/** A normal load is shorter than this, so the waiting text does not flash */
const SHOW_WAITING_AFTER_MS = 1200;

const ALIYOT = [1, 2, 3, 4, 5, 6, 7];

interface ChavuraScreenProps {
  userId: string | null;
  /** Without a chavura yet: which form opens first */
  startAt?: 'join' | 'create';
  isLocalMode: boolean;
  currentWeekParasha: ParashaCalendarData;
  appSettings: AppSettingsConfig;
  currentPearlsBalance: number;
  studyingUserIds: Set<string>;
  externalNoticeToast?: string | null;
  onClearExternalNotice?: () => void;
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
  startAt,
  isLocalMode,
  currentWeekParasha,
  appSettings,
  currentPearlsBalance,
  studyingUserIds,
  externalNoticeToast,
  onClearExternalNotice,
  onChavuraIdChanged,
  onOpenChavuraChestCelebration,
  onLaunchNoteRewardPearls,
}: ChavuraScreenProps) {
  const currentParashaKey = normalizeParashaKey(currentWeekParasha.englishName);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);
  const [dashboard, setDashboard] = useState<ChavuraWeeklyDashboard | null>(
    null
  );
  const [notes, setNotes] = useState<ShabbatNoteItem[]>([]);
  const [hasClaimedNoteReward, setHasClaimedNoteReward] = useState(false);

  const [treasureOpen, setTreasureOpen] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDedication, setEditDedication] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingGroup, setSavingGroup] = useState(false);

  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leavingGroup, setLeavingGroup] = useState(false);
  const [claimingChest, setClaimingChest] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, durationMs = 3200) => {
    setToast(text);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), durationMs);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (externalNoticeToast) {
      showToast(externalNoticeToast, 3600);
      onClearExternalNotice?.();
    }
  }, [externalNoticeToast, onClearExternalNotice, showToast]);

  const loadAllChavuraData = useCallback(
    async (silent = false) => {
      if (!userId || isLocalMode) {
        setDashboard(null);
        onChavuraIdChanged(null);
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
      }

      // Not loaded is not "no chavura": a refresh keeps what is shown, a first load says so
      const failed = () => {
        if (!silent) setDashboard(null);
        setLoadFailed(true);
        setLoading(false);
      };

      if (!navigator.onLine) {
        failed();
        return;
      }

      let dash: ChavuraWeeklyDashboard | null;
      try {
        dash = await fetchChavuraWeeklyDashboard({
          userId,
          parashaKey: currentParashaKey,
          fallbackGroupChestPearls: appSettings.groupChestPearls,
        });
      } catch {
        failed();
        return;
      }

      if (!dash) {
        setLoadFailed(false);
        setDashboard(null);
        setNotes([]);
        onChavuraIdChanged(null);
        setLoading(false);
        return;
      }

      onChavuraIdChanged(dash.chavura.id);

      const notesBundle = await fetchChavuraShabbatNotes({
        chavuraId: dash.chavura.id,
        parashaKey: currentParashaKey,
        currentUserId: userId,
      });

      if (!notesBundle) {
        failed();
        return;
      }

      setLoadFailed(false);
      setDashboard(dash);
      setNotes(notesBundle.notes);
      setHasClaimedNoteReward(notesBundle.hasClaimedWeeklyNoteReward);
      setLoading(false);
    },
    [
      userId,
      isLocalMode,
      currentParashaKey,
      appSettings.groupChestPearls,
      onChavuraIdChanged,
    ]
  );

  useEffect(() => {
    void loadAllChavuraData(false);
  }, [loadAllChavuraData]);

  useEffect(() => {
    setSlowLoad(false);
    if (!loading) return;
    const timer = window.setTimeout(() => setSlowLoad(true), SHOW_WAITING_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const handleRetryLoad = useCallback(() => {
    setRetrying(true);
    void loadAllChavuraData(true).finally(() => setRetrying(false));
  }, [loadAllChavuraData]);

  // The connection is back: what was missing arrives by itself
  useEffect(() => {
    if (!loadFailed) return;
    window.addEventListener('online', handleRetryLoad);
    return () => window.removeEventListener('online', handleRetryLoad);
  }, [loadFailed, handleRetryLoad]);

  const handleCopyInviteCode = async (code: string) => {
    playClick();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      if (userId) void logInviteShare(userId, 'group');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleOpenEditGroup = () => {
    if (!dashboard) return;
    playClick();
    setEditError(null);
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
      setEditError(HE.chavura.errors.invalidGroupName);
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
      showToast(HE.chavura.groupUpdatedToast);
      await loadAllChavuraData(true);
    } else {
      playLocked();
      setEditError(HE.chavura.errors.generic);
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
      showToast(HE.chavura.leftGroupToast);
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
    if (res.pearlsAwarded === 0) return;

    onOpenChavuraChestCelebration({
      initialPearls: prevPearls,
      bonusPearls: res.pearlsAwarded,
      nextPearlsBalance: res.nextPearlsBalance,
    });
  };

  const handleTapTreasure = (canClaimNow: boolean) => {
    if (canClaimNow) {
      playChestPeek();
      void handleTapClaimChavuraTreasure();
    } else {
      playChestRattle();
      setTreasureOpen(true);
    }
  };

  const handleSendShkoyach = async (member: ChavuraMemberStanding) => {
    if (!dashboard || !userId) return;
    const ok = await sendChavuraInteractionInCloud({
      chavuraId: dashboard.chavura.id,
      fromUserId: userId,
      toUserId: member.userId,
      interactionType: 'encourage',
      parashaKey: currentParashaKey,
    });
    if (!ok) playLocked();
    showToast(
      ok
        ? HE.chavura.sentActionToast(member.displayName)
        : HE.chavura.errors.generic
    );
  };

  const handlePublishNote = async (
    content: string,
    existingNoteId: string | null,
    originPoint: ViewportPoint
  ): Promise<boolean> => {
    if (!dashboard || !userId || !navigator.onLine) return false;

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

    showToast(
      existingNoteId
        ? HE.chavura.noteUpdatedToast
        : HE.chavura.notePublishedToast
    );

    const refreshed = await fetchChavuraShabbatNotes({
      chavuraId: dashboard.chavura.id,
      parashaKey: currentParashaKey,
      currentUserId: userId,
    });
    if (refreshed) {
      setNotes(refreshed.notes);
      setHasClaimedNoteReward(refreshed.hasClaimedWeeklyNoteReward);
    }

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

    const showLiked = (liked: boolean) =>
      setNotes((prev) =>
        prev.map((n) =>
          n.id !== noteId || n.likedByMe === liked
            ? n
            : {
                ...n,
                likedByMe: liked,
                likesCount: Math.max(0, n.likesCount + (liked ? 1 : -1)),
              }
        )
      );
    showLiked(!currentlyLiked);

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
      if (refreshed) setNotes(refreshed.notes);
      else showLiked(currentlyLiked);
    }
  };

  const toastView = toast && <Toast onClose={() => setToast(null)}>{toast}</Toast>;

  if (isLocalMode || !userId) return <ChavuraEmptyState isLocalMode />;

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center px-7 pb-32" aria-busy="true">
        <p role="status" className="text-20">
          {slowLoad && HE.chavura.loading}
        </p>
      </main>
    );
  }

  if (!dashboard && loadFailed) {
    return (
      <main className="flex flex-1 flex-col px-7 pb-32 text-center">
        <div className="flex flex-1 items-center justify-center py-4">
          <Character name="thanks" width={200} />
        </div>
        <div role="alert">
          <h1 className="text-30">{HE.chavura.failedTitle}</h1>
          <p className="mb-8 mt-3.5 text-20">{HE.chavura.failedBody}</p>
        </div>
        <Button
          disabled={retrying}
          onClick={() => {
            playClick();
            handleRetryLoad();
          }}
        >
          {HE.offline.retryBtn}
        </Button>
        {toastView}
      </main>
    );
  }

  if (!dashboard) {
    return (
      <>
        <ChavuraEmptyState
          startAt={startAt}
          onGroupEntered={(chavura, mode) => {
            if (chavura) {
              showToast(
                mode === 'joined'
                  ? HE.chavura.welcomeJoinedToast(chavura.name)
                  : HE.chavura.welcomeCreatedToast(chavura.name)
              );
            }
            void loadAllChavuraData(true);
          }}
        />
        {toastView}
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
  const canClaim = goalReached && myWeeklyAliyotCount >= 1 && !myChestClaimed;
  const treasureTitle = HE.chavura.treasureParashaTitle(currentWeekParasha.hebrewName);
  const treasureProgress = HE.chavura.treasureWeeklyLabel(totalAliyotCompleted, targetAliyot);

  return (
    <main className="flex-1 px-6 pb-32 pt-2">
      <header className="text-center">
        <h1 className="break-words text-30">{chavura.name}</h1>
        {chavura.dedication && (
          <p className="mx-auto mt-2 max-w-[300px] text-balance text-16 text-ink-soft">
            {chavura.dedication}
          </p>
        )}
        <LinkButton
          icon="person-plus"
          onClick={() => {
            playClick();
            setCopiedCode(false);
            setInviteOpen(true);
          }}
        >
          {HE.chavura.inviteAria}
        </LinkButton>
      </header>

      {/* The shared treasure */}
      <section aria-label={treasureTitle}>
        <HitArea
          disabled={claimingChest}
          onClick={() => handleTapTreasure(canClaim)}
          aria-label={HE.chavura.treasureChestTapAria}
          className="mx-auto mb-2 mt-2.5 block"
        >
          <Character name={canClaim ? 'chest' : 'campfire'} width={canClaim ? 220 : 240} />
        </HitArea>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 className="text-17">{treasureTitle}</h2>
          <span className="text-14 text-ink-soft">{treasureProgress}</span>
        </div>
        <ProgressBar
          value={totalAliyotCompleted / Math.max(1, targetAliyot)}
          label={HE.chavura.treasureProgressAria}
          valueText={treasureProgress}
        />
        {myChestClaimed ? (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-16">
            <Icon name="check" size={20} />
            {HE.chavura.treasureClaimedBadge}
          </p>
        ) : canClaim ? (
          <Button
            icon="gem"
            className="mt-4"
            disabled={claimingChest}
            onClick={() => void handleTapClaimChavuraTreasure()}
          >
            {claimingChest ? HE.chavura.openingTreasureBtn : HE.chavura.openTreasureHeroBtn}
          </Button>
        ) : goalReached ? (
          <p className="mt-3 text-center text-16">{HE.chavura.needOneAliyahHint}</p>
        ) : null}
      </section>

      {/* Who studied this week */}
      <ol className="mt-5 flex flex-col gap-0.5">
        {members.map((member, index) => {
          const isMe = member.userId === userId;
          const done = Math.min(ALIYOT.length, member.weeklyAliyotCount);
          return (
            <li
              key={member.userId}
              data-member-card
              className={`flex min-h-[76px] items-center gap-3 ${
                isMe ? '-mx-3 rounded-card bg-white px-3' : 'border-t border-line'
              }`}
            >
              <span className="w-4 shrink-0 text-center text-17 text-ink-soft">{index + 1}</span>
              <span data-member-avatar className="shrink-0">
                <MemberAvatar displayName={member.displayName} avatarUrl={member.avatarUrl} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2 text-20 leading-snug">
                  <span className="truncate">{member.displayName}</span>
                  {!isMe && studyingUserIds.has(member.userId) && (
                    <InlineLink
                      onClick={() => {
                        playClick();
                        showToast(HE.chavura.studyingCallTooltip);
                      }}
                      aria-label={HE.chavura.studyingCallAria(member.displayName)}
                      className="shrink-0 py-1 text-14 leading-none"
                    >
                      {HE.chavura.studyingNowTooltip}
                    </InlineLink>
                  )}
                </div>
                <div
                  role="img"
                  aria-label={HE.chavura.memberAliyotAria(done)}
                  className="mt-1.5 flex gap-[3px]"
                >
                  {ALIYOT.map((aliyah) => (
                    <span
                      key={aliyah}
                      className={`h-[7px] w-4 rounded-segment ${
                        aliyah <= done ? 'bg-gold' : 'bg-line'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span
                role="img"
                aria-label={HE.shop.priceAria(member.weeklyPearls)}
                className="flex shrink-0 items-center gap-1 text-16 leading-none text-ink-soft"
              >
                <Icon name="gem" size={19} className="text-ink" />
                {member.weeklyPearls}
              </span>
              {isMe ? (
                <span className="w-11 shrink-0" />
              ) : (
                <ShkoyachButton
                  memberName={member.displayName}
                  onSend={() => void handleSendShkoyach(member)}
                />
              )}
            </li>
          );
        })}
      </ol>
      <ShabbatNotesDeck
        notes={notes}
        currentUserId={userId}
        chavuraId={chavura.id}
        parashaKey={currentParashaKey}
        hasClaimedWeeklyNoteReward={hasClaimedNoteReward}
        shabbatNotePearls={appSettings.shabbatNotePearls}
        onPublishNote={handlePublishNote}
        onToggleLike={handleToggleNoteLike}
      />

      <footer className="mt-6 flex flex-wrap justify-center gap-x-4">
        {myRole === 'leader' && (
          <LinkButton onClick={handleOpenEditGroup}>{HE.chavura.editGroupAria}</LinkButton>
        )}
        <LinkButton
          onClick={() => {
            playClick();
            setLeaveConfirmOpen(true);
          }}
        >
          {HE.chavura.leaveGroupBtn}
        </LinkButton>
      </footer>

      {toastView}

      {treasureOpen && (
        <Modal
          onClose={() => {
            playClick();
            setTreasureOpen(false);
          }}
          label={treasureTitle}
          character="chest"
          characterWidth={250}
        >
          <Kicker>{treasureTitle}</Kicker>
          <p className="mt-4 text-20">
            {HE.chavura.treasureExplainBody(targetAliyot, groupChestPearls)}
          </p>
          <Button
            className="mt-6"
            onClick={() => {
              playClick();
              setTreasureOpen(false);
            }}
          >
            {HE.chavura.closeModalBtn}
          </Button>
        </Modal>
      )}

      {inviteOpen && (
        <Modal
          onClose={() => {
            playClick();
            setInviteOpen(false);
          }}
          label={HE.chavura.inviteAria}
          character="pair"
          characterWidth={230}
        >
          <Kicker>{HE.chavura.inviteCodeTitle}</Kicker>
          <p dir="ltr" className="mt-4 select-all text-40">
            {chavura.inviteCode}
          </p>
          <LinkButton
            icon={copiedCode ? 'check' : 'copy'}
            className="mt-1"
            onClick={() => void handleCopyInviteCode(chavura.inviteCode)}
          >
            <span aria-live="polite">
              {copiedCode ? HE.chavura.copiedCodeBtn : HE.chavura.copyCodeBtn}
            </span>
          </LinkButton>
          <a
            href={buildGroupInviteHref(chavura, userId)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              playClick();
              void logInviteShare(userId, 'group');
            }}
            className="blue-grain mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-control text-16 leading-none"
          >
            <Icon name="message" size={22} />
            {HE.chavura.whatsappInviteBtn}
          </a>
        </Modal>
      )}

      {editModalOpen && (
        <Modal
          onClose={() => {
            if (!savingGroup) setEditModalOpen(false);
          }}
          closeOutside={false}
          label={HE.chavura.editGroupTitle}
          align="start"
        >
          <Kicker>{HE.chavura.editGroupTitle}</Kicker>
          <form
            onSubmit={(event) => void handleSaveGroupDetails(event)}
            className="mt-5 flex flex-col gap-4"
          >
            <Field
              label={HE.chavura.groupNameLabel}
              maxLength={40}
              value={editName}
              onChange={(event) => {
                setEditName(event.target.value);
                setEditError(null);
              }}
            />
            <TextArea
              label={HE.chavura.dedicationLabel}
              rows={3}
              maxLength={140}
              value={editDedication}
              onChange={(event) => setEditDedication(event.target.value)}
              placeholder={HE.chavura.dedicationPlaceholder}
            />
            {editError && <FormError>{editError}</FormError>}
            <Button type="submit" disabled={savingGroup}>
              {savingGroup ? HE.chavura.savingGroupBtn : HE.chavura.saveGroupBtn}
            </Button>
          </form>
        </Modal>
      )}

      {leaveConfirmOpen && (
        <Modal
          onClose={() => {
            if (!leavingGroup) setLeaveConfirmOpen(false);
          }}
          label={HE.chavura.leaveGroupBtn}
          character="sad"
          characterWidth={130}
        >
          <h2 className="text-24">{HE.chavura.leaveConfirmPrompt}</h2>
          <Button
            className="mt-6"
            disabled={leavingGroup}
            onClick={() => void handleConfirmLeaveGroup()}
          >
            {leavingGroup ? HE.chavura.leavingBtn : HE.chavura.leaveConfirmYes}
          </Button>
          <LinkButton
            className="-mb-2 mt-2"
            disabled={leavingGroup}
            onClick={() => {
              playClick();
              setLeaveConfirmOpen(false);
            }}
          >
            {HE.chavura.cancelBtn}
          </LinkButton>
        </Modal>
      )}
    </main>
  );
}
