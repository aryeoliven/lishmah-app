import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Small blue heading with a line under it */
export function Kicker({ as: Tag = 'h2', children }: { as?: 'h2' | 'h3' | 'p'; children: ReactNode }) {
  return <Tag className="underlined inline-block pb-2 text-17">{children}</Tag>;
}

interface TabsProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function TabText({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span className={`border-b-[3px] pb-1.5 ${active ? 'border-blue' : 'border-transparent'}`}>
      {children}
    </span>
  );
}

export function Tabs<T extends string>({ label, value, options, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="flex justify-center gap-9">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          onClick={() => onChange(option.value)}
          className="flex h-11 items-end pb-1 text-18 leading-none text-blue"
        >
          <TabText active={option.value === value}>{option.label}</TabText>
        </button>
      ))}
    </div>
  );
}

/** The main menu: like Tabs, but every item is a screen of its own */
export function NavTabs<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: TabsProps<T> & { className?: string }) {
  return (
    <nav aria-label={label} className={`flex gap-4 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-current={option.value === value ? 'page' : undefined}
          onClick={() => onChange(option.value)}
          className="flex h-12 items-center px-3 text-18 leading-none text-blue"
        >
          <TabText active={option.value === value}>{option.label}</TabText>
        </button>
      ))}
    </nav>
  );
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
  /** ink: a setting that is on. blue: a filter or a choice. */
  tone?: 'blue' | 'ink';
  icon?: IconName;
}

export function Chip({ selected, tone = 'blue', icon, className = '', children, ...rest }: ChipProps) {
  const on = tone === 'ink' ? 'bg-ink text-off' : 'bg-blue text-white';
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`h-10 shrink-0 whitespace-nowrap rounded-control px-4 text-16 leading-none transition-colors ${
        selected ? on : 'bg-white text-ink [.on-white_&]:bg-field'
      } ${icon ? 'flex items-center gap-2' : ''} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={22} />}
      {children}
    </button>
  );
}

interface RowProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  label: ReactNode;
  /** A quiet line under the label */
  note?: ReactNode;
  /** Inside a card, where the row is not a menu of its own */
  small?: boolean;
  /** What stands at the end of the row */
  end?: ReactNode;
}

/** One line of a menu, with a hairline above it */
export function Row({ icon, label, note, small = false, end, className = '', ...rest }: RowProps) {
  return (
    <button
      type="button"
      className={`flex w-full items-center justify-between gap-3 border-t border-line py-2 text-start leading-snug ${
        small ? 'min-h-[48px] text-16' : 'min-h-[56px] text-20'
      } disabled:opacity-45 ${className}`}
      {...rest}
    >
      <span className="flex min-w-0 items-center gap-3.5">
        {icon && <Icon name={icon} />}
        <span className="min-w-0">
          {label}
          {note && <span className="mt-1 block text-15 leading-snug text-ink-soft">{note}</span>}
        </span>
      </span>
      {end}
    </button>
  );
}

export function ToggleRow({
  checked,
  onChange,
  ...rest
}: Omit<RowProps, 'end' | 'onChange'> & { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Row
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      end={
        <span
          aria-hidden="true"
          className={`flex h-7 w-12 shrink-0 rounded-card p-1 transition-colors ${
            checked ? 'justify-end bg-ink' : 'bg-idle'
          }`}
        >
          <span className="h-5 w-5 rounded-segment bg-off" />
        </span>
      }
      {...rest}
    />
  );
}

/** The one progress bar: a quiet track, filled with gold from the right */
export function ProgressBar({
  value,
  label,
  valueText,
  className = '',
}: {
  /** 0 to 1. Several values make a bar for each step. */
  value: number | number[];
  label?: string;
  valueText?: string;
  className?: string;
}) {
  const steps = [value].flat().map((step) => Math.min(1, Math.max(0, step)));
  const percent = Math.round((steps.reduce((sum, step) => sum + step, 0) / steps.length) * 100);
  const semantics = label
    ? ({
        role: 'progressbar',
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': percent,
        'aria-valuetext': valueText,
      } as const)
    : { 'aria-hidden': true };
  return (
    <div {...semantics} className={`flex gap-2.5 ${className}`}>
      {steps.map((step, index) => (
        <div key={index} className="h-2 flex-1 overflow-hidden rounded-card bg-track">
          <div
            className="h-full bg-gold transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(step * 100)}%` }}
          />
        </div>
      ))}
    </div>
  );
}

export function FormError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-start text-16">
      <Icon name="alert-circle" size={20} className="mt-px" />
      <span>{children}</span>
    </p>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Beside the label: a link, or that the field is optional */
  side?: ReactNode;
  error?: string | null;
}

export function Field({ label, side, error, id, className = '', ...rest }: FieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-16 leading-snug">
          {label}
        </label>
        {side}
      </div>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`field ${className}`}
        {...rest}
      />
      {error && <FormError id={`${inputId}-error`}>{error}</FormError>}
    </div>
  );
}
