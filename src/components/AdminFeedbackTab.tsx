import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { HE } from '../i18n/he';
import { fetchAdminUsage } from '../services/usageService';
import type { AdminUsage, UsageFrequency } from '../types';
import { addDays } from '../utils/dateKey';
import { playClick } from '../utils/sound';
import { getTodayIsraelDate } from '../utils/streak';
import { AdminTestsView } from './AdminTestsView';
import { AdminShopCard } from './AdminShopCard';
import { AdminUsageView } from './AdminUsageView';
import { AdminUserContext } from './AdminUserContext';

const T = HE.admin.feedbackTab;

type View = keyof typeof T.views;
type Range = keyof typeof T.ranges;

const VIEWS = Object.keys(T.views) as View[];
const RANGES = Object.keys(T.ranges) as Range[];
const FREQUENCIES = Object.keys(T.frequency) as UsageFrequency[];

const timeFormat = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  day: 'numeric',
  month: 'numeric',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const FIELD_CLASS =
  'rounded-control bg-white border border-line px-2 py-1.5 text-14 text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink';

export function Choices<K extends string>({
  options,
  labels,
  value,
  onChange,
}: {
  options: K[];
  labels: Record<K, string>;
  value: K;
  onChange: (next: K) => void;
}) {
  return (
    <div className="flex gap-1 bg-field p-1 rounded-control border border-line">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => {
            playClick();
            onChange(option);
          }}
          className={`flex-1 py-1.5 rounded-control text-14  transition-colors ${
            value === option
              ? 'bg-white text-ink border border-line'
              : 'text-ink-soft hover:text-ink'
          }`}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <span className="px-2 rounded-control bg-white border border-line text-14 text-ink-soft">
      {children}
    </span>
  );
}

export function AdminFeedbackTab() {
  const today = getTodayIsraelDate();
  const [view, setView] = useState<View>('feedback');
  const [range, setRange] = useState<Range>('month');
  const [customFrom, setCustomFrom] = useState(() => addDays(today, -29));
  const [customTo, setCustomTo] = useState(today);
  const [includeAdmins, setIncludeAdmins] = useState(true);
  const [frequency, setFrequency] = useState<UsageFrequency | 'all'>('all');

  const [usage, setUsage] = useState<AdminUsage | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const requestRef = useRef(0);

  let from: string | null = null;
  let to: string | null = today;
  if (range === 'week') from = addDays(today, -6);
  if (range === 'month') from = addDays(today, -29);
  if (range === 'custom') {
    // The database treats an empty date as "no limit"
    [from, to] = [customFrom || null, customTo || null];
    if (from && to && from > to) [from, to] = [to, from];
  }

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setStatus('loading');
    const data = await fetchAdminUsage({ from, to, includeAdmins });
    // A newer filter was picked meanwhile: this answer is out of date
    if (request !== requestRef.current) return;
    if (data) setUsage(data);
    setStatus(data ? 'ready' : 'error');
  }, [from, to, includeAdmins]);

  useEffect(() => {
    void load();
  }, [load]);

  const matches = (item: { context: { frequency: UsageFrequency } }) =>
    frequency === 'all' || item.context.frequency === frequency;
  const feedback = usage?.feedback.filter(matches) ?? [];
  const users = (usage?.users.filter(matches) ?? []).sort(
    (a, b) => b.context.activeDays30 - a.context.activeDays30
  );

  return (
    <div className="flex flex-col gap-3 text-start animate-rise-in">
      <Choices
        options={VIEWS}
        labels={T.views}
        value={view}
        onChange={setView}
      />

      {view === 'tests' ? (
        <AdminTestsView />
      ) : (
      <>
      <div className="flex flex-col gap-2.5">
        <Choices
          options={RANGES}
          labels={T.ranges}
          value={range}
          onChange={setRange}
        />

        {range === 'custom' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-14 text-ink-soft">
              {T.fromLabel}
              <input
                type="date"
                max={today}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className={FIELD_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1 text-14 text-ink-soft">
              {T.toLabel}
              <input
                type="date"
                max={today}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className={FIELD_CLASS}
              />
            </label>
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-1.5 text-14 text-ink">
            <input
              type="checkbox"
              checked={includeAdmins}
              onChange={(e) => setIncludeAdmins(e.target.checked)}
              className="w-4 h-4 accent-ink"
            />
            {T.includeAdmins}
          </label>
          {view !== 'usage' && (
            <select
              aria-label={T.frequencyFilterLabel}
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as UsageFrequency | 'all')
              }
              className={FIELD_CLASS}
            >
              <option value="all">{T.allFrequencies}</option>
              {FREQUENCIES.map((key) => (
                <option key={key} value={key}>
                  {T.frequency[key]}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            aria-label={T.refreshAria}
            disabled={status === 'loading'}
            onClick={() => {
              playClick();
              void load();
            }}
            className="ms-auto w-8 h-8 rounded-control bg-white border border-line text-ink flex items-center justify-center"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {status === 'error' || !usage ? (
        <p role="status" className="py-6 text-center text-14 text-ink-soft">
          {status === 'error' ? T.loadError : T.loading}
        </p>
      ) : (
        <div
          aria-busy={status === 'loading'}
          className={status === 'loading' ? 'opacity-50' : undefined}
        >
          {view === 'usage' && (
            <div className="flex flex-col gap-3">
              <AdminUsageView usage={usage} />
              <AdminShopCard usage={usage} includeAdmins={includeAdmins} />
            </div>
          )}

          {view === 'feedback' && (
            <ul className="flex flex-col gap-2.5">
              {feedback.length === 0 && (
                <li className="py-6 text-center text-14 text-ink-soft">
                  {T.emptyFeedback}
                </li>
              )}
              {feedback.map((item) => (
                <li
                  key={item.id}
                  className="bg-white border border-line rounded-card p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-15 text-ink">
                      {item.name}
                    </span>
                    <Tag>{T.userFrequency[item.context.frequency]}</Tag>
                    <Tag>{T.screens[item.screen]}</Tag>
                    <time
                      dateTime={item.createdAt}
                      className="ms-auto text-14 text-ink-soft tabular-nums"
                    >
                      {timeFormat.format(new Date(item.createdAt))}
                    </time>
                  </div>
                  <p className="text-15 font-normal text-ink leading-normal whitespace-pre-line break-words">
                    {item.message}
                  </p>
                  <AdminUserContext
                    context={item.context}
                    note={T.snapshotNote}
                  />
                </li>
              ))}
            </ul>
          )}

          {view === 'users' && (
            <ul className="flex flex-col gap-2.5">
              {users.length === 0 && (
                <li className="py-6 text-center text-14 text-ink-soft">
                  {T.emptyUsers}
                </li>
              )}
              {users.map((user) => (
                <li
                  key={user.id}
                  className="bg-white border border-line rounded-card p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-15 text-ink">
                      {user.name}
                    </span>
                    <Tag>{T.userFrequency[user.context.frequency]}</Tag>
                    {user.isAdmin && <Tag>{T.adminTag}</Tag>}
                  </div>
                  <AdminUserContext context={user.context} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      </>
      )}
    </div>
  );
}
