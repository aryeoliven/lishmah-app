import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { LinkButton } from './Button';
import { FormError } from './controls';
import { Icon } from './Icon';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  /** When a title above already says what to write: only screen readers get the label */
  hideLabel?: boolean;
  /** How much is written, inside the bottom corner */
  counter?: string;
}

/** Field, for more than one line */
export function TextArea({ label, hideLabel, counter, id, className = '', ...rest }: TextAreaProps) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={className}>
      {!hideLabel && (
        <label htmlFor={inputId} className="mb-2 block text-16 leading-snug">
          {label}
        </label>
      )}
      <div className="relative">
        <textarea
          id={inputId}
          aria-label={hideLabel ? label : undefined}
          className={`field block text-start ${counter ? '!pb-7' : ''}`}
          {...rest}
        />
        {counter && (
          <span className="absolute bottom-2 left-3 text-14 leading-none text-ink-soft">{counter}</span>
        )}
      </div>
    </div>
  );
}

interface HourFieldProps {
  /** Read by screen readers. Above it, the screen says what the hour is for. */
  label: string;
  /** HH:MM */
  value: string;
  onChange: (value: string) => void;
}

/** One big hour. Tapping anywhere on it opens the phone's own clock. */
export function HourField({ label, value, onChange }: HourFieldProps) {
  return (
    <div className="relative rounded-control bg-field outline-2 outline-offset-[3px] outline-blue has-[:focus-visible]:outline">
      <div aria-hidden="true" className="flex items-center justify-center gap-3 py-3">
        <span className="text-40 leading-none">{value}</span>
        <Icon name="pencil" size={22} />
      </div>
      <input
        type="time"
        required
        aria-label={label}
        value={value}
        // Emptied in the phone's clock: the last hour stays
        onChange={(event) => event.target.value && onChange(event.target.value)}
        onClick={(event) => {
          // A computer opens its clock only from the small icon, which is not seen here
          try {
            event.currentTarget.showPicker();
          } catch {
            // An older browser: typing works
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
  /** The part of the sentence that also ticks the box */
  label: ReactNode;
  /** The rest of the sentence, such as links */
  children?: ReactNode;
}

/** Agreeing to something. For a setting that turns on and off there is ToggleRow. */
export function Checkbox({ checked, onChange, error, label, children }: CheckboxProps) {
  const id = useId();
  const box = checked ? 'border-ink bg-ink text-white' : `bg-white [.on-white_&]:bg-field ${error ? 'border-red' : 'border-transparent'}`;
  return (
    <div>
      <div className="flex items-start gap-2.5">
        <span className="relative -m-2.5 h-11 w-11 shrink-0 p-2.5">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            aria-labelledby={`${id}-text`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none flex h-6 w-6 items-center justify-center rounded-control border-2 peer-focus-visible:border-blue ${box}`}
          >
            {checked && <Icon name="check" size={20} />}
          </span>
        </span>
        <p id={`${id}-text`} className="text-16">
          <label htmlFor={id}>{label}</label> {children}
        </p>
      </div>
      {error && <FormError id={`${id}-error`}>{error}</FormError>}
    </div>
  );
}

interface CodeFieldProps {
  label: string;
  /** How many boxes */
  length: number;
  value: string;
  error?: string | null;
  onChange: (value: string) => void;
}

/** A box for each letter of a code, over one real input, so pasting and phone keyboards simply work */
export function CodeField({ label, length, value, error, onChange }: CodeFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-16 leading-snug">
        {label}
      </label>
      <div dir="ltr" className="relative flex gap-2">
        {Array.from({ length }, (_, i) => {
          const active = focused && i === Math.min(value.length, length - 1);
          return (
            <span
              key={i}
              aria-hidden="true"
              className={`flex h-[52px] flex-1 items-center justify-center rounded-control border-2 bg-white text-24 leading-none ${
                error ? 'border-red' : active ? 'border-blue' : 'border-transparent'
              }`}
            >
              {value[i]}
            </span>
          );
        })}
        <input
          ref={inputRef}
          id={id}
          type="text"
          dir="ltr"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={() => inputRef.current?.setSelectionRange(value.length, value.length)}
          onChange={(event) => onChange(event.target.value)}
          // Not smaller than 16px, or iPhones zoom in on it
          className="absolute inset-0 h-full w-full cursor-text border-0 bg-transparent text-16 opacity-0"
        />
      </div>
      {error && <FormError id={`${id}-error`}>{error}</FormError>}
    </div>
  );
}

interface FileButtonProps extends Pick<InputHTMLAttributes<HTMLInputElement>, 'accept' | 'disabled'> {
  onOpen?: () => void;
  onFile: (file: File) => void;
  children: ReactNode;
}

/** A quiet link that lets the user choose a file */
export function FileButton({ accept, disabled, onOpen, onFile, children }: FileButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
      <LinkButton
        tone="quiet"
        disabled={disabled}
        onClick={() => {
          onOpen?.();
          inputRef.current?.click();
        }}
      >
        {children}
      </LinkButton>
    </>
  );
}
