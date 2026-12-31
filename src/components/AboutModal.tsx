import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { logAboutOpen } from '../services/usageService';
import { playClick } from '../utils/sound';
import { LegalDocModal, type LegalDocKey } from './LegalDocModal';
import { Button, LinkButton, Modal } from './ui';

const DOC_KEYS = Object.keys(HE.legal.docs) as LegalDocKey[];

interface AboutModalProps {
  userId: string | null;
  onOpenFeedback: () => void;
  onClose: () => void;
}

export function AboutModal({ userId, onOpenFeedback, onClose }: AboutModalProps) {
  const [doc, setDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    if (userId) void logAboutOpen(userId);
  }, [userId]);

  if (doc) return <LegalDocModal doc={doc} onClose={() => setDoc(null)} />;

  return (
    <Modal
      onClose={() => {
        playClick();
        onClose();
      }}
      label={HE.about.title}
      character="pair"
      characterWidth={230}
    >
      <h2 className="text-30">{HE.about.title}</h2>
      <p className="mt-3.5 text-start text-18 leading-loose">{HE.about.body}</p>
      <Button
        className="mt-5"
        onClick={() => {
          playClick();
          onOpenFeedback();
        }}
      >
        {HE.feedback.openBtn}
      </Button>
      <nav aria-label={HE.about.linksLabel} className="-mx-4 -mb-3 mt-2 flex flex-wrap justify-center">
        {DOC_KEYS.map((key) => (
          <LinkButton
            key={key}
            onClick={() => {
              playClick();
              setDoc(key);
            }}
          >
            <span className="text-15 leading-none">{HE.legal.docs[key].title}</span>
          </LinkButton>
        ))}
      </nav>
    </Modal>
  );
}
