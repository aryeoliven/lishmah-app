import { Users } from 'lucide-react';
import { HE } from '../i18n/he';

export function GroupScreen() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 pb-28 pt-12">
      <div className="clean-chrome-card px-8 py-10 flex flex-col items-center text-center max-w-[290px] w-full">
        <div className="w-14 h-14 rounded-2xl bg-group-bg flex items-center justify-center mb-4">
          <Users className="w-7 h-7 text-ink-secondary" strokeWidth={1.5} />
        </div>
        <p className="text-base font-bold text-ink tracking-tight">
          {HE.group.emptyState}
        </p>
      </div>
    </main>
  );
}
