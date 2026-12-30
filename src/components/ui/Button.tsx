import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one blue action of a screen. white: on sand. field: on a white surface.
      today: one place only, the button on the home screen that enters the study. Nowhere else. */
  variant?: 'primary' | 'white' | 'field' | 'today';
  icon?: IconName;
  children: ReactNode;
}

const VARIANTS = {
  primary: 'blue-grain',
  white: 'bg-white text-ink',
  field: 'bg-field text-ink',
  today: 'bg-today text-ink',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', icon, className = '', children, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`${VARIANTS[variant]} flex h-12 w-full items-center justify-center gap-2 rounded-control px-4 text-16 leading-none transition-opacity active:opacity-80 disabled:opacity-45 ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={22} />}
      {children}
    </button>
  );
});

const LINKS = {
  blue: 'px-2 text-16 leading-none text-blue',
  quiet: 'text-15 text-ink-soft underline underline-offset-4',
  onBlue: 'px-2 text-16 leading-none text-white underline underline-offset-4',
};

/** A quiet action: blue text, with a full-size touch area. quiet: small, beside other text.
    onBlue: underlined, on a blue card. */
export function LinkButton({
  tone = 'blue',
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: Omit<ButtonProps, 'variant'> & { tone?: keyof typeof LINKS }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 transition-opacity active:opacity-80 disabled:opacity-45 ${LINKS[tone]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}

/** A link inside a sentence. It takes the size of the text around it. */
export function InlineLink({
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`text-blue transition-opacity active:opacity-80 disabled:opacity-45 ${className}`}
      {...rest}
    />
  );
}

const ICON_BUTTONS = {
  plain: 'text-ink',
  white: 'bg-white text-ink',
  blue: 'bg-blue text-white',
};

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  /** white: on sand. blue: while it is on. */
  tone?: keyof typeof ICON_BUTTONS;
} & (
    | { name: IconName; size?: number; children?: never }
    /** A picture or a letter instead of an icon */
    | { name?: never; size?: never; children: ReactNode }
  );

/** Only for signs everybody knows: close, back, settings, edit, delete */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { name, label, size = 24, tone = 'plain', className = '', children, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-control transition active:opacity-60 disabled:opacity-45 ${ICON_BUTTONS[tone]} ${className}`}
      {...rest}
    >
      {name ? <Icon name={name} size={size} /> : children}
    </button>
  );
});

interface StatButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  iconSize?: number;
  label: string;
}

/** A number with its icon, at the top of a screen. Opens what is behind the number. */
export const StatButton = forwardRef<HTMLButtonElement, StatButtonProps>(function StatButton(
  { icon, iconSize = 22, label, className = '', children, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={`flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-control px-2 text-20 leading-none transition-opacity active:opacity-60 ${className}`}
      {...rest}
    >
      <Icon name={icon} size={iconSize} />
      {children}
    </button>
  );
});

/** The title of a screen when it opens a list to choose from */
export function TitleButton({
  small = false,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[48px] items-center justify-center gap-2 text-balance leading-tight transition-opacity active:opacity-60 ${
        small ? 'text-30' : 'text-40'
      } ${className}`}
      {...rest}
    >
      {children}
      <Icon name="chevron-down" />
    </button>
  );
}

/** A whole card that opens something */
export function CardButton({
  tone = 'white',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'white' | 'blue' }) {
  return (
    <button
      type="button"
      className={`flex w-full items-center gap-3.5 rounded-card text-start transition-opacity active:opacity-80 ${
        tone === 'blue' ? 'blue-grain min-h-[84px] px-4 py-3' : 'min-h-[92px] bg-white p-2.5'
      } ${className}`}
      {...rest}
    />
  );
}

/** Makes a drawing tappable, and has no look of its own. Not for a regular button. */
export const HitArea = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  function HitArea({ className = '', ...rest }, ref) {
    return <button ref={ref} type="button" className={`rounded-control ${className}`} {...rest} />;
  }
);
