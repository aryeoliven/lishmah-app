import { Icon } from './Icon';

function hasHebrewNikud(text: string): boolean {
  return /[\u0591-\u05C7]/.test(text);
}

/** Chosen: a blue line. After checking: the right answer is filled, a mistake gets a red line. */
export function Answer({
  text,
  badge,
  selected,
  correct,
  answered,
  onSelect,
}: {
  text: string;
  badge?: string;
  selected: boolean;
  correct: boolean;
  answered: boolean;
  onSelect: () => void;
}) {
  const look = !answered
    ? `bg-white ${selected ? 'border-blue' : 'border-transparent'}`
    : correct
    ? 'border-blue bg-blue text-white'
    : selected
    ? 'border-red bg-white'
    : 'border-transparent bg-white opacity-50';

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={answered}
      onClick={onSelect}
      className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-control border-2 px-4 py-2 text-start transition-colors ${look}`}
    >
      <span
        className={hasHebrewNikud(text) ? 'torah-text text-18 !leading-loose' : 'text-20 leading-snug'}
      >
        {badge && <span className="mb-1 block font-ui text-14 font-normal">{badge}</span>}
        {text}
      </span>
      {answered && correct && <Icon name="check" />}
      {answered && selected && !correct && <Icon name="close" size={22} />}
    </button>
  );
}
