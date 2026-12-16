import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';

interface ShopComingSoonScreenProps {
  onReturnToPath: () => void;
}

export function ShopComingSoonScreen({
  onReturnToPath,
}: ShopComingSoonScreenProps) {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 -mt-[64px] pt-[88px] pb-32 kviyus-shop-canvas text-center">
      <div className="w-full max-w-[344px] kviyus-modal-card px-6 pb-7 pt-3 mt-10 flex flex-col items-center animate-card-spring-enter">
        <img
          src="/illustrations/cloud-gems.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="-mt-20 mb-2 w-[228px] max-w-[85%] h-auto object-contain select-none pointer-events-none animate-parasha-chest-float"
        />

        <h2 className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg">
          {HE.shop.title}
        </h2>

        <p className="mt-2.5 text-[1rem] font-normal leading-relaxed text-kviyus-muted">
          {HE.shop.subtitle}
        </p>

        <button
          type="button"
          onClick={() => {
            playClick();
            onReturnToPath();
          }}
          className="glow-button mt-6 w-full"
        >
          {HE.shop.backToPathBtn}
        </button>
      </div>
    </main>
  );
}
