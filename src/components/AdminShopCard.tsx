import { useEffect, useState } from 'react';
import { SHOP_CATEGORIES, SHOP_PRIZES } from '../data/shopPrizes';
import { HE } from '../i18n/he';
import {
  fetchAdminShopStats,
  fetchShopNotifyEmails,
  type ShopViewTarget,
} from '../services/shopService';
import type { AdminShopStats, AdminUsage } from '../types';
import { formatDateKey } from '../utils/dateKey';
import { BarList, Card } from './AdminUsageView';

const T = HE.admin.feedbackTab.shop;

/** Which prizes draw interest, for the dates of the usage view above it. */
export function AdminShopCard({
  usage,
  includeAdmins,
}: {
  usage: AdminUsage;
  includeAdmins: boolean;
}) {
  // undefined while loading, null when it failed
  const [stats, setStats] = useState<AdminShopStats | null | undefined>();

  const [emails, setEmails] = useState<string[] | null>(null);
  const [copyNote, setCopyNote] = useState('');

  useEffect(() => {
    void fetchShopNotifyEmails().then(setEmails);
  }, []);

  useEffect(() => {
    let outdated = false;
    void fetchAdminShopStats({
      from: usage.from,
      to: usage.to,
      includeAdmins,
    }).then((data) => {
      if (!outdated) setStats(data);
    });
    return () => {
      outdated = true;
    };
  }, [usage, includeAdmins]);

  if (!stats) {
    return (
      <Card title={T.title}>
        <p role="status" className="text-xs text-ink-secondary">
          {stats === null ? T.loadError : HE.admin.feedbackTab.loading}
        </p>
      </Card>
    );
  }

  const copyEmails = async (list: string[]) => {
    try {
      await navigator.clipboard.writeText(list.join(', '));
      setCopyNote(T.emailsCopied);
    } catch {
      setCopyNote(T.copyFailed);
    }
  };

  const people = (target: ShopViewTarget) => stats.targets[target]?.users ?? 0;

  return (
    <Card title={T.title}>
      <dl className="flex flex-col gap-2 text-xs">
        {[
          [T.visitors, people('shop')] as const,
          [T.visits, stats.targets.shop?.views ?? 0] as const,
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-ink">{label}</dt>
            <dd className="font-bold text-ink tabular-nums">{value}</dd>
          </div>
        ))}
        {emails && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink">{T.notifyCount}</dt>
            <dd className="font-bold text-ink tabular-nums">{emails.length}</dd>
          </div>
        )}
      </dl>
      {emails && emails.length > 0 && (
        <button
          type="button"
          onClick={() => void copyEmails(emails)}
          className="self-start min-h-[44px] px-4 rounded-2xl bg-kviyus-bg border border-kviyus-sky text-xs font-medium text-ink hover:bg-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg"
        >
          {T.copyEmailsBtn}
        </button>
      )}
      <p role="status" className="text-xs text-ink empty:hidden">
        {copyNote}
      </p>
      <h4 className="text-xs font-bold text-ink-secondary">{T.prizesTitle}</h4>
      <BarList
        rows={SHOP_PRIZES.map((prize) => ({
          label: HE.shop.prizes[prize.id].name,
          value: people(`prize:${prize.id}`),
        })).sort((a, b) => b.value - a.value)}
      />
      <h4 className="text-xs font-bold text-ink-secondary">{T.filtersTitle}</h4>
      <BarList
        rows={SHOP_CATEGORIES.map((id) => ({
          label: HE.shop.categories[id],
          value: people(`filter:${id}`),
        }))}
      />
      <p className="text-[11px] leading-relaxed text-ink-secondary">
        {stats.trackingSince
          ? T.trackingNote(formatDateKey(stats.trackingSince))
          : T.trackingNotStarted}
      </p>
    </Card>
  );
}
