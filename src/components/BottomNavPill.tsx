import { HE } from '../i18n/he';
import type { NavTab } from '../types';
import { playNavigate } from '../utils/sound';

interface BottomNavPillProps {
  activeTab: NavTab;
  surfaceMode?: 'light' | 'group';
  onChangeTab: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'path', label: HE.nav.path },
  { id: 'group', label: HE.nav.group },
  { id: 'shop', label: HE.nav.shop },
];

export function BottomNavPill({
  activeTab,
  surfaceMode = 'light',
  onChangeTab,
}: BottomNavPillProps) {
  return (
    <div
      style={{
        paddingBottom: 'calc(1.15rem + env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed bottom-0 inset-x-0 z-40 flex justify-center pointer-events-none px-5"
    >
      <nav
        aria-label={HE.brand}
        className={`pointer-events-auto w-full max-w-[374px] rounded-full p-1.5 grid grid-cols-3 items-center gap-1 transition-colors duration-200 ${
          surfaceMode === 'group' ? 'kviyus-nav-glass-solid' : 'kviyus-nav-glass'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!isActive) playNavigate();
                onChangeTab(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full py-2.5 px-3 rounded-full text-[1rem] leading-none transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/50 ${
                isActive
                  ? surfaceMode === 'group'
                    ? 'kviyus-nav-tab-active-group font-medium'
                    : 'kviyus-nav-tab-active font-medium'
                  : 'text-kviyus-fg/80 hover:text-kviyus-fg font-normal'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
