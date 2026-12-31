import { useCallback, useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { fetchAdminOnboarding, saveOnboardingSplit } from '../services/onboardingService';
import type { AdminOnboarding, OnboardingNumbers, OnboardingSplit } from '../types';
import { getCalendarDayDiff } from '../utils/streak';
import { Choices } from './AdminFeedbackTab';
import { BarList, Card } from './AdminUsageView';

const T = HE.admin.testsTab;

const TEST_DAYS = 30;
/** Fewer than this in a version, and a difference is most likely chance */
const ENOUGH_PEOPLE = 30;
/** Enough to notice that something is broken */
const ENOUGH_FOR_FLAG = 10;
const VARIANTS = ['short', 'long'] as const;
type Variant = (typeof VARIANTS)[number];

type RowKey = keyof typeof T.rows;
/** How many out of how many, so the percent never stands alone */
type Share = (numbers: OnboardingNumbers) => [part: number, whole: number];

const SHARES = {
  finished: (n) => [n.finished, n.people],
  studied: (n) => [n.studied, n.people],
  signedUp: (n) => [n.signedUp, n.people],
  studiedSignedUp: (n) => [n.studiedSignedUp, n.studied],
  returned: (n) => [n.returned, n.couldReturn],
  stayed: (n) => [n.stayed, n.couldStay],
  left: (n) => [n.couldStay - n.stayed, n.couldStay],
  rashi: (n) => [n.rashi, n.people],
  onkelos: (n) => [n.onkelos, n.people],
  reminder: (n) => [n.reminder, n.people],
} satisfies Partial<Record<RowKey, Share>>;
type ShareKey = keyof typeof SHARES;

const GROUPS: { title: string; rows: RowKey[] }[] = [
  { title: T.groups.study, rows: ['studied', 'aliyot'] },
  { title: T.groups.stay, rows: ['returned', 'stayed', 'left', 'daysPerWeek', 'visitsPerWeek'] },
  { title: T.groups.start, rows: ['people', 'finished', 'signedUp', 'studiedSignedUp'] },
  { title: T.groups.choices, rows: ['rashi', 'onkelos', 'reminder'] },
];
/** What decides between the versions, the most important first */
const DECIDING: ShareKey[] = ['studied', 'stayed', 'returned', 'studiedSignedUp', 'finished'];

const isShare = (key: RowKey): key is ShareKey => key in SHARES;

/** Which version is better by more than chance (two proportions, 95%), if any */
function clearLead(data: AdminOnboarding, key: ShareKey): Variant | null {
  const [a, n] = SHARES[key](data.variants.short);
  const [b, m] = SHARES[key](data.variants.long);
  if (n < ENOUGH_PEOPLE || m < ENOUGH_PEOPLE) return null;
  const all = (a + b) / (n + m);
  const spread = Math.sqrt(all * (1 - all) * (1 / n + 1 / m));
  if (spread === 0 || Math.abs(a / n - b / m) / spread < 1.96) return null;
  return a / n > b / m ? 'short' : 'long';
}

function format(numbers: OnboardingNumbers, key: RowKey): string {
  if (isShare(key)) {
    const [part, whole] = SHARES[key](numbers);
    return whole === 0 ? '–' : `${Math.round((part / whole) * 100)}% (${part}/${whole})`;
  }
  if (key === 'people') return String(numbers.people);
  if (numbers.people === 0) return '–';
  if (key === 'aliyot') return (numbers.aliyot / numbers.people).toFixed(1);
  if (key === 'daysPerWeek' || key === 'visitsPerWeek') return String(numbers[key] ?? '–');
  return '–';
}

function findFlags(data: AdminOnboarding): string[] {
  return VARIANTS.flatMap((variant) => {
    const n = data.variants[variant];
    const name = T.variants[variant];
    return [
      n.people >= ENOUGH_FOR_FLAG && n.finished / n.people < 0.5 && T.flags.finished(name),
      n.people >= ENOUGH_FOR_FLAG && n.studied / n.people < 0.25 && T.flags.studied(name),
      n.studied >= ENOUGH_FOR_FLAG && n.studiedSignedUp / n.studied < 0.2 && T.flags.signedUp(name),
    ].filter((flag) => flag !== false);
  });
}

function verdict(data: AdminOnboarding): string {
  const fewest = Math.min(data.variants.short.people, data.variants.long.people);
  if (fewest < ENOUGH_PEOPLE) return T.verdictEarly(ENOUGH_PEOPLE);
  for (const key of DECIDING) {
    const lead = clearLead(data, key);
    if (lead) return T.verdictClear(T.variants[lead], T.rows[key]);
  }
  return T.verdictNone;
}

/** Tests that run now: two versions side by side, and a way to stop one of them */
export function AdminTestsView() {
  const [includeAdmins, setIncludeAdmins] = useState(false);
  const [data, setData] = useState<AdminOnboarding | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saveFailed, setSaveFailed] = useState(false);

  const load = useCallback(async () => {
    const found = await fetchAdminOnboarding(includeAdmins);
    if (found) setData(found);
    setStatus(found ? 'ready' : 'error');
  }, [includeAdmins]);
  useEffect(() => {
    void load();
  }, [load]);

  const changeSplit = async (split: OnboardingSplit) => {
    if (!data || split === data.split) return;
    setSaveFailed(false);
    const saved = await saveOnboardingSplit(split);
    if (saved) setData({ ...data, split });
    else setSaveFailed(true);
  };

  if (!data || status !== 'ready') {
    return (
      <p role="status" className="py-6 text-center text-14 text-ink-soft">
        {status === 'error' ? T.error : T.loading}
      </p>
    );
  }

  const day = data.startedOn ? (getCalendarDayDiff(data.startedOn, data.today) ?? 0) + 1 : null;
  const flags = findFlags(data);
  const reached = VARIANTS.map((variant) => ({
    variant,
    steps: data.variants[variant].reached.slice(0, variant === 'short' ? 3 : 5),
  }));
  const signups = Object.entries(data.signupFrom).sort(([, a], [, b]) => b - a);

  return (
    <div className="flex flex-col gap-3">
      <Card title={T.title}>
        <p className="text-15 text-ink">
          {day === null ? T.notStarted : day > TEST_DAYS ? T.over(TEST_DAYS) : T.day(day, TEST_DAYS)}
        </p>
        {day !== null && <p className="text-15 text-ink">{verdict(data)}</p>}
        <p className="text-14 leading-normal text-ink-soft">{T.about}</p>
        <label className="flex items-center gap-1.5 text-14 text-ink">
          <input
            type="checkbox"
            checked={includeAdmins}
            onChange={(event) => setIncludeAdmins(event.target.checked)}
            className="h-4 w-4 accent-ink"
          />
          {HE.admin.feedbackTab.includeAdmins}
        </label>
      </Card>

      {flags.length > 0 && (
        <Card title={T.flagsTitle}>
          <ul className="flex flex-col gap-1.5 text-15 text-red">
            {flags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </Card>
      )}

      {GROUPS.map((group) => (
        <Card key={group.title} title={group.title}>
          <table className="w-full table-fixed text-14 text-ink">
            <thead>
              <tr className="text-ink-soft">
                <td className="w-[40%]" />
                {VARIANTS.map((variant) => (
                  <th key={variant} scope="col" className="pb-1.5 text-start font-normal">
                    {T.variants[variant]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.rows.map((key) => {
                const lead = isShare(key) ? clearLead(data, key) : null;
                return (
                  <tr key={key} className="border-t border-line align-top">
                    <th scope="row" className="py-2 pe-2 text-start font-normal">
                      {T.rows[key]}
                      {lead && <span className="block text-blue">{T.clearMark}</span>}
                    </th>
                    {VARIANTS.map((variant) => (
                      <td key={variant} className="py-2 tabular-nums">
                        <bdi>{format(data.variants[variant], key)}</bdi>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ))}

      <Card title={T.reachedTitle}>
        {reached.map(({ variant, steps }) => (
          <div key={variant}>
            <p className="mb-2 text-14 text-ink">
              {T.variants[variant]}, {T.variantNotes[variant]}
            </p>
            <BarList rows={steps.map((value, i) => ({ label: T.screen(i + 1), value }))} />
          </div>
        ))}
      </Card>

      {signups.length > 0 && (
        <Card title={T.signupFromTitle}>
          <BarList
            rows={signups.map(([from, value]) => ({
              label: T.signupFrom[from as keyof typeof T.signupFrom] ?? from,
              value,
            }))}
          />
        </Card>
      )}

      <Card title={T.splitTitle}>
        <Choices
          options={['both', 'short', 'long'] satisfies OnboardingSplit[]}
          labels={T.splits}
          value={data.split}
          onChange={(split) => void changeSplit(split)}
        />
        {saveFailed && (
          <p role="alert" className="text-14 text-red">
            {T.splitError}
          </p>
        )}
        <p className="text-14 leading-normal text-ink-soft">{T.splitNote}</p>
        <p className="break-words text-14 leading-normal text-ink-soft">{T.previewNote}</p>
      </Card>
    </div>
  );
}
