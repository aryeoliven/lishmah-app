import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { HE } from '../i18n/he';
import { logAboutOpen } from '../services/usageService';
import { playClick } from '../utils/sound';
import { LegalDocModal, type LegalDocKey } from './LegalDocModal';

const DOC_KEYS = Object.keys(HE.legal.docs) as LegalDocKey[];

interface AboutModalProps {
  userId: string;
  onOpenFeedback: () => void;
  onClose: () => void;
}

export function AboutModal({
  userId,
  onOpenFeedback,
  onClose,
}: AboutModalProps) {
  const [doc, setDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    void logAboutOpen(userId);
  }, [userId]);

  // An open document handles Escape itself and returns here
  useEffect(() => {
    if (doc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [doc, onClose]);

  const handleClose = () => {
    playClick();
    onClose();
  };

  if (doc) return <LegalDocModal doc={doc} onClose={() => setDoc(null)} />;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center kviyus-modal-scrim px-5 py-5 overflow-y-auto animate-modal-scrim-in"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[342px] kviyus-modal-card px-6 pb-6 mt-[72px] flex flex-col items-center text-center animate-card-spring-enter"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label={HE.about.closeBtn}
          className="absolute z-10 top-2.5 end-2.5 w-11 h-11 rounded-full bg-kviyus-bg text-kviyus-muted hover:text-kviyus-fg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <img
          src="/illustrations/cloud.png"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="-mt-[92px] -mb-9 w-[240px] max-w-[92%] h-auto object-contain select-none pointer-events-none animate-parasha-chest-float"
        />

        <h2
          id="about-title"
          className="font-ui font-medium text-[1.5rem] leading-snug text-kviyus-fg"
        >
          {HE.about.title}
        </h2>
        <p className="mt-2.5 w-full text-start text-[1rem] font-normal leading-relaxed text-kviyus-muted">
          {HE.about.body}
        </p>

        <button
          type="button"
          onClick={() => {
            playClick();
            onOpenFeedback();
          }}
          className="glow-button mt-5 w-full"
        >
          {HE.feedback.openBtn}
        </button>

        <nav
          aria-label={HE.about.linksLabel}
          className="mt-3 flex flex-wrap justify-center gap-x-4"
        >
          {DOC_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                playClick();
                setDoc(key);
              }}
              className="py-2 text-[0.8125rem] font-normal text-kviyus-muted underline underline-offset-4 hover:text-kviyus-fg transition-colors"
            >
              {HE.legal.docs[key].title}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
