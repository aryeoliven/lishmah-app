import type { ReactNode } from 'react';

/** Numbered steps to do in the phone, outside the app */
export function ReminderSteps({ steps, className = '' }: { steps: ReactNode[]; className?: string }) {
  return (
    <ol className={`text-start text-18 ${className}`}>
      {steps.map((step, i) => (
        <li key={i} className="flex items-center gap-3.5 border-t border-line py-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-blue leading-none text-white"
          >
            {i + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}
