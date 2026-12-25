import { useState } from 'react';
import { AlertCircle, ChevronLeft, Plus } from 'lucide-react';
import { HE } from '../i18n/he';
import {
  createChavuraInCloud,
  joinChavuraByCode,
  sanitizeInviteCode,
} from '../services/chavuraService';
import type { ChavuraInfo } from '../types';
import { playClick, playLocked, playVictoryFanfare } from '../utils/sound';

type EmptyCardTab = 'join' | 'create';

interface ChavuraEmptyStateProps {
  initialInviteCode?: string | null;
  isLocalMode?: boolean;
  onGroupEntered: (
    chavura: ChavuraInfo | null,
    mode: 'joined' | 'created'
  ) => void;
}

export function ChavuraEmptyState({
  initialInviteCode = null,
  isLocalMode = false,
  onGroupEntered,
}: ChavuraEmptyStateProps) {
  const [tab, setTab] = useState<EmptyCardTab>('join');
  const [code, setCode] = useState<string>(
    initialInviteCode ? sanitizeInviteCode(initialInviteCode) : ''
  );
  const [groupName, setGroupName] = useState('');
  const [dedication, setDedication] = useState('');
  const [studyTime, setStudyTime] = useState('21:00');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isLocalMode) {
    return (
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-32 pt-10 w-full max-w-full overflow-x-hidden">
        <div className="kviyus-modal-card px-6 pb-8 pt-3 mt-10 flex flex-col items-center text-center max-w-[336px] w-full animate-card-spring-enter">
          <img
            src="/illustrations/cloud.png"
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="-mt-20 mb-2 w-[176px] max-w-[78%] h-auto object-contain select-none pointer-events-none animate-parasha-chest-float"
          />
          <h2 className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg">
            {HE.chavura.localModeNotice}
          </h2>
        </div>
      </main>
    );
  }

  const handleJoinSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const cleaned = sanitizeInviteCode(code);
    if (cleaned.length !== 6) {
      playLocked();
      setErrorMsg(HE.chavura.errors.invalidCode);
      return;
    }

    playClick();
    setSubmitting(true);
    const res = await joinChavuraByCode(cleaned);
    setSubmitting(false);

    if (!res.ok) {
      playLocked();
      setErrorMsg(res.errorMessage);
      return;
    }

    playVictoryFanfare(false);
    onGroupEntered(res.chavura, 'joined');
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmedName = groupName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 40) {
      playLocked();
      setErrorMsg(HE.chavura.errors.invalidGroupName);
      return;
    }

    playClick();
    setSubmitting(true);
    const res = await createChavuraInCloud({
      name: trimmedName,
      dedication: dedication.trim(),
      studyTime: studyTime.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      playLocked();
      setErrorMsg(res.errorMessage);
      return;
    }

    playVictoryFanfare(false);
    onGroupEntered(res.chavura, 'created');
  };

  return (
    <main className="relative z-10 flex-1 flex flex-col justify-center px-5 pb-32 pt-4 w-full max-w-full overflow-x-hidden">
      {/* Companion Cloud + Airy Heading */}
      <div className="flex flex-col items-center text-center mb-5">
        <img
          src="/illustrations/cloud.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="w-[152px] h-auto object-contain select-none pointer-events-none mb-1 animate-parasha-chest-float"
        />
        <h2 className="font-ui font-medium text-[1.75rem] leading-tight text-kviyus-fg tracking-tight">
          {HE.chavura.emptyHeading}
        </h2>
        <p className="mt-2 text-sm font-normal leading-relaxed text-kviyus-muted">
          {HE.chavura.emptySubtitle}
        </p>
      </div>

      <div className="kviyus-modal-card p-6 animate-card-spring-enter">
        {/* Segmented Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#EBEDF8] p-1.5 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => {
              playClick();
              setTab('join');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl text-xs font-medium transition-all ${
              tab === 'join'
                ? 'bg-kviyus-surface text-kviyus-fg shadow-sm'
                : 'text-kviyus-muted hover:text-kviyus-fg'
            }`}
          >
            {HE.chavura.joinTab}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setTab('create');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl text-xs font-medium transition-all ${
              tab === 'create'
                ? 'bg-kviyus-surface text-kviyus-fg shadow-sm'
                : 'text-kviyus-muted hover:text-kviyus-fg'
            }`}
          >
            {HE.chavura.createTab}
          </button>
        </div>

        {tab === 'join' ? (
          <form onSubmit={handleJoinSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 items-center">
              <label
                htmlFor="chavura-join-code"
                className="text-xs font-medium text-kviyus-muted"
              >
                {HE.chavura.codeLabel}
              </label>

              <input
                id="chavura-join-code"
                type="text"
                dir="ltr"
                maxLength={6}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                value={code}
                onChange={(e) => {
                  setCode(sanitizeInviteCode(e.target.value).slice(0, 6));
                  setErrorMsg(null);
                }}
                placeholder={HE.chavura.codePlaceholder}
                className="w-full max-w-[236px] py-3 px-4 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-center font-ui text-2xl font-medium tracking-[0.28em] text-kviyus-fg placeholder:text-kviyus-muted/40 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-kviyus-coral/20 border border-kviyus-coral/50 px-3.5 py-2.5 flex items-start gap-2 text-start">
                <AlertCircle
                  className="w-4 h-4 text-kviyus-fg shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <p className="text-xs font-medium text-kviyus-fg leading-snug">
                  {errorMsg}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="glow-button w-full"
            >
              <span>
                {submitting ? HE.chavura.joiningBtn : HE.chavura.joinBtn}
              </span>
              {!submitting && (
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleCreateSubmit}
            className="flex flex-col gap-3.5 text-start"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="chavura-create-name"
                className="text-xs font-medium text-kviyus-fg"
              >
                {HE.chavura.groupNameLabel}
              </label>
              <input
                id="chavura-create-name"
                type="text"
                maxLength={40}
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={HE.chavura.groupNamePlaceholder}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="chavura-create-dedication"
                className="text-xs font-medium text-kviyus-fg"
              >
                {HE.chavura.dedicationLabel}
              </label>
              <input
                id="chavura-create-dedication"
                type="text"
                maxLength={90}
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder={HE.chavura.dedicationPlaceholder}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F5FA] border border-kviyus-sky text-sm font-normal text-kviyus-fg placeholder:text-kviyus-muted/70 focus:outline-none focus:border-kviyus-success focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center justify-between gap-3 bg-[#F4F5FA] border border-kviyus-sky rounded-2xl px-4 py-2.5">
              <label
                htmlFor="chavura-create-time"
                className="text-xs font-medium text-kviyus-fg"
              >
                {HE.chavura.studyTimeLabel}
              </label>
              <input
                id="chavura-create-time"
                type="time"
                dir="ltr"
                value={studyTime}
                onChange={(e) => setStudyTime(e.target.value)}
                placeholder={HE.chavura.studyTimePlaceholder}
                className="px-2.5 py-1 rounded-xl bg-kviyus-surface border border-kviyus-sky text-xs font-medium text-kviyus-fg focus:outline-none focus:border-kviyus-success"
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-kviyus-coral/20 border border-kviyus-coral/50 px-3.5 py-2.5 flex items-start gap-2">
                <AlertCircle
                  className="w-4 h-4 text-kviyus-fg shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <p className="text-xs font-medium text-kviyus-fg leading-snug">
                  {errorMsg}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="glow-button mt-1 w-full"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              <span>
                {submitting ? HE.chavura.creatingBtn : HE.chavura.createBtn}
              </span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
