import { useCallback, useEffect, useState } from 'react';
import { TEXT_SECTIONS, type EditableText } from '../i18n/editableTexts';
import { HE } from '../i18n/he';
import { checkTokens, ORIGINAL_TEXTS, useTextEdits } from '../i18n/textEdits';
import { refreshTexts, saveText } from '../services/textService';
import { playClick, playLocked, playStamp } from '../utils/sound';

const T = HE.admin.textsTab;
const MAX_LENGTH = 1000;

const FIELD_CLASS =
  'w-full rounded-lg bg-surface border border-border-subtle px-3 py-2 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink';

const showTokens = (tokens: string[]) =>
  tokens.map((token) => `{${token}}`).join(' ');

function TextCard({
  text,
  edit,
  draft,
  onDraft,
}: {
  text: EditableText;
  edit: string | undefined;
  draft: string | undefined;
  onDraft: (value: string | undefined) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const original = ORIGINAL_TEXTS[text.path];
  const saved = edit ?? original;
  const value = draft ?? saved;
  const dirty = value !== saved;

  const fail = (error: string) => {
    playLocked();
    setMessage({ text: error, isError: true });
  };

  const store = async (next: string | null) => {
    setSaving(true);
    const ok = await saveText(text.path, next);
    setSaving(false);
    if (!ok) return fail(T.errors.failed);
    playStamp();
    onDraft(undefined);
    setMessage({ text: next === null ? T.restored : T.saved, isError: false });
  };

  const handleSave = () => {
    const next = value.trim();
    if (!next) return fail(T.errors.empty);
    const { missing, unknown } = checkTokens(text.tokens, next);
    if (missing.length) return fail(T.errors.tokens(showTokens(missing)));
    if (unknown.length) return fail(T.errors.unknownToken(showTokens(unknown)));
    if (next === saved) return onDraft(undefined);
    void store(next === original ? null : next);
  };

  return (
    <li className="clean-chrome-card p-3.5 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label
          htmlFor={`text-${text.path}`}
          className="text-xs font-semibold text-ink-secondary"
        >
          {text.where}
        </label>
        {edit !== undefined && (
          <span className="ms-auto px-2 rounded-md bg-surface border border-border-subtle text-[11px] font-semibold text-ink">
            {T.editedTag}
          </span>
        )}
      </div>

      <textarea
        id={`text-${text.path}`}
        dir="rtl"
        rows={Math.min(6, Math.ceil(value.length / 42) + value.split('\n').length - 1) || 1}
        maxLength={MAX_LENGTH}
        value={value}
        disabled={saving}
        onChange={(e) => {
          setMessage(null);
          onDraft(e.target.value);
        }}
        className={`${FIELD_CLASS} resize-y leading-relaxed`}
      />

      {text.tokens.length > 0 && (
        <p className="text-[11px] text-ink-secondary">
          {T.tokensHint(showTokens(text.tokens))}
        </p>
      )}
      {edit !== undefined && (
        <p className="text-[11px] text-ink-secondary whitespace-pre-line break-words">
          {T.originalLabel} {original}
        </p>
      )}

      {(dirty || edit !== undefined) && (
        <div className="flex items-center gap-2 flex-wrap">
          {dirty && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-ink text-surface text-xs font-bold disabled:opacity-60"
              >
                {saving ? T.savingBtn : T.saveBtn}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  playClick();
                  setMessage(null);
                  onDraft(undefined);
                }}
                className="px-3 py-2 text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                {T.cancelBtn}
              </button>
            </>
          )}
          {!dirty && edit !== undefined && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void store(null)}
              className="py-1 text-xs font-semibold text-ink underline underline-offset-2 disabled:opacity-60"
            >
              {saving ? T.savingBtn : T.restoreBtn}
            </button>
          )}
        </div>
      )}

      {message && (
        <p
          role={message.isError ? 'alert' : 'status'}
          className="text-xs font-semibold text-ink"
        >
          {message.text}
        </p>
      )}
    </li>
  );
}

export function AdminTextsTab() {
  const edits = useTextEdits();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [query, setQuery] = useState('');
  const [sectionTitle, setSectionTitle] = useState(TEXT_SECTIONS[0].title);
  const [onlyEdited, setOnlyEdited] = useState(false);
  // Kept here so that a draft survives a search or a change of section
  const [drafts, setDrafts] = useState<Record<string, string | undefined>>({});

  const load = useCallback(async () => {
    setStatus('loading');
    setStatus((await refreshTexts()) ? 'ready' : 'error');
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (status !== 'ready') {
    return (
      <div className="py-6 flex flex-col items-center gap-3 text-xs text-ink-secondary">
        <p role="status">{status === 'loading' ? T.loading : T.loadError}</p>
        {status === 'error' && (
          <button
            type="button"
            onClick={() => void load()}
            className="font-semibold text-ink underline underline-offset-2"
          >
            {T.retryBtn}
          </button>
        )}
      </div>
    );
  }

  const search = query.trim();
  const editedCount = TEXT_SECTIONS.flatMap((s) => s.texts).filter(
    (text) => edits[text.path] !== undefined
  ).length;

  const sections = TEXT_SECTIONS.map((section) => ({
    ...section,
    texts: section.texts.filter((text) => {
      if (onlyEdited && edits[text.path] === undefined) return false;
      if (!search) return true;
      const current = edits[text.path] ?? ORIGINAL_TEXTS[text.path];
      return `${text.where} ${current}`.includes(search);
    }),
  })).filter(
    (section) =>
      section.texts.length > 0 &&
      // A search looks everywhere, whatever section is chosen
      (search || onlyEdited || !sectionTitle || section.title === sectionTitle)
  );

  return (
    <div className="flex flex-col gap-3 text-start animate-card-spring-enter">
      <p className="text-xs text-ink-secondary leading-relaxed">{T.intro}</p>

      <input
        type="search"
        aria-label={T.searchPlaceholder}
        placeholder={T.searchPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={FIELD_CLASS}
      />
      <select
        aria-label={T.sectionLabel}
        value={sectionTitle}
        disabled={Boolean(search) || onlyEdited}
        onChange={(e) => setSectionTitle(e.target.value)}
        className={`${FIELD_CLASS} disabled:opacity-50`}
      >
        <option value="">{T.allSections}</option>
        {TEXT_SECTIONS.map(({ title }) => (
          <option key={title} value={title}>
            {title}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1.5 text-xs text-ink">
        <input
          type="checkbox"
          checked={onlyEdited}
          onChange={(e) => setOnlyEdited(e.target.checked)}
          className="w-4 h-4 accent-ink"
        />
        {T.onlyEdited(editedCount)}
      </label>

      {sections.length === 0 && (
        <p className="py-6 text-center text-xs text-ink-secondary">{T.empty}</p>
      )}
      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-2.5">
          <h3 className="mt-2 text-sm font-bold text-ink">{section.title}</h3>
          <ul className="flex flex-col gap-2.5">
            {section.texts.map((text) => (
              <TextCard
                key={text.path}
                text={text}
                edit={edits[text.path]}
                draft={drafts[text.path]}
                onDraft={(value) =>
                  setDrafts((prev) => ({ ...prev, [text.path]: value }))
                }
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
