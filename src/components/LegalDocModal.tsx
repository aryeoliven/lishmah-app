import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';
import { Modal } from './ui';

export type LegalDocKey = keyof typeof HE.legal.docs;

interface LegalDocModalProps {
  doc: LegalDocKey;
  onClose: () => void;
}

/** Terms of use, privacy policy or accessibility statement */
export function LegalDocModal({ doc, onClose }: LegalDocModalProps) {
  const { title, sections } = HE.legal.docs[doc];
  const email: string = HE.legal.contactEmail;

  return (
    <Modal
      onClose={() => {
        playClick();
        onClose();
      }}
      label={title}
      closeLabel={HE.legal.backBtn}
      character="scroll"
      characterWidth={200}
      align="start"
      header={
        <header className="mx-7 border-b border-line pb-3.5">
          <h2 className="text-24">{title}</h2>
          <p className="mt-1 text-15 text-ink-soft">{HE.legal.updated(HE.legal.updatedDate)}</p>
        </header>
      }
    >
      <div className="flex flex-col gap-5 pt-5" tabIndex={0} role="region" aria-label={title}>
        {sections.map((section, s) => (
          <section key={s}>
            <h3 className="mb-2 text-20 leading-snug">{section.heading}</h3>
            {section.body.map((paragraph, p) => (
              <p key={p} className="mb-2.5 whitespace-pre-line text-17 leading-loose">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <section className="text-17 leading-loose">
          <h3 className="mb-2 text-20 leading-snug">{HE.legal.contactTitle}</h3>
          <p>{HE.legal.contactForm}</p>
          {email && (
            <p>
              {HE.legal.contactByEmail}{' '}
              <a href={`mailto:${email}`} dir="ltr" className="text-blue">
                {email}
              </a>
            </p>
          )}
        </section>
      </div>
    </Modal>
  );
}
