import { HE } from '../i18n/he';
import type { NavTab } from '../types';
import { playNavigate } from '../utils/sound';

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
}

const NAV_TABS: NavTab[] = ['path', 'group', 'shop'];

/** Text only. Pages that scroll fade into the paper behind it; the mountain has its own ground. */
export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <div
      data-bottom-nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-[430px] justify-center"
      style={{ paddingBottom: 'calc(12px + var(--safe-bottom))' }}
    >
      {activeTab !== 'path' && (
        <div
          aria-hidden="true"
          className="paper paper-foot fixed inset-0 mx-auto w-full max-w-[430px]"
        />
      )}
      <nav aria-label={HE.ui.mainNavAria} className="pointer-events-auto relative flex gap-4">
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                if (!isActive) playNavigate();
                onChangeTab(tab);
              }}
              aria-current={isActive ? 'page' : undefined}
              className="flex h-12 items-center px-3 text-18 leading-none text-blue"
            >
              <span
                className={`border-b-[3px] pb-1.5 ${isActive ? 'border-blue' : 'border-transparent'}`}
              >
                {HE.nav[tab]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
