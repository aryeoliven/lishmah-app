import { useRef, useState, type FormEvent } from 'react';
import { HE } from '../i18n/he';
import { createChavuraInCloud, joinChavuraByCode, sanitizeInviteCode } from '../services/chavuraService';
import type { ChavuraInfo } from '../types';
import { playClick, playLocked, playVictoryFanfare } from '../utils/sound';
import { Button, Character, Field, FormError, Tabs } from './ui';

const CODE_LENGTH = 6;

interface ChavuraEmptyStateProps {
  isLocalMode?: boolean;
  onGroupEntered?: (chavura: ChavuraInfo | null, mode: 'joined' | 'created') => void;
}

/** Joining a study group with a code, or opening a new one */
export function ChavuraEmptyState({ isLocalMode = false, onGroupEntered }: ChavuraEmptyStateProps) {
  const [tab, setTab] = useState<'join' | 'create'>('join');
  const [code, setCode] = useState('');
  const [groupName, setGroupName] = useState('');
  const [dedication, setDedication] = useState('');
  const [studyTime, setStudyTime] = useState('21:00');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fail = (message: string) => {
    playLocked();
    setError(message);
  };

  const handleJoin = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    const cleaned = sanitizeInviteCode(code);
    if (cleaned.length !== CODE_LENGTH) return fail(HE.chavura.errors.invalidCode);

    playClick();
    setSubmitting(true);
    const res = await joinChavuraByCode(cleaned);
    setSubmitting(false);
    if (!res.ok) return fail(res.errorMessage);
    playVictoryFanfare(false);
    onGroupEntered?.(res.chavura, 'joined');
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    const name = groupName.trim();
    if (name.length < 2 || name.length > 40) return fail(HE.chavura.errors.invalidGroupName);

    playClick();
    setSubmitting(true);
    const res = await createChavuraInCloud({
      name,
      dedication: dedication.trim(),
      studyTime: studyTime.trim(),
    });
    setSubmitting(false);
    if (!res.ok) return fail(res.errorMessage);
    playVictoryFanfare(false);
    onGroupEntered?.(res.chavura, 'created');
  };

  const optional = <span className="text-14 text-ink-soft">{HE.ui.optional}</span>;

  return (
    <main className="flex flex-1 flex-col px-7 pb-32 pt-2">
      <div className="text-center">
        <Character name="campfire" width={290} className="mx-auto max-w-full" />
        <h1 className="mt-2.5 text-30">{HE.chavura.emptyHeading}</h1>
        <p className="mt-3 text-20">
          {isLocalMode ? HE.chavura.localModeNotice : HE.chavura.emptySubtitle}
        </p>
      </div>

      {!isLocalMode && (
        <>
          <div className="mb-5 mt-3">
            <Tabs
              label={HE.chavura.emptyHeading}
              value={tab}
              options={[
                { value: 'join', label: HE.chavura.joinTab },
                { value: 'create', label: HE.chavura.createTab },
              ]}
              onChange={(next) => {
                playClick();
                setTab(next);
                setError(null);
              }}
            />
          </div>

          {tab === 'join' ? (
            <form onSubmit={(event) => void handleJoin(event)}>
              <CodeInput
                value={code}
                error={error}
                onChange={(next) => {
                  setCode(next);
                  setError(null);
                }}
              />
              <Button type="submit" disabled={submitting} className="mt-5">
                {submitting ? HE.chavura.joiningBtn : HE.chavura.joinBtn}
              </Button>
            </form>
          ) : (
            <form onSubmit={(event) => void handleCreate(event)} className="flex flex-col gap-4">
              <Field
                label={HE.chavura.groupNameLabel}
                maxLength={40}
                value={groupName}
                error={error}
                onChange={(event) => {
                  setGroupName(event.target.value);
                  setError(null);
                }}
                placeholder={HE.chavura.groupNamePlaceholder}
              />
              <Field
                label={HE.chavura.dedicationLabel}
                side={optional}
                maxLength={90}
                value={dedication}
                onChange={(event) => setDedication(event.target.value)}
                placeholder={HE.chavura.dedicationPlaceholder}
              />
              <Field
                label={HE.chavura.studyTimeLabel}
                side={optional}
                type="time"
                dir="ltr"
                value={studyTime}
                onChange={(event) => setStudyTime(event.target.value)}
              />
              <Button type="submit" disabled={submitting} className="mt-2">
                {submitting ? HE.chavura.creatingBtn : HE.chavura.createBtn}
              </Button>
            </form>
          )}
        </>
      )}
    </main>
  );
}

/** Six boxes over one real input, so pasting and phone keyboards simply work */
function CodeInput({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label htmlFor="chavura-join-code" className="mb-2 block text-16 leading-snug">
        {HE.chavura.codeLabel}
      </label>
      <div dir="ltr" className="relative flex gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const active = focused && i === Math.min(value.length, CODE_LENGTH - 1);
          return (
            <span
              key={i}
              aria-hidden="true"
              className={`flex h-[52px] flex-1 items-center justify-center rounded-control border-2 bg-white text-24 leading-none ${
                error ? 'border-red' : active ? 'border-blue' : 'border-transparent'
              }`}
            >
              {value[i]}
            </span>
          );
        })}
        <input
          ref={inputRef}
          id="chavura-join-code"
          type="text"
          dir="ltr"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'chavura-join-code-error' : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={() => inputRef.current?.setSelectionRange(value.length, value.length)}
          onChange={(event) => onChange(sanitizeInviteCode(event.target.value).slice(0, CODE_LENGTH))}
          // Not smaller than 16px, or iPhones zoom in on it
          className="absolute inset-0 h-full w-full cursor-text border-0 bg-transparent text-16 opacity-0"
        />
      </div>
      {error && <FormError id="chavura-join-code-error">{error}</FormError>}
    </div>
  );
}
