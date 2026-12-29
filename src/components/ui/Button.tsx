import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one blue action of a screen. white: on sand. field: on a white surface. */
  variant?: 'primary' | 'white' | 'field';
  icon?: IconName;
  children: ReactNode;
}

const VARIANTS = {
  primary: 'blue-grain',
  white: 'bg-white text-ink',
  field: 'bg-field text-ink',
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

/** A quiet action: blue text, with a full-size touch area. onBlue: underlined, on a blue card. */
export function LinkButton({
  onBlue = false,
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: Omit<ButtonProps, 'variant'> & { onBlue?: boolean }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-2 text-16 leading-none transition-opacity active:opacity-80 disabled:opacity-45 ${onBlue ? 'text-white underline underline-offset-4' : 'text-blue'} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  name: IconName;
  label: string;
  size?: number;
}

/** Only for signs everybody knows: close, back, settings, edit, delete */
export function IconButton({ name, label, size = 24, className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink transition-opacity active:opacity-60 disabled:opacity-45 ${className}`}
      {...rest}
    >
      <Icon name={name} size={size} />
    </button>
  );
}
