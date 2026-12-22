import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  Camera,
  Download,
  Info,
  LogOut,
  MessageCircle,
  Music,
  Shield,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HE } from '../i18n/he';
import {
  getDeferredInstallPrompt,
  isIosSafariDevice,
  isRunningStandalone,
  subscribePwaInstall,
  triggerNativeInstallPrompt,
} from '../utils/pwaInstall';
import {
  isMusicEnabled,
  isSfxEnabled,
  playClick,
  playLocked,
  playStamp,
  subscribeMusicEnabled,
  subscribeSfxEnabled,
  toggleMusicEnabled,
  toggleSfxEnabled,
} from '../utils/sound';
import { BrandLogo } from './BrandLogo';
import { MemberAvatar } from './MemberAvatar';

interface TopStatsBarProps {
  streak: number;
  longestStreak?: number;
  flamesBalance?: number;
  pearls: number;
  displayName?: string;
  avatarUrl?: string | null;
  userId?: string | null;
  isLocalMode?: boolean;
  isAdmin?: boolean;
  surfaceMode?: 'study' | 'group';
  onOpenAdmin?: () => void;
  onOpenFeedback?: () => void;
  onOpenAbout?: () => void;
  onOpenInvite?: () => void;
  /** Pearls for each friend who joins */
  invitePearls?: number;
  onUploadAvatar?: (file: File) => Promise<boolean>;
  onRemoveAvatar?: () => Promise<boolean>;
  onSignOut?: () => void;
  variant?: 'default' | 'celebration' | 'celebration-light';
  pearlCounterRef?: RefObject<HTMLButtonElement>;
  impactNonce?: number;
  /** Changes whenever the user moves to another screen: closes any open popover */
  closePopoversSignal?: number;
  /** Tapping the logo takes the user home */
  onBrandClick?: () => void;
}

type ActiveTopPopover = 'streak' | 'pearls' | 'audio' | 'account' | null;

function getDisplayInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase();
}

interface AudioToggleRowProps {
  icon: ReactNode;
  label: string;
  enabled: boolean;
  onToggle: () => void;
}

function AudioToggleRow({
  icon,
  label,
  enabled,
  onToggle,
}: AudioToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-3 rounded-2xl bg-kviyus-bg/85 hover:bg-kviyus-bg px-3 py-2.5 border border-kviyus-sky/75 transition-colors active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
    >
      <span className="flex items-center gap-2 text-xs font-medium text-kviyus-fg">
        <span
          className={`shrink-0 transition-colors ${
            enabled ? 'text-kviyus-fg' : 'text-kviyus-muted/65'
          }`}
        >
          {icon}
        </span>
        <span>{label}</span>
      </span>

      <span
        dir="ltr"
        aria-hidden="true"
        className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          enabled
            ? 'bg-kviyus-fg'
            : 'bg-kviyus-sky/90 border border-kviyus-muted/20'
        }`}
      >
        <span
          className={`h-[18px] w-[18px] rounded-full bg-kviyus-surface shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            enabled ? 'translate-x-[16px]' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

export function TopStatsBar({
  streak,
  longestStreak,
  flamesBalance: _flamesBalance,
  pearls,
  displayName,
  avatarUrl = null,
  userId = null,
  isLocalMode = false,
  isAdmin = false,
  surfaceMode = 'study',
  onOpenAdmin,
  onOpenFeedback,
  onOpenAbout,
  onOpenInvite,
  invitePearls = 0,
  onUploadAvatar,
  onRemoveAvatar,
  onSignOut,
  variant = 'default',
  pearlCounterRef,
  impactNonce = 0,
  closePopoversSignal = 0,
  onBrandClick,
}: TopStatsBarProps) {
  void _flamesBalance;

  const [openPopover, setOpenPopover] = useState<ActiveTopPopover>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    isRunningStandalone()
  );
  const [canPromptInstall, setCanPromptInstall] = useState<boolean>(
    () => getDeferredInstallPrompt() !== null
  );
  const [musicEnabled, setMusicEnabledState] = useState<boolean>(() =>
    isMusicEnabled()
  );
  const [sfxEnabled, setSfxEnabledState] = useState<boolean>(() =>
    isSfxEnabled()
  );
  const isIosSafari = isIosSafariDevice();

  useEffect(() => {
    const syncInstallState = () => {
      setIsStandalone(isRunningStandalone());
      setCanPromptInstall(getDeferredInstallPrompt() !== null);
    };
    syncInstallState();
    return subscribePwaInstall(syncInstallState);
  }, []);

  useEffect(() => {
    setMusicEnabledState(isMusicEnabled());
    setSfxEnabledState(isSfxEnabled());
    const unsubMusic = subscribeMusicEnabled(setMusicEnabledState);
    const unsubSfx = subscribeSfxEnabled(setSfxEnabledState);
    return () => {
      unsubMusic();
      unsubSfx();
    };
  }, []);

  const isDarkCelebration = variant === 'celebration';
  const isLightCelebration = variant === 'celebration-light';
  const isCelebration = isDarkCelebration;
  const isCelebrationAny = isDarkCelebration || isLightCelebration;
  const isNightHeader = isDarkCelebration;

  const allAudioMuted = !musicEnabled && !sfxEnabled;
  const resolvedLongest = Math.max(longestStreak ?? streak, streak);
  const resolvedName =
    displayName?.trim() || HE.account.defaultReaderName;
  const avatarInitial = getDisplayInitial(resolvedName);

  // Moving to another screen closes whatever was open up here
  useEffect(() => {
    setOpenPopover(null);
    setAvatarError(null);
  }, [closePopoversSignal]);

  useEffect(() => {
    if (!openPopover) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopover(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openPopover]);

  const togglePopover = (target: Exclude<ActiveTopPopover, null>) => {
    playClick();
    setAvatarError(null);
    setOpenPopover((prev) => (prev === target ? null : target));
  };

  const handleAvatarFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadAvatar || uploadingAvatar) return;

    setAvatarError(null);
    setUploadingAvatar(true);
    const ok = await onUploadAvatar(file);
    setUploadingAvatar(false);

    if (ok) {
      playStamp();
    } else {
      playLocked();
      setAvatarError(HE.account.avatarUploadError);
    }
  };

  const handleRemoveAvatarClick = async () => {
    if (!onRemoveAvatar || uploadingAvatar) return;
    playClick();
    setAvatarError(null);
    setUploadingAvatar(true);
    const ok = await onRemoveAvatar();
    setUploadingAvatar(false);

    if (!ok) {
      playLocked();
      setAvatarError(HE.account.avatarUploadError);
    }
  };

  const headerBgClass = isDarkCelebration
    ? 'bg-transparent text-kviyus-surface'
    : isLightCelebration
    ? 'bg-transparent text-kviyus-fg'
    : surfaceMode === 'group'
    ? 'bg-gradient-to-b from-[#DCDFF2]/90 via-[#DCDFF2]/55 to-transparent backdrop-blur-[6px] text-kviyus-fg'
    : 'bg-gradient-to-b from-kviyus-sky/80 via-kviyus-sky/40 to-transparent text-kviyus-fg';

  return (
    <>
      {openPopover && (
        <div
          aria-hidden="true"
          onClick={() => {
            playClick();
            setOpenPopover(null);
          }}
          className="fixed inset-0 z-30"
        />
      )}

      <header
        className={`sticky top-0 z-40 h-[64px] flex items-center justify-between px-5 pt-3 pb-2 transition-colors duration-200 ${headerBgClass}`}
      >
        <BrandLogo
          lightText={isNightHeader}
          onClick={
            onBrandClick
              ? () => {
                  playClick();
                  setOpenPopover(null);
                  onBrandClick();
                }
              : undefined
          }
        />

        <div className="relative flex items-center gap-2">
          {/* Tappable Streak Flame Counter */}
          <button
            type="button"
            onClick={() => togglePopover('streak')}
            aria-label={HE.stats.streakAria}
            aria-expanded={openPopover === 'streak'}
            className={`flex items-center gap-1 select-none rounded-full px-1.5 py-1 transition-colors focus:outline-none ${
              openPopover === 'streak'
                ? isNightHeader
                  ? 'bg-chavura-night-surface'
                  : 'bg-kviyus-surface/75'
                : isNightHeader
                ? 'hover:bg-chavura-night-surface/60'
                : 'hover:bg-kviyus-surface/50'
            }`}
          >
            <img
              src="/illustrations/flame.svg"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className={`w-[18px] h-[20px] shrink-0 object-contain transition-opacity ${
                streak === 0 && !isNightHeader
                  ? 'grayscale opacity-45 brightness-110'
                  : ''
              }`}
            />
            <span
              className={`text-[1rem] font-medium tabular-nums leading-none ${
                isNightHeader ? 'text-kviyus-surface' : 'text-kviyus-fg'
              }`}
            >
              {streak}
            </span>
          </button>

          {/* Tappable Pearls Counter (~27% Larger Prominent Gem) */}
          <button
            ref={pearlCounterRef}
            key={impactNonce > 0 ? `impact-${impactNonce}` : 'pearl-idle'}
            type="button"
            onClick={() => togglePopover('pearls')}
            aria-label={HE.stats.pearlsAria}
            aria-expanded={openPopover === 'pearls'}
            className={`relative flex items-center gap-1.5 select-none rounded-full transition-colors focus:outline-none ${
              isCelebration
                ? 'bg-header-surface border border-gold px-3 py-1'
                : openPopover === 'pearls'
                ? isNightHeader
                  ? 'bg-chavura-night-surface px-1.5 py-1'
                  : 'bg-kviyus-surface/75 px-1.5 py-1'
                : isNightHeader
                ? 'px-1.5 py-1 hover:bg-chavura-night-surface/60'
                : 'px-1.5 py-1 hover:bg-kviyus-surface/50'
            } ${impactNonce > 0 ? 'animate-counter-bump' : ''}`}
          >
            {impactNonce > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full border-2 border-kviyus-today animate-socket-ring"
              />
            )}
            <img
              src="/illustrations/gem.png"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className={`w-7 h-7 shrink-0 object-contain transition-opacity ${
                pearls === 0 && !isNightHeader
                  ? 'grayscale opacity-45 brightness-110'
                  : 'gem-subtle-glow'
              }`}
            />
            <span
              className={`text-[1rem] font-medium tabular-nums leading-none ${
                isCelebration
                  ? 'text-gold-light'
                  : isNightHeader
                  ? 'text-kviyus-surface'
                  : 'text-kviyus-fg'
              }`}
            >
              {pearls}
            </span>
          </button>

          {/* Single Audio Icon Trigger Opening Compact Music & SFX Popover */}
          <button
            type="button"
            onClick={() => togglePopover('audio')}
            aria-label={HE.stats.audioControlsAria}
            aria-expanded={openPopover === 'audio'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors focus:outline-none ${
              openPopover === 'audio'
                ? isNightHeader
                  ? 'bg-chavura-night-surface text-gold-light border border-chavura-night-border'
                  : 'bg-kviyus-surface/85 text-kviyus-fg shadow-sm'
                : isCelebration
                ? 'bg-header-surface border border-header-border text-kviyus-surface hover:bg-primary'
                : isNightHeader
                ? !allAudioMuted
                  ? 'bg-chavura-night-surface text-chavura-night-text hover:text-gold-light border border-chavura-night-border'
                  : 'bg-chavura-night-surface/70 text-chavura-night-muted border border-chavura-night-border'
                : !allAudioMuted
                ? 'text-kviyus-muted hover:text-kviyus-fg hover:bg-kviyus-surface/55'
                : 'text-kviyus-muted/60 hover:text-kviyus-fg hover:bg-kviyus-surface/55'
            }`}
          >
            {allAudioMuted ? (
              <VolumeX className="w-[19px] h-[19px]" strokeWidth={1.75} />
            ) : (
              <Volume2 className="w-[19px] h-[19px]" strokeWidth={1.75} />
            )}
          </button>

          {/* Strictly Authenticated Admin Shield Trigger (absent for non-admins) */}
          {!isCelebrationAny && isAdmin === true && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                playClick();
                setOpenPopover(null);
                onOpenAdmin();
              }}
              aria-label={HE.admin.triggerAria}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors focus:outline-none ${
                isNightHeader
                  ? 'bg-chavura-night-surface text-gold-light border border-chavura-night-border hover:bg-primary hover:text-kviyus-surface'
                  : 'bg-kviyus-surface/75 text-kviyus-fg border border-white/70 hover:bg-kviyus-surface shadow-sm'
              }`}
            >
              <Shield className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}

          {/* Profile Avatar / Initial Trigger */}
          {!isCelebrationAny && onSignOut && (
            <button
              type="button"
              onClick={() => togglePopover('account')}
              aria-label={HE.account.buttonAria}
              aria-expanded={openPopover === 'account'}
              className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center transition-colors focus:outline-none ${
                openPopover === 'account'
                  ? 'ring-2 ring-kviyus-fg/50 bg-kviyus-surface text-kviyus-fg'
                  : isNightHeader
                  ? 'bg-chavura-night-surface text-chavura-night-text hover:text-gold-light border border-chavura-night-border'
                  : 'bg-kviyus-surface/85 text-kviyus-fg border border-white/80 shadow-[0_2px_10px_rgba(58,60,102,0.12)] hover:bg-kviyus-surface'
              }`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={resolvedName}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : avatarInitial ? (
                <span className="text-sm font-medium leading-none select-none">
                  {avatarInitial}
                </span>
              ) : (
                <User className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          )}

          {/* Airy Cream Popover Card */}
          {openPopover && (
            <div
              className={`absolute top-[calc(100%+10px)] end-0 z-50 kviyus-popover p-4 text-kviyus-fg text-start animate-stamp-pop ${
                openPopover === 'audio' ? 'w-[252px]' : 'w-[284px]'
              }`}
            >
              {/* Simplified Crystal-Clear Streak Popover (flames_balance hidden from UI) */}
              {openPopover === 'streak' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        src="/illustrations/flame.svg"
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className="w-4 h-[18px] shrink-0 object-contain"
                      />
                      <p className="text-sm font-medium text-kviyus-fg tabular-nums">
                        {HE.stats.currentStreakLine(streak)}
                      </p>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-kviyus-sky/60 text-[11px] font-medium text-kviyus-muted tabular-nums whitespace-nowrap">
                      {HE.stats.longestStreakBadge(resolvedLongest)}
                    </span>
                  </div>

                  <p className="text-xs font-normal leading-relaxed text-kviyus-muted">
                    {HE.stats.streakPopoverDesc}
                  </p>
                </div>
              )}

              {/* Pearls Popover */}
              {openPopover === 'pearls' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <img
                      src="/illustrations/gem.png"
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      className="w-[26px] h-[26px] shrink-0 object-contain gem-subtle-glow"
                    />
                    <p className="text-sm font-medium text-kviyus-fg tabular-nums">
                      {HE.stats.pearlsPopoverTitle(pearls)}
                    </p>
                  </div>
                  <p className="text-xs font-normal leading-relaxed text-kviyus-muted">
                    {HE.stats.pearlsPopoverDesc}
                  </p>
                  {onOpenInvite && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setOpenPopover(null);
                        onOpenInvite();
                      }}
                      className="glow-button mt-1 w-full !h-[46px] !px-3 !text-sm !rounded-2xl"
                    >
                      {HE.invite.openBtn(invitePearls)}
                    </button>
                  )}
                </div>
              )}

              {/* Compact Independent Background Music & UI SFX Popover */}
              {openPopover === 'audio' && (
                <div className="flex flex-col gap-2">
                  <AudioToggleRow
                    icon={<Music className="w-4 h-4" strokeWidth={1.75} />}
                    label={HE.stats.musicToggleLabel}
                    enabled={musicEnabled}
                    onToggle={() => {
                      toggleMusicEnabled();
                    }}
                  />
                  <AudioToggleRow
                    icon={<Volume2 className="w-4 h-4" strokeWidth={1.75} />}
                    label={HE.stats.sfxToggleLabel}
                    enabled={sfxEnabled}
                    onToggle={() => {
                      toggleSfxEnabled();
                    }}
                  />
                </div>
              )}

              {/* Profile Popover (Mirrors Both Independent Audio Toggles) */}
              {openPopover === 'account' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar
                        userId={userId ?? undefined}
                        displayName={resolvedName}
                        avatarUrl={avatarUrl}
                        size="lg"
                      />

                      <div className="flex flex-col gap-1 min-w-0">
                        <p className="text-sm font-medium text-kviyus-fg truncate">
                          {resolvedName}
                        </p>

                        {!isLocalMode && onUploadAvatar && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                void handleAvatarFileSelected(e);
                              }}
                              className="sr-only"
                            />
                            <button
                              type="button"
                              disabled={uploadingAvatar}
                              onClick={() => {
                                playClick();
                                fileInputRef.current?.click();
                              }}
                              className="px-2.5 py-0.5 rounded-full bg-kviyus-sky/75 text-kviyus-fg text-[11px] font-medium inline-flex items-center gap-1 hover:bg-kviyus-sky transition-colors"
                            >
                              <Camera
                                className="w-3 h-3 shrink-0"
                                strokeWidth={1.75}
                              />
                              <span>
                                {uploadingAvatar
                                  ? HE.account.uploadingAvatarBtn
                                  : HE.account.changeAvatarBtn}
                              </span>
                            </button>

                            {avatarUrl && onRemoveAvatar && !uploadingAvatar && (
                              <button
                                type="button"
                                onClick={() => {
                                  void handleRemoveAvatarClick();
                                }}
                                className="text-[11px] font-normal text-kviyus-muted hover:text-danger-lip inline-flex items-center gap-0.5 transition-colors"
                              >
                                <Trash2
                                  className="w-2.5 h-2.5"
                                  strokeWidth={1.75}
                                />
                                <span>{HE.account.removeAvatarBtn}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isLocalMode && (
                      <span className="px-2.5 py-0.5 rounded-full bg-kviyus-sky/60 text-[10px] font-medium text-kviyus-muted shrink-0">
                        {HE.account.localModeTag}
                      </span>
                    )}
                  </div>

                  {avatarError && (
                    <p className="text-xs font-medium text-danger-lip">
                      {avatarError}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-kviyus-bg/80 rounded-2xl px-3 py-2 flex items-center justify-between border border-kviyus-sky/70">
                      <span className="text-xs font-normal text-kviyus-muted">
                        {HE.account.streakWalletLabel}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-medium text-kviyus-fg tabular-nums">
                        <span>{streak}</span>
                        <img
                          src="/illustrations/flame.svg"
                          alt=""
                          aria-hidden="true"
                          loading="eager"
                          decoding="async"
                          className="w-3.5 h-4 object-contain"
                        />
                      </span>
                    </div>

                    <div className="bg-kviyus-bg/80 rounded-2xl px-3 py-2 flex items-center justify-between border border-kviyus-sky/70">
                      <span className="text-xs font-normal text-kviyus-muted">
                        {HE.account.pearlsWalletLabel}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-medium text-kviyus-fg tabular-nums">
                        <span>{pearls}</span>
                        <img
                          src="/illustrations/gem.png"
                          alt=""
                          aria-hidden="true"
                          loading="eager"
                          decoding="async"
                          className="w-[21px] h-[21px] object-contain gem-subtle-glow"
                        />
                      </span>
                    </div>
                  </div>

                  {/* Independent Music & UI SFX Toggles Mirrored Cleanly Inside Profile Popover */}
                  <div className="flex flex-col gap-2">
                    <AudioToggleRow
                      icon={<Music className="w-4 h-4" strokeWidth={1.75} />}
                      label={HE.account.musicLabel}
                      enabled={musicEnabled}
                      onToggle={() => {
                        toggleMusicEnabled();
                      }}
                    />
                    <AudioToggleRow
                      icon={<Volume2 className="w-4 h-4" strokeWidth={1.75} />}
                      label={HE.account.sfxLabel}
                      enabled={sfxEnabled}
                      onToggle={() => {
                        toggleSfxEnabled();
                      }}
                    />
                  </div>

                  {!isStandalone && canPromptInstall && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        void triggerNativeInstallPrompt().then((accepted) => {
                          if (accepted) {
                            setOpenPopover(null);
                          }
                        });
                      }}
                      className="glow-button w-full !h-[42px] !text-sm !rounded-xl"
                    >
                      <Download className="w-4 h-4" strokeWidth={1.75} />
                      <span>{HE.account.installAppBtn}</span>
                    </button>
                  )}

                  {!isStandalone && !canPromptInstall && isIosSafari && (
                    <p className="rounded-2xl bg-kviyus-sky/45 px-3 py-2 text-[11px] font-normal text-kviyus-muted text-start leading-snug">
                      {HE.account.installIosHint}
                    </p>
                  )}

                  {onOpenFeedback && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setOpenPopover(null);
                        onOpenFeedback();
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-kviyus-sky/45 hover:bg-kviyus-sky/75 text-xs font-medium text-kviyus-fg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle
                        aria-hidden="true"
                        className="w-3.5 h-3.5"
                        strokeWidth={1.75}
                      />
                      <span>{HE.feedback.openBtn}</span>
                    </button>
                  )}

                  {onOpenAbout && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setOpenPopover(null);
                        onOpenAbout();
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-kviyus-sky/45 hover:bg-kviyus-sky/75 text-xs font-medium text-kviyus-fg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Info
                        aria-hidden="true"
                        className="w-3.5 h-3.5"
                        strokeWidth={1.75}
                      />
                      <span>{HE.about.openBtn}</span>
                    </button>
                  )}

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setOpenPopover(null);
                        onSignOut();
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-kviyus-sky/45 hover:bg-kviyus-coral/25 text-xs font-medium text-kviyus-fg flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{HE.account.signOutBtn}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  );
}
