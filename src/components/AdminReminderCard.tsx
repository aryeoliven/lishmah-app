import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { PUSH_TEXTS, type PushTextId } from '../i18n/reminderTexts';
import { fetchAppNotifyEmails } from '../services/reminderService';
import type { AdminReminderStats, AdminUsage } from '../types';
import { Card, NumberList } from './AdminUsageView';

const T = HE.admin.feedbackTab.reminders;
const EMAILS = HE.admin.feedbackTab.shop;

const ROWS = [
  'onNow',
  'weekly',
  'offered',
  'turnedOn',
  'turnedOff',
  'blocked',
  'lost',
  'regained',
  'homeScreen',
  'resumed',
  'sent',
  'opened',
  'studied',
] as const;

const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

function Choices({ title, rows }: { title: string; rows: [string, number][] | undefined }) {
  return (
    <>
      <h4 className="text-14 text-ink-soft">{title}</h4>
      {rows?.length ? (
        <NumberList rows={rows} />
      ) : (
        <p className="text-14 text-ink">
          {rows ? T.choicesEmpty : HE.admin.feedbackTab.notRecorded}
        </p>
      )}
    </>
  );
}

/** Reminders: who uses them, which text works, and who waits for notifications of our own. */
export function AdminReminderCard({
  stats,
  feedback,
}: {
  stats: AdminReminderStats | null;
  /** The answers to "why did you turn them off" are feedback, by how they begin */
  feedback: AdminUsage['feedback'];
}) {
  const beginning = (start: string) => feedback.filter((f) => f.message.startsWith(start)).length;
  const [emails, setEmails] = useState<string[] | null>(null);
  const [copyNote, setCopyNote] = useState('');

  useEffect(() => {
    void fetchAppNotifyEmails().then(setEmails);
  }, []);

  const copyEmails = async (list: string[]) => {
    try {
      await navigator.clipboard.writeText(list.join(', '));
      setCopyNote(EMAILS.emailsCopied);
    } catch {
      setCopyNote(EMAILS.copyFailed);
    }
  };

  const texts = stats?.texts ?? [];
  return (
    <Card title={T.title}>
      <NumberList
        rows={[
          ...ROWS.map((key): [string, number | string] => [
            T[key],
            stats?.[key] ?? HE.admin.feedbackTab.notRecorded,
          ]),
          [T.whyInPhone, beginning(HE.reminders.why.savedInPhone)],
          [T.whyInApp, beginning(HE.reminders.why.savedInApp)],
          [T.waitCount, emails?.length ?? HE.admin.feedbackTab.notRecorded],
        ]}
      />
      {emails && emails.length > 0 && (
        <button
          type="button"
          onClick={() => void copyEmails(emails)}
          className="self-start min-h-[44px] px-4 rounded-card bg-off border border-line text-14 text-ink hover:bg-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          {EMAILS.copyEmailsBtn}
        </button>
      )}
      <p role="status" className="text-14 text-ink empty:hidden">
        {copyNote}
      </p>
      <Choices
        title={T.hoursTitle}
        rows={stats?.hours?.map(({ hour, users }) => [
          T.hour(clock(hour), clock((hour + 1) % 24)),
          users,
        ])}
      />
      <Choices
        title={T.daysTitle}
        rows={stats?.days?.map(({ weekday, users }) => [
          HE.reminders.days[weekday as keyof typeof HE.reminders.days],
          users,
        ])}
      />
      <h4 className="text-14 text-ink-soft">{T.textsTitle}</h4>
      {texts.length === 0 ? (
        <p className="text-14 text-ink">{T.textsEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-3 text-14">
          {texts.map(({ id, sent, opened, studied }) => {
            const text = PUSH_TEXTS[id as PushTextId];
            return (
              <li key={id} className="text-ink">
                {text ? `${text.title}: ${text.body}` : id}
                <span className="mt-0.5 block text-ink-soft">
                  {T.textStats(sent, opened, studied)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
