import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';

export type LegalDocKey = keyof typeof HE.legal.docs;

interface LegalDocModalProps {
  doc: LegalDocKey;
  onClose: () => void;
}

/** Terms of use, privacy policy or accessibility statement, full height. */
export function LegalDocModal({ doc, onClose }: LegalDocModalProps) {
  const { title, sections } = HE.legal.docs[doc];
  const email: string = HE.legal.contactEmail;
  const backRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-center kviyus-modal-scrim px-4 py-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        className="w-full max-w-[398px] kviyus-modal-card overflow-hidden flex flex-col text-start"
      >
        <header className="shrink-0 flex items-center gap-3 px-4 py-3 border-b border-kviyus-sky">
          <button
            ref={backRef}
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            aria-label={HE.legal.backBtn}
            className="shrink-0 w-11 h-11 rounded-full bg-kviyus-bg text-kviyus-muted hover:text-kviyus-fg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg/40"
          >
            <ArrowRight className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <div>
            <h2
              id="legal-title"
              className="font-ui font-medium text-[1.25rem] leading-snug text-kviyus-fg"
            >
              {title}
            </h2>
            <p className="text-[0.8125rem] text-kviyus-muted">
              {HE.legal.updated(HE.legal.updatedDate)}
            </p>
          </div>
        </header>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="legal-title"
          className="flex-1 overflow-y-auto overscroll-contain px-6 pt-4 pb-8 flex flex-col gap-5 focus:outline-none"
        >
          {sections.map((section, s) => (
            <section key={s} className="flex flex-col gap-1.5">
              <h3 className="font-ui font-medium text-[1rem] text-kviyus-fg">
                {section.heading}
              </h3>
              {section.body.map((paragraph, p) => (
                <p
                  key={p}
                  className="whitespace-pre-line text-[0.9375rem] font-normal leading-relaxed text-kviyus-muted"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <section className="flex flex-col gap-1.5">
            <h3 className="font-ui font-medium text-[1rem] text-kviyus-fg">
              {HE.legal.contactTitle}
            </h3>
            <p className="text-[0.9375rem] font-normal leading-relaxed text-kviyus-muted">
              {HE.legal.contactForm}
            </p>
            {email && (
              <p className="text-[0.9375rem] font-normal leading-relaxed text-kviyus-muted">
                {HE.legal.contactByEmail}{' '}
                <a
                  href={`mailto:${email}`}
                  dir="ltr"
                  className="text-kviyus-fg underline underline-offset-4"
                >
                  {email}
                </a>
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
