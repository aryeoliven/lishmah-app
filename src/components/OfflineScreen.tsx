import { useState } from 'react';
import { HE } from '../i18n/he';
import { Button, Character, Kicker, LinkButton } from './ui';

interface OfflineScreenProps {
  /** This week's parasha is known, but not all of it is saved on the device */
  isPartlySaved: boolean;
  onContinue: () => void;
  onRetry: () => Promise<void>;
}

/** Opened without a connection, before the whole parasha was saved: says what still works */
export function OfflineScreen({ isPartlySaved, onContinue, onRetry }: OfflineScreenProps) {
  const [trying, setTrying] = useState(false);
  return (
    <main className="pb-safe flex flex-1 flex-col px-7 text-center">
      <div className="flex flex-1 items-center justify-center py-4">
        <Character name="thanks" width={230} />
      </div>
      <div>
        <Kicker as="p">{HE.offline.kicker}</Kicker>
      </div>
      <h1 className="mt-4 text-30">{HE.offline.title}</h1>
      <p className="mb-8 mt-3.5 text-20">
        {isPartlySaved ? HE.offline.bodyPartlySaved : HE.offline.bodyNothingSaved}
      </p>
      <Button onClick={onContinue}>{HE.offline.continueBtn}</Button>
      <LinkButton
        className="mt-1 self-center"
        disabled={trying}
        onClick={() => {
          setTrying(true);
          void onRetry().finally(() => setTrying(false));
        }}
      >
        {HE.offline.retryBtn}
      </LinkButton>
    </main>
  );
}
