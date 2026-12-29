import { HE } from '../i18n/he';
import type { UserContext } from '../types';
import { formatDateKey } from '../utils/dateKey';

const T = HE.admin.feedbackTab;

function describeSource(c: UserContext): string {
  if (c.source === 'invite' && c.inviter) {
    return T.sourceInvite(c.inviter, c.inviterInferred);
  }
  if (c.source === 'link' && c.referrer) return T.sourceLink(c.referrer);
  return T.sources[c.source];
}

function describeDevice(c: UserContext): string {
  if (!c.device) return T.notRecorded;
  const device = T.devices[c.device];
  return c.installed ? T.installedDevice(device) : device;
}

/** Who is this user: a one-line summary, and all the details on tap. */
export function AdminUserContext({
  context: c,
  note,
}: {
  context: UserContext;
  note?: string;
}) {
  const details: [string, string | number][] = [
    [T.details.joined, formatDateKey(c.joined)],
    [
      T.details.lastActive,
      c.lastActive ? formatDateKey(c.lastActive) : T.never,
    ],
    [
      T.details.activeDays,
      T.ofDays(c.activeDays30, Math.min(30, c.daysSinceJoined + 1)),
    ],
    [T.details.visits, c.visits30 || T.notRecorded],
    [T.details.studyDays, c.studyDays],
    [T.details.aliyot, c.aliyot],
    [T.details.parashot, c.parashot],
    [T.details.streak, `${c.streak} / ${c.longestStreak}`],
    [T.details.pearls, c.pearls],
    [T.details.chavura, c.chavura ?? T.none],
    [T.details.notes, c.notes],
    [T.details.feedback, c.feedbackCount],
    [T.details.invitesShared, c.invitesShared ?? T.notRecorded],
    [T.details.friendsJoined, c.friendsJoined ?? T.notRecorded],
    [T.details.device, describeDevice(c)],
    [T.details.source, describeSource(c)],
  ];

  return (
    <details className="text-14 text-ink-soft">
      <summary className="cursor-pointer leading-normal">
        <span>{T.summary(c.daysSinceJoined, c.aliyot, c.streak)}</span>
        <span className="block text-ink">{T.moreDetails}</span>
      </summary>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-14">{label}</dt>
            <dd className=" text-ink break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-2 text-14">{note}</p>}
    </details>
  );
}
