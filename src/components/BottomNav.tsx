import { HE } from '../i18n/he';
import type { NavTab } from '../types';
import { playNavigate } from '../utils/sound';
import { NavTabs } from './ui';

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
      <NavTabs
        label={HE.ui.mainNavAria}
        value={activeTab}
        options={NAV_TABS.map((tab) => ({ value: tab, label: HE.nav[tab] }))}
        onChange={(tab) => {
          if (tab !== activeTab) playNavigate();
          onChangeTab(tab);
        }}
        className="pointer-events-auto relative"
      />
    </div>
  );
}
