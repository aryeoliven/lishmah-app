import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { HE } from '../i18n/he';
import { fetchAdminFeedback } from '../services/feedbackService';
import type { AdminFeedbackItem } from '../types';
import { playClick } from '../utils/sound';

const dateFormat = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  day: 'numeric',
  month: 'numeric',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function AdminFeedbackTab() {
  const [items, setItems] = useState<AdminFeedbackItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );

  const load = useCallback(async () => {
    setStatus('loading');
    const data = await fetchAdminFeedback();
    if (data) setItems(data);
    setStatus(data ? 'ready' : 'error');
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="tactile-card p-3.5 flex flex-col gap-2.5 text-start animate-card-spring-enter">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-ink-secondary">
          {HE.admin.feedbackTab.heading}
        </h3>
        <button
          type="button"
          disabled={status === 'loading'}
          onClick={() => {
            playClick();
            void load();
          }}
          className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-primary-soft border border-border-subtle text-[11px] font-bold text-ink inline-flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
          <span>{HE.admin.feedbackTab.refreshBtn}</span>
        </button>
      </div>

      {status !== 'ready' || items.length === 0 ? (
        <p className="text-xs font-medium text-ink-muted py-2">
          {status === 'loading'
            ? HE.admin.feedbackTab.loading
            : status === 'error'
            ? HE.admin.feedbackTab.loadError
            : HE.admin.feedbackTab.empty}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-xl bg-surface-subtle border border-border-subtle p-3 flex flex-col gap-2"
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-ink">
                  {item.authorName}
                </span>
                <span className="px-2 rounded-md bg-surface border border-border-subtle text-[11px] font-semibold text-ink-secondary">
                  {HE.admin.feedbackTab.screens[item.screen]}
                </span>
                <time
                  dateTime={item.createdAt}
                  className="ms-auto text-[11px] font-medium text-ink-secondary tabular-nums"
                >
                  {dateFormat.format(new Date(item.createdAt))}
                </time>
              </div>
              <p className="text-sm font-normal text-ink leading-relaxed whitespace-pre-line break-words">
                {item.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
