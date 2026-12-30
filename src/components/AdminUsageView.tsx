import { useState } from 'react';
import type { ReactNode } from 'react';
import { HE } from '../i18n/he';
import type {
  AdminReminderStats,
  AdminUsage,
  LearningWay,
  StudyLiked,
  UsageFrequency,
  UsageSource,
} from '../types';
import { formatDateKey } from '../utils/dateKey';
import { toHebrewNumeral } from '../utils/hebrewNum';

const T = HE.admin.feedbackTab;

const FREQUENCIES: UsageFrequency[] = [
  'daily',
  'weekly',
  'monthly',
  'new',
  'dormant',
];
const REMINDERS: (keyof AdminReminderStats)[] = [
  'onNow',
  'offered',
  'turnedOn',
  'turnedOff',
  'blocked',
  'homeScreen',
  'resumed',
  'sent',
  'opened',
  'studied',
];
const SOURCES: UsageSource[] = ['invite', 'link', 'direct', 'unknown'];

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-white border border-line rounded-card p-3.5 flex flex-col gap-3 text-start">
      <h3 className="text-14 text-ink-soft">{title}</h3>
      {children}
    </section>
  );
}

function StatTile({
  label,
  value,
  notes,
}: {
  label: string;
  value: number;
  notes: string[];
}) {
  return (
    <div className="bg-white border border-line rounded-card p-3.5 text-start">
      <p className="text-14 text-ink-soft">{label}</p>
      <p className="mt-1 text-24 leading-tight text-ink">
        {value}
      </p>
      {notes.map((note) => (
        <p key={note} className="mt-0.5 text-14 text-ink-soft">
          {note}
        </p>
      ))}
    </div>
  );
}

/** One bar per period. Hover, tap or focus a bar to read its value. */
function ColumnChart({
  title,
  points,
}: {
  title: string;
  points: { label: string; value: number }[];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const current = picked !== null ? points[picked] : undefined;
  const last = points[points.length - 1];

  return (
    <Card title={title}>
      <div onMouseLeave={() => setPicked(null)}>
        <p className="h-5 text-14 text-ink" aria-live="polite">
          {current && `${current.label}: ${current.value}`}
        </p>
        <div className="flex items-end gap-0.5 h-24 border-b border-line">
          {points.map((point, idx) => (
            <button
              key={point.label}
              type="button"
              aria-label={`${point.label}: ${point.value}`}
              onMouseEnter={() => setPicked(idx)}
              onFocus={() => setPicked(idx)}
              onClick={() => setPicked(idx)}
              className="flex-1 min-w-0 h-full flex items-end justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <span
                style={{ height: `${(point.value / max) * 100}%` }}
                className={`block w-full max-w-[24px] rounded-t-segment transition-colors ${
                  picked === idx ? 'bg-ink' : 'bg-blue'
                }`}
              />
            </button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-14 text-ink-soft">
          <span>{points[0]?.label}</span>
          {points.length > 1 && <span>{last.label}</span>}
        </div>
      </div>
    </Card>
  );
}

export function BarList({
  rows,
}: {
  rows: { id?: string; label: string; value: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.id ?? row.label} className="flex items-center gap-2 text-14">
          <span className="w-[104px] shrink-0 text-ink">{row.label}</span>
          <span className="flex-1 h-2.5" aria-hidden="true">
            <span
              style={{ width: `${(row.value / max) * 100}%` }}
              className="block h-full rounded-e-segment bg-blue"
            />
          </span>
          <span className="w-7 shrink-0 text-end text-ink tabular-nums">
            {row.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

function NumberList({ rows }: { rows: [string, string | number][] }) {
  return (
    <dl className="flex flex-col gap-2 text-14">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-ink">{label}</dt>
          <dd className=" text-ink tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdminUsageView({ usage }: { usage: AdminUsage }) {
  const { totals, before, series, step, users } = usage;
  const change = (key: keyof typeof totals) =>
    before ? [T.change(totals[key] - before[key])] : [];
  const countUsers = (match: (user: (typeof users)[number]) => boolean) =>
    users.filter(match).length;
  // Visits were not counted before tracking began, so that comparison is unfair
  const visitsComparable =
    usage.trackingSince !== null && usage.trackingSince < usage.from;

  const features: [string, string | number][] = [
    [T.inChavura, usage.inChavura],
    [T.quizAverage, usage.quizAverage ?? T.none],
    [T.notesCount, usage.notes],
    [T.encouragements, usage.encouragements],
  ];
  const about: [string, string | number][] = [
    [T.aboutPeople, usage.about?.people ?? T.notRecorded],
    [T.aboutOpens, usage.about?.opens ?? T.notRecorded],
    [
      T.aboutFeedback,
      usage.feedback.filter((item) => item.screen === 'about').length,
    ],
  ];
  const invites: [string, number][] = [
    [T.invitesShared, usage.invites.shared],
    [T.inviteSharers, usage.invites.sharers],
    [T.friendsJoined, usage.invites.joined],
    [T.invitePearls, usage.invites.pearls],
  ];
  const inviters = users
    .map((u) => ({
      id: u.id,
      label: u.name,
      value: u.context.invitesShared ?? 0,
    }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  const firstStudy = usage.firstStudy;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <StatTile
          label={T.tiles.activeUsers}
          value={totals.activeUsers}
          notes={[T.ofUsers(usage.totalUsers), ...change('activeUsers')]}
        />
        <StatTile
          label={T.tiles.newUsers}
          value={totals.newUsers}
          notes={change('newUsers')}
        />
        <StatTile
          label={T.tiles.aliyot}
          value={totals.aliyot}
          notes={change('aliyot')}
        />
        <StatTile
          label={T.tiles.visits}
          value={totals.visits}
          notes={visitsComparable ? change('visits') : []}
        />
      </div>
      <p className="text-14 leading-normal text-ink-soft text-start">
        {usage.trackingSince
          ? T.trackingNote(formatDateKey(usage.trackingSince))
          : T.trackingNotStarted}
      </p>

      <ColumnChart
        key={`active-${usage.from}-${usage.to}`}
        title={T.activeChart[step]}
        points={series.map((p) => ({
          label: formatDateKey(p.start, false),
          value: p.active,
        }))}
      />
      <ColumnChart
        key={`aliyot-${usage.from}-${usage.to}`}
        title={T.aliyotChart[step]}
        points={series.map((p) => ({
          label: formatDateKey(p.start, false),
          value: p.aliyot,
        }))}
      />

      <Card title={T.firstStudyTitle}>
        {!firstStudy || firstStudy.length === 0 ? (
          <p className="text-14 leading-normal text-ink-soft">
            {firstStudy ? T.firstStudyEmpty : T.firstStudyError}
          </p>
        ) : (
          <>
            <p className="text-14 text-ink">{T.firstStudyCount(firstStudy.length)}</p>
            <BarList
              rows={(Object.keys(HE.firstStudy.liked) as StudyLiked[]).map((key) => ({
                id: key,
                label: HE.firstStudy.liked[key],
                value: firstStudy.filter((answer) => answer.liked === key).length,
              }))}
            />
            <h4 className="text-14 text-ink-soft">{HE.firstStudy.savedWay}</h4>
            <BarList
              rows={(Object.keys(HE.firstStudy.ways) as LearningWay[]).map((key) => ({
                id: key,
                label: HE.firstStudy.ways[key],
                value: firstStudy.filter((answer) => answer.way === key).length,
              }))}
            />
          </>
        )}
      </Card>
      <Card title={T.byAliyahTitle}>
        <BarList
          rows={usage.aliyot.map((value, idx) => ({
            label: `${T.aliyahWord} ${toHebrewNumeral(idx + 1)}`,
            value,
          }))}
        />
      </Card>
      <Card title={T.frequencyTitle}>
        <BarList
          rows={FREQUENCIES.map((key) => ({
            label: T.frequency[key],
            value: countUsers((u) => u.context.frequency === key),
          }))}
        />
      </Card>
      <Card title={T.sourceTitle}>
        <BarList
          rows={SOURCES.map((key) => ({
            label: T.sources[key],
            value: countUsers((u) => u.context.source === key),
          }))}
        />
      </Card>
      <Card title={T.reminders.title}>
        <NumberList
          rows={REMINDERS.map((key) => [
            T.reminders[key],
            usage.reminders?.[key] ?? T.notRecorded,
          ])}
        />
      </Card>
      <Card title={T.aboutTitle}>
        <NumberList rows={about} />
      </Card>
      <Card title={T.invitesTitle}>
        <NumberList rows={invites} />
        <p className="text-14 leading-normal text-ink-soft">
          {T.invitesNote}
        </p>
        {inviters.length > 0 && (
          <>
            <h4 className="text-14 text-ink-soft">
              {T.invitesByUserTitle}
            </h4>
            <BarList rows={inviters} />
          </>
        )}
      </Card>
      <Card title={T.featuresTitle}>
        <NumberList rows={features} />
      </Card>
    </div>
  );
}
