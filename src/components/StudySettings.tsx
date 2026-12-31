import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import type { TranslationMode, VerseFontSizeStep } from '../types';
import { isSfxEnabled, playTap, subscribeSfxEnabled, toggleSfxEnabled } from '../utils/sound';
import { Chip, Drawer, Icon, IconButton, Kicker, Row, ToggleRow } from './ui';

const TRANSLATION_MODES: TranslationMode[] = ['onkelos', 'rashi', 'en'];
const FONT_STEPS: VerseFontSizeStep[] = [0, 1, 2, 3];

interface StudySettingsProps {
  translationMode: TranslationMode;
  onChangeTranslation: (mode: TranslationMode) => void;
  fontSizeStep: VerseFontSizeStep;
  onChangeFontSize: (step: VerseFontSizeStep) => void;
  showTaamim: boolean;
  onToggleTaamim: () => void;
  /** Back to the first verse; missing when the study is there already */
  onRestart?: () => void;
  onOpenFeedback?: () => void;
  onClose: () => void;
}

export function StudySettings({
  translationMode,
  onChangeTranslation,
  fontSizeStep,
  onChangeFontSize,
  showTaamim,
  onToggleTaamim,
  onRestart,
  onOpenFeedback,
  onClose,
}: StudySettingsProps) {
  const [sfx, setSfx] = useState(isSfxEnabled);
  useEffect(() => subscribeSfxEnabled(setSfx), []);

  const resize = (by: 1 | -1) => {
    playTap();
    onChangeFontSize((fontSizeStep + by) as VerseFontSizeStep);
  };
  const letter = (by: 1 | -1, label: string, size: string) => (
    <IconButton
      label={label}
      disabled={fontSizeStep + by < 0 || fontSizeStep + by > 3}
      onClick={() => resize(by)}
      className={`torah-text !leading-none ${size}`}
    >
      א
    </IconButton>
  );

  return (
    <Drawer onClose={onClose} label={HE.study.settings.title}>
      <Kicker>{HE.study.settings.title}</Kicker>

      <p id="study-translation" className="mb-2.5 mt-5 text-17 text-ink-soft">
        {HE.study.settings.translationLabel}
      </p>
      <div role="group" aria-labelledby="study-translation" className="mb-5 flex gap-2">
        {TRANSLATION_MODES.map((mode) => (
          <Chip
            key={mode}
            tone="ink"
            selected={translationMode === mode}
            onClick={() => {
              playTap();
              onChangeTranslation(mode);
            }}
          >
            {HE.study.translations[mode]}
          </Chip>
        ))}
      </div>

      <div className="flex min-h-[56px] items-center justify-between border-t border-line text-20">
        <span>{HE.study.settings.fontSizeLabel}</span>
        <div className="-me-3 flex items-center">
          {letter(1, HE.study.settings.fontLarger, 'text-24')}
          <span
            role="img"
            aria-label={HE.study.settings.fontSizeAria(fontSizeStep + 1, FONT_STEPS.length)}
            className="flex gap-1"
          >
            {FONT_STEPS.map((step) => (
              <span
                key={step}
                className={`h-1.5 w-3.5 rounded-segment ${
                  step >= FONT_STEPS.length - 1 - fontSizeStep ? 'bg-ink' : 'bg-idle'
                }`}
              />
            ))}
          </span>
          {letter(-1, HE.study.settings.fontSmaller, 'text-16')}
        </div>
      </div>

      <ToggleRow
        icon="book-open"
        label={HE.study.settings.taamimLabel}
        checked={showTaamim}
        onChange={() => {
          playTap();
          onToggleTaamim();
        }}
      />
      <ToggleRow
        icon="volume"
        label={HE.study.settings.soundLabel}
        checked={sfx}
        onChange={() => toggleSfxEnabled()}
      />
      {onRestart && <Row icon="back" label={HE.study.settings.restart} onClick={onRestart} />}
      {onOpenFeedback && (
        <Row
          icon="message"
          label={HE.feedback.openBtn}
          onClick={() => {
            onClose();
            onOpenFeedback();
          }}
          end={<Icon name="chevron-left" size={22} />}
        />
      )}
    </Drawer>
  );
}
