import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import {
  fetchShopNotify,
  setShopNotify,
  type ShopNotifyStatus,
} from '../services/shopService';
import { playClick } from '../utils/sound';

const T = HE.shop.notify;

/** Asks for an email when the shop opens. Hidden while the status is unknown. */
export function ShopNotify() {
  const [status, setStatus] = useState<ShopNotifyStatus | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void fetchShopNotify().then(setStatus);
  }, []);

  if (!status) return null;

  const change = async (signedUp: boolean) => {
    if (isSaving) return;
    playClick();
    setIsSaving(true);
    setFailed(false);
    const saved = await setShopNotify(signedUp);
    if (saved) setStatus({ ...status, signedUp });
    setFailed(!saved);
    setIsSaving(false);
  };

  return (
    <div role="status" className="mt-3 w-full text-[1rem] leading-normal">
      {status.signedUp ? (
        <>
          <p>
            {T.done} <bdi className="break-all">{status.email}</bdi>
          </p>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void change(false)}
            className="min-h-[44px] px-3 underline underline-offset-4 text-kviyus-muted rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg"
          >
            {T.cancelBtn}
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void change(true)}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-kviyus-bg border border-kviyus-sky font-medium text-kviyus-fg hover:bg-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg"
        >
          {T.signUpBtn}
        </button>
      )}
      {failed && <p className="mt-2">{T.error}</p>}
    </div>
  );
}
